"""Connects the web page to the Python engine when it runs in the browser.

The page sends a request as JSON text and gets a reply the same way:
    {"do": "move", "uci": "e2e4"}  ->  {"event": {...}, "state": {...}}
"""

import json

from .board import move_to_uci
from .bot import choose_move
from .clock import TOURNAMENT, Clock
from .game import Game, IllegalMove
from .lessons import LESSONS, LessonGame

game = Game()
level = "medium"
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
    global game, level, clock
    game, level = Game(), request["level"]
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


def bot_move(_request):
    if clock:
        clock.start()
    best = choose_move(game.board, level)
    if time_is_up():
        return {"state": report()}
    event = game.move(move_to_uci(best))
    if clock:
        clock.press()  # the player's time waits for ready()
    return {"event": event, "state": report()}


def undo(request):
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
    best = choose_move(game.board, "medium")
    return {"hint": move_to_uci(best) if best else None}


def lessons(_request):
    keep = ("id", "name", "letter", "rules", "tip")
    return {"lessons": [{key: lesson[key] for key in keep} for lesson in LESSONS]}


def lesson(request):
    global game, clock
    clock = None
    game = LessonGame(request["id"], request.get("step", 0))
    return {"state": game.state()}


ACTIONS = {
    "new": new_game, "move": move, "bot": bot_move, "undo": undo, "resign": resign,
    "hint": hint, "lessons": lessons, "lesson": lesson, "ready": ready, "flag": flag,
}
