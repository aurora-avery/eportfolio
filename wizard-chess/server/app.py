"""The match server: pairs up players and referees their games.

Run it from the wizard-chess folder:
    uvicorn server.app:app --reload
then open http://localhost:8000

Each browser holds one WebSocket open and sends small JSON messages:
    {"type": "find"}                    look for an opponent
    {"type": "cancel"}                  stop looking
    {"type": "bot_now"}                 stop waiting and play the medium bot
    {"type": "move", "uci": "e2e4"}     play a move
    {"type": "resign"}
    {"type": "rejoin", "token": "..."}  come back after losing the connection

Everything is kept in memory, so run a single server process. Restarting it
ends any games in progress.
"""

import asyncio
import json
import os
import random
import secrets
import time
from pathlib import Path

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from engine.board import move_to_uci
from engine.bot import choose_move
from engine.clock import TOURNAMENT, Clock
from engine.game import Game, IllegalMove

ROOT = Path(__file__).resolve().parent.parent
MATCH_WAIT = float(os.environ.get("MATCH_WAIT", 300))      # seconds before a bot steps in
REJOIN_WAIT = float(os.environ.get("REJOIN_WAIT", 60))     # seconds to reconnect
BOT_PAUSE = float(os.environ.get("BOT_PAUSE", 1.2))        # so the bot's move can be seen
GAME_TIME = float(os.environ.get("GAME_TIME", TOURNAMENT["seconds"]))  # each player's clock at the start
# A turn's time starts once the last move has been acted out on the board.
SHOW_MOVE, SHOW_CAPTURE = 2, 5
# Web pages allowed to connect, separated by commas. Empty means any page.
ORIGINS = {o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o.strip()}
MAX_PLAYERS = int(os.environ.get("MAX_PLAYERS", 200))

# Players get a made-up name, so nobody has to moderate what people type.
ADJECTIVES = ["Copper", "Silver", "Marble", "Granite", "Iron", "Ivory", "Ember", "Frost",
              "Velvet", "Hollow", "Gilded", "Mossy"]
CREATURES = ["Owl", "Griffin", "Toad", "Raven", "Stag", "Otter", "Phoenix", "Badger",
             "Serpent", "Hare", "Lynx", "Dragon"]


class Player:
    def __init__(self, socket=None):
        self.socket = socket
        self.name = f"{random.choice(ADJECTIVES)} {random.choice(CREATURES)}"
        self.token = secrets.token_urlsafe(16)
        self.match = None
        self.timer = None  # the wait for an opponent, or for this player to return

    def stop_timer(self):
        if self.timer:
            self.timer.cancel()
            self.timer = None

    async def send(self, **message):
        """Send if connected. A dead connection is dealt with by its own loop."""
        if self.socket:
            try:
                await self.socket.send_json(message)
            except (RuntimeError, WebSocketDisconnect):
                pass


class Match:
    """One game between two players. If `black` or `white` is None, a bot plays it."""

    def __init__(self, white, black):
        self.sides = {"w": white, "b": black}
        self.game = Game()
        self.clock = Clock(**{**TOURNAMENT, "seconds": GAME_TIME}, now=time.monotonic)
        self.bot_task = None
        self.flag_task = None
        for player in self.players():
            player.match = self

    def players(self):
        return [p for p in self.sides.values() if p]

    def state(self):
        return {**self.game.state(), "clock": self.clock.read()}

    def side_of(self, player):
        return "w" if self.sides["w"] is player else "b"

    def opponent(self, player):
        return self.sides["b" if self.side_of(player) == "w" else "w"]

    def welcome(self, player):
        rival = self.opponent(player)
        return {
            "type": "start",
            "side": self.side_of(player),
            "token": player.token,
            "you": player.name,
            "opponent": rival.name if rival else "Medium bot",
            "bot": rival is None,
            "state": self.state(),
        }

    async def begin(self):
        self.start_clock(SHOW_MOVE)
        for player in self.players():
            await player.send(**self.welcome(player))
        self.wake_bot()

    async def play(self, player, uci):
        if self.game.board.turn != self.side_of(player):
            raise IllegalMove("it is not your turn")
        if self.clock.expired():
            await self.time_up()
            return
        await self.moved(self.game.move(uci))
        self.wake_bot()

    async def moved(self, event):
        self.clock.press()
        if not self.game.state()["over"]:
            self.start_clock(SHOW_CAPTURE if event["captured"] else SHOW_MOVE)
        await self.announce(event)

    def start_clock(self, free):
        if self.flag_task:
            self.flag_task.cancel()
        self.clock.start(free)
        self.flag_task = asyncio.create_task(self.watch_clock(free + self.clock.left(self.clock.turn)))

    async def watch_clock(self, seconds):
        await asyncio.sleep(seconds + 0.02)
        self.flag_task = None  # this very task; it must not cancel itself
        await self.time_up()

    async def time_up(self):
        if not self.game.state()["over"]:
            self.game.out_of_time = self.clock.turn
            await self.announce()

    async def announce(self, event=None):
        if self.game.state()["over"]:
            self.clock.stop()
            self.close()
        state = self.state()
        for player in self.players():
            await player.send(type="update", event=event, state=state)

    def wake_bot(self):
        if self.sides[self.game.board.turn] is None and not self.game.state()["over"]:
            self.bot_task = asyncio.create_task(self.bot_turn())

    async def bot_turn(self):
        await asyncio.sleep(BOT_PAUSE)
        # Think in a thread, so other games carry on meanwhile.
        move = await asyncio.to_thread(choose_move, self.game.board, "medium")
        if not self.game.state()["over"]:
            await self.moved(self.game.move(move_to_uci(move)))

    async def resign(self, player):
        if not self.game.state()["over"]:
            self.game.resigned = self.side_of(player)
            await self.announce()

    def close(self):
        if self.flag_task:
            self.flag_task.cancel()
            self.flag_task = None
        for player in self.players():
            player.stop_timer()
            player.match = None
            by_token.pop(player.token, None)


waiting = []    # players looking for an opponent, longest wait first
by_token = {}   # token -> player, for anyone in a game
connected = 0


async def start_match(one, two=None):
    """Pair two players, or one player with a bot. Colours are drawn at random."""
    for player in (one, two):
        if player:
            player.stop_timer()
            by_token[player.token] = player
            if player in waiting:
                waiting.remove(player)
    sides = [one, two]
    random.shuffle(sides)
    await Match(*sides).begin()


async def find(player):
    if player.match or player in waiting:
        return
    if waiting:
        await start_match(waiting[0], player)
        return
    waiting.append(player)

    async def give_up():
        await asyncio.sleep(MATCH_WAIT)
        player.timer = None  # this very task; it must not cancel itself
        if player in waiting:
            await start_match(player)

    player.timer = asyncio.create_task(give_up())
    await player.send(type="waiting", seconds=MATCH_WAIT)


def stop_looking(player):
    if player in waiting:
        waiting.remove(player)
        player.stop_timer()


async def lost_connection(player, socket):
    if player.socket is not socket:
        return  # they already came back on a new connection
    player.socket = None
    stop_looking(player)
    match = player.match
    if not match:
        return

    async def forfeit():
        await asyncio.sleep(REJOIN_WAIT)
        player.timer = None
        if player.match is match:
            await match.resign(player)

    player.stop_timer()
    player.timer = asyncio.create_task(forfeit())
    rival = match.opponent(player)
    if rival:
        await rival.send(type="opponent_away", seconds=REJOIN_WAIT)


async def rejoin(socket, token):
    """Returns the player who owns this token, now using the new connection."""
    player = by_token.get(token) if isinstance(token, str) else None
    if not player or not player.match:
        return None
    player.stop_timer()
    player.socket = socket
    await player.send(**player.match.welcome(player))
    rival = player.match.opponent(player)
    if rival:
        await rival.send(type="opponent_back")
    return player


app = FastAPI(title="Wizard's Chess")


@app.get("/health")
def health():
    return {"ok": True, "waiting": len(waiting), "playing": len(by_token),
            "minutes": GAME_TIME / 60}


@app.websocket("/ws")
async def play_online(socket: WebSocket):
    global connected
    origin = socket.headers.get("origin", "")
    if (ORIGINS and origin not in ORIGINS) or connected >= MAX_PLAYERS:
        await socket.close(code=1008)
        return
    await socket.accept()
    connected += 1
    player = Player(socket)
    allowance, last = 20.0, time.monotonic()
    try:
        while True:
            text = await socket.receive_text()
            # At most 5 messages a second on average, in bursts of up to 20.
            now = time.monotonic()
            allowance, last = min(20.0, allowance + (now - last) * 5) - 1, now
            if allowance < 0 or len(text) > 500:
                await socket.close(code=1008)
                break
            try:
                message = json.loads(text)
                kind = message["type"]
            except (ValueError, KeyError, TypeError):
                continue
            if kind == "find":
                await find(player)
            elif kind == "cancel":
                stop_looking(player)
            elif kind == "bot_now" and player in waiting:
                await start_match(player)
            elif kind == "resign" and player.match:
                await player.match.resign(player)
            elif kind == "move" and player.match:
                try:
                    await player.match.play(player, message.get("uci"))
                except IllegalMove as error:
                    await player.send(type="refused", reason=str(error),
                                      state=player.match.state())
            elif kind == "rejoin" and not player.match:
                returned = await rejoin(socket, message.get("token"))
                if returned:
                    stop_looking(player)
                    player = returned
                else:
                    await player.send(type="gone")
    except WebSocketDisconnect:
        pass
    finally:
        connected -= 1
        await lost_connection(player, socket)


# The same server can also hand out the web page itself.
@app.get("/")
def home():
    return FileResponse(ROOT / "index.html")


for folder in ("css", "js", "vendor", "engine", "sounds", "textures"):
    app.mount(f"/{folder}", StaticFiles(directory=ROOT / folder), name=folder)
