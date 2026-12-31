"""Connects the web page to the Python engine when it runs in the browser.

The page sends a request as JSON text and gets a reply the same way:
    {"do": "move", "uci": "e2e4"}  ->  {"event": {...}, "state": {...}}
"""

import json

from .board import move_to_uci
from .bot import choose_move, weigh_moves
from .clock import TOURNAMENT, Clock
from .game import Game, IllegalMove
from .lessons import LESSONS, LessonGame

game = Game()
level = "medium"
# How many times each side may take back a move in one game (None: no limit).
TAKE_BACKS = {"easy": None, "medium": 3, "hard": 0}
# The Medium bot takes its move back when the answer to it cost this much,
# in hundredths of a pawn: a little less than a knight.
REGRET = 250
take_backs = None  # {"player": 3, "bot": 3}, or None in a lesson
expected = None    # how the bot rated the game when it last moved
clock = None  # only the Difficult bot plays with one


def handle(text):
    request = json.loads(text)
    try:
        return json.dumps(ACTIONS[request["do"]](request))
    except IllegalMove as error:
        return json.dumps({"error": str(error), "state": report()})


def report():
    """The state of the game, with the clock if there is one."""
    state = game.state()
    if take_backs:
        state["takeBacks"] = dict(take_backs)
    if clock:
        if state["over"]:
            clock.stop()
        state["clock"] = clock.read()
    return state


def time_is_up():
    if clock and clock.expired() and not game.state()["over"]:
        game.out_of_time = clock.turn
    return game.out_of_time is not None


def new_game(request):
    global game, level, clock, take_backs, expected
    game, level = Game(), request["level"]
    allowed = TAKE_BACKS[level]
    take_backs = {"player": allowed, "bot": allowed if level == "medium" else 0}
    expected = None
    clock = Clock(**TOURNAMENT) if level == "hard" else None
    return {"state": report()}


def ready(_request):
    """The board has finished acting out the last move, so time runs again."""
    if clock and not game.state()["over"]:
        clock.start()
    return {"state": report()}


def flag(_request):
    """The page's countdown reached zero. Check it, and end the game if so."""
    time_is_up()
    return {"state": report()}


def move(request):
    if time_is_up():
        return {"state": report()}
    event = game.move(request["uci"])
    if clock:
        clock.press()
        clock.start()  # the bot thinks while the move is still being acted out
    return {"event": event, "state": report()}


def bot_thinks_again():
    """If the player's answer punished the bot's last move, the Medium bot may
    take that move back and play another. Returns the new move, or None."""
    global expected
    if not take_backs["bot"] or expected is None or len(game.moves) < 2:
        return None
    now = weigh_moves(game.board, level)[1]
    if expected - now < REGRET:
        return None
    mistake, answer = game.moves[-2:]
    game.undo(2)
    better, score = weigh_moves(game.board, level, avoid=mistake)
    if better is None or score - now < REGRET:  # nothing else was any better
        game.move(move_to_uci(mistake))
        game.move(move_to_uci(answer))
        return None
    take_backs["bot"] -= 1
    expected = score
    return better


def bot_move(_request):
    global expected
    if clock:
        clock.start()
    best = bot_thinks_again()
    before = report() if best else None  # the position it went back to
    if not best:
        best, expected = weigh_moves(game.board, level)
    if time_is_up():
        return {"state": report()}
    event = game.move(move_to_uci(best))
    if clock:
        clock.press()  # the player's time waits for ready()
    return {"event": event, "state": report(), "tookBack": before}


def undo(request):
    global expected
    left = take_backs["player"]
    if left == 0:
        raise IllegalMove("no moves left to take back")
    if left:
        take_backs["player"] -= 1
    expected = None
    game.undo(request["count"])
    if clock:  # time already used is not given back
        clock.stop()
        clock.turn = game.board.turn
        clock.start()
    return {"state": report()}


def resign(request):
    game.resigned = request["side"]
    return {"state": report()}


def hint(_request):
    if level != "easy":
        raise IllegalMove("hints are only for easy games")
    best = choose_move(game.board, "medium")
    return {"hint": move_to_uci(best) if best else None}


def lessons(_request):
    keep = ("id", "name", "letter", "rules", "tip")
    return {"lessons": [{key: lesson[key] for key in keep} for lesson in LESSONS]}


def lesson(request):
    global game, clock, take_backs
    clock = take_backs = None
    game = LessonGame(request["id"], request.get("step", 0))
    return {"state": game.state()}


ACTIONS = {
    "new": new_game, "move": move, "bot": bot_move, "undo": undo, "resign": resign,
    "hint": hint, "lessons": lessons, "lesson": lesson, "ready": ready, "flag": flag,
}
