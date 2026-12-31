import json

import pytest

import engine.bridge as bridge
from engine.clock import TOURNAMENT, Clock
from engine.game import Game


class Time:
    def __init__(self):
        self.t = 1000.0

    def __call__(self):
        return self.t


@pytest.fixture
def now():
    return Time()


def ask(what, **details):
    return json.loads(bridge.handle(json.dumps({"do": what, **details})))


def test_only_the_side_to_move_loses_time(now):
    clock = Clock(600, now=now)
    now.t += 50  # not started yet
    clock.start(free=2)
    now.t += 12
    assert (clock.left("w"), clock.left("b")) == (590, 600)
    clock.press()
    now.t += 30  # waiting for start()
    clock.start()
    now.t += 5
    assert (clock.left("w"), clock.left("b")) == (590, 595)
    now.t += 1000
    assert clock.expired() and clock.left("b") == 0


def test_tournament_time_is_added(now):
    clock = Clock(**TOURNAMENT, now=now)
    for _ in range(39 * 2):
        clock.start()
        clock.press()
    assert clock.left("w") == 5400 + 39 * 30
    clock.start()
    clock.press()
    assert clock.left("w") == 5400 + 40 * 30 + 1800
    assert clock.left("b") == 5400 + 39 * 30


def test_running_out_of_time():
    game = Game()
    game.out_of_time = "w"
    assert (game.state()["status"], game.state()["winner"]) == ("time", "b")
    game = Game("4k3/8/8/8/8/8/8/Q3K3 w - - 0 1")
    game.out_of_time = "w"
    state = game.state()
    assert state["over"] and state["status"] == "time" and state["winner"] is None


def test_only_the_difficult_bot_has_a_clock():
    assert "clock" not in ask("new", level="medium")["state"]
    state = ask("new", level="hard")["state"]
    assert state["clock"]["w"] == 5400 and not state["clock"]["running"]
    assert ask("ready")["state"]["clock"]["running"]
    assert "clock" not in ask("lesson", id="pawn")["state"]


def test_time_runs_out_against_the_difficult_bot(now):
    ask("new", level="hard")
    bridge.clock.now = now
    ask("ready")
    now.t += 5399
    assert not ask("flag")["state"]["over"]
    now.t += 2
    late = ask("move", uci="e2e4")
    assert "event" not in late and late["state"]["winner"] == "b"
