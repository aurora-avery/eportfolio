import pytest
from fastapi.testclient import TestClient

import server.app as srv


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(srv, "BOT_PAUSE", 0)
    monkeypatch.setattr(srv, "REJOIN_WAIT", 0.2)
    srv.waiting.clear()
    srv.by_token.clear()
    with TestClient(srv.app) as c:  # one event loop shared by every connection
        yield c


def pair(a, b):
    a.send_json({"type": "find"})
    assert a.receive_json()["type"] == "waiting"
    b.send_json({"type": "find"})
    starts = {}
    for ws in (a, b):
        start = ws.receive_json()
        assert start["type"] == "start" and not start["bot"]
        starts[start["side"]] = (ws, start)
    return starts["w"], starts["b"]


def test_two_players_are_matched_and_play(client):
    with client.websocket_connect("/ws") as a, client.websocket_connect("/ws") as b:
        (white, _), (black, _) = pair(a, b)
        black.send_json({"type": "move", "uci": "e7e5"})
        assert black.receive_json()["reason"] == "it is not your turn"
        for ws, uci in ((white, "f2f3"), (black, "e7e5"), (white, "g2g4"), (black, "d8h4")):
            ws.send_json({"type": "move", "uci": uci})
            one, two = white.receive_json(), black.receive_json()
            assert one == two
        assert one["state"]["status"] == "checkmate" and one["state"]["winner"] == "b"
        assert not srv.by_token


def test_a_bot_steps_in_when_nobody_comes(client, monkeypatch):
    monkeypatch.setattr(srv, "MATCH_WAIT", 0.1)
    with client.websocket_connect("/ws") as a:
        a.send_json({"type": "find"})
        a.receive_json()
        start = a.receive_json()
        assert start["bot"] and start["opponent"] == "Medium bot"
        if start["side"] == "b":
            assert a.receive_json()["event"]["piece"].isupper()
        a.send_json({"type": "move", "uci": "e2e4" if start["side"] == "w" else "a7a6"})
        assert a.receive_json()["type"] == "update"
        assert a.receive_json()["type"] == "update"  # the bot's reply


def test_wait_is_five_minutes_by_default():
    assert srv.MATCH_WAIT == 300


def test_rejoin(client, monkeypatch):
    monkeypatch.setattr(srv, "REJOIN_WAIT", 30)
    with client.websocket_connect("/ws") as a:
        with client.websocket_connect("/ws") as b:
            (white, start), (black, _) = pair(a, b)
            token = {id(white): start["token"], id(black): _["token"]}[id(b)]
        assert a.receive_json()["type"] == "opponent_away"
        with client.websocket_connect("/ws") as again:
            again.send_json({"type": "rejoin", "token": token})
            assert again.receive_json()["type"] == "start"
            assert a.receive_json()["type"] == "opponent_back"


def test_leaving_for_good_forfeits(client):
    with client.websocket_connect("/ws") as a:
        with client.websocket_connect("/ws") as b:
            pair(a, b)
        assert a.receive_json()["type"] == "opponent_away"
        end = a.receive_json()
        assert end["state"]["status"] == "resignation"


def test_junk_is_ignored(client):
    with client.websocket_connect("/ws") as a:
        for junk in ("nonsense", "[]", "{}", '{"type": "move"}', '{"type":"rejoin","token":[]}'):
            a.send_text(junk)
        assert a.receive_json()["type"] == "gone"
        a.send_json({"type": "find"})
        assert a.receive_json()["type"] == "waiting"


def test_running_out_of_time_loses(client, monkeypatch):
    monkeypatch.setattr(srv, "GAME_TIME", 0.5)
    monkeypatch.setattr(srv, "SHOW_MOVE", 0)
    with client.websocket_connect("/ws") as a, client.websocket_connect("/ws") as b:
        (white, start), (black, _) = pair(a, b)
        assert start["state"]["clock"]["w"] <= 0.5
        white.send_json({"type": "move", "uci": "e2e4"})
        for ws in (white, black):
            assert ws.receive_json()["state"]["clock"]["turn"] == "b"
            end = ws.receive_json()["state"]
            assert (end["status"], end["winner"]) == ("time", "w")
        assert not srv.by_token


def test_online_games_use_the_tournament_clock(client):
    with client.websocket_connect("/ws") as a, client.websocket_connect("/ws") as b:
        (white, start), _ = pair(a, b)
        assert start["state"]["clock"]["w"] == 90 * 60
        white.send_json({"type": "awake"})  # ignored
        white.send_json({"type": "move", "uci": "e2e4"})
        assert white.receive_json()["state"]["clock"]["w"] == pytest.approx(90 * 60 + 30, abs=1)
