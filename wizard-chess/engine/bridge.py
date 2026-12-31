"""Connects the web page to the Python engine when it runs in the browser.

The page sends a request as JSON text and gets a reply the same way:
    {"do": "move", "uci": "e2e4"}  ->  {"event": {...}, "state": {...}}
"""

import json

from .board import move_to_uci
from .bot import choose_move
from .game import Game, IllegalMove
from .lessons import LESSONS, LessonGame

game = Game()
level = "medium"


def handle(text):
    request = json.loads(text)
    try:
        return json.dumps(ACTIONS[request["do"]](request))
    except IllegalMove as error:
        return json.dumps({"error": str(error), "state": game.state()})


def new_game(request):
    global game, level
    game, level = Game(), request["level"]
    return {"state": game.state()}


def move(request):
    event = game.move(request["uci"])
    return {"event": event, "state": game.state()}


def bot_move(_request):
    event = game.move(move_to_uci(choose_move(game.board, level)))
    return {"event": event, "state": game.state()}


def undo(request):
    game.undo(request["count"])
    return {"state": game.state()}


def resign(request):
    game.resigned = request["side"]
    return {"state": game.state()}


def hint(_request):
    best = choose_move(game.board, "medium")
    return {"hint": move_to_uci(best) if best else None}


def lessons(_request):
    keep = ("id", "name", "letter", "rules", "tip")
    return {"lessons": [{key: lesson[key] for key in keep} for lesson in LESSONS]}


def lesson(request):
    global game
    game = LessonGame(request["id"], request.get("step", 0))
    return {"state": game.state()}


ACTIONS = {
    "new": new_game, "move": move, "bot": bot_move, "undo": undo, "resign": resign,
    "hint": hint, "lessons": lessons, "lesson": lesson,
}
