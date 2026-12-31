import json

import engine.bridge as bridge
from engine.game import Game


def ask(what, **details):
    return json.loads(bridge.handle(json.dumps({"do": what, **details})))


def test_three_take_backs_on_medium():
    assert ask("new", level="medium")["state"]["takeBacks"] == {"player": 3, "bot": 3}
    for left in (2, 1, 0):
        ask("move", uci="e2e4")
        ask("bot")
        state = ask("undo", count=2)["state"]
        assert state["takeBacks"]["player"] == left and not state["history"]
    ask("move", uci="e2e4")
    refused = ask("undo", count=1)
    assert "error" in refused and refused["state"]["history"] == ["e4"]


def test_none_on_difficult_and_no_limit_on_easy():
    ask("new", level="hard")
    ask("move", uci="e2e4")
    assert "error" in ask("undo", count=1)
    ask("new", level="easy")
    for _ in range(5):
        ask("move", uci="e2e4")
        assert ask("undo", count=1)["state"]["takeBacks"]["player"] is None


def test_hints_are_only_for_easy():
    for level in ("medium", "hard"):
        ask("new", level=level)
        assert "error" in ask("hint")
    ask("new", level="easy")
    assert ask("hint")["hint"]


def test_medium_bot_takes_back_a_blunder():
    ask("new", level="medium")
    for uci in ("e2e4", "e7e5", "g1f3"):
        bridge.game.move(uci)
    bridge.expected = 0
    calm = ask("bot")  # an ordinary game: nothing to regret
    assert calm["tookBack"] is None and calm["state"]["takeBacks"]["bot"] == 3

    bridge.game = Game()
    for uci in ("d2d3", "e7e5", "a2a3", "d8g5", "c1g5"):  # the queen walks into a bishop
        bridge.game.move(uci)
    bridge.expected = 0
    reply = ask("bot")
    assert reply["tookBack"]["history"] == ["d3", "e5", "a3"]
    assert reply["state"]["takeBacks"] == {"player": 3, "bot": 2}
    assert len(reply["state"]["history"]) == 4 and reply["event"]["san"] != "Qg5"


def test_the_bot_cannot_take_back_more_than_three():
    ask("new", level="medium")
    bridge.take_backs["bot"] = 0
    ask("move", uci="e2e4")
    bridge.expected = 100_000
    assert ask("bot")["tookBack"] is None
