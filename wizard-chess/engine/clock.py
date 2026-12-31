"""A chess clock: each side has its own time, and only one side's runs at once."""

import time

# Online matches: ten minutes each for the whole game.
ONLINE = {"seconds": 10 * 60}

# The Difficult bot plays to the usual tournament clock: 90 minutes for the
# first 40 moves, then 30 minutes more, and 30 seconds added for every move.
TOURNAMENT = {"seconds": 90 * 60, "per_move": 30, "bonus_after": 40, "bonus": 30 * 60}


class Clock:
    def __init__(self, seconds, per_move=0, bonus_after=None, bonus=0, now=time.time):
        self.per_move, self.bonus_after, self.bonus = per_move, bonus_after, bonus
        self.now = now
        self.saved = {"w": seconds, "b": seconds}  # as of the last press
        self.moves = {"w": 0, "b": 0}
        self.turn = "w"
        self.since = None  # when this turn's time began to run, or None if stopped

    def start(self, free=0):
        """Run the time of whoever is to move, after `free` seconds that do not count."""
        if self.since is None:
            self.since = self.now() + free

    def stop(self):
        self.saved[self.turn] = self.left(self.turn)
        self.since = None

    def left(self, side):
        used = 0
        if side == self.turn and self.since is not None:
            used = max(0, self.now() - self.since)
        return max(0, self.saved[side] - used)

    def press(self):
        """The side to move has moved. The other side's time waits for start()."""
        self.stop()
        side = self.turn
        self.moves[side] += 1
        self.saved[side] += self.per_move
        if self.moves[side] == self.bonus_after:
            self.saved[side] += self.bonus
        self.turn = "b" if side == "w" else "w"

    def expired(self):
        return self.left(self.turn) <= 0

    def read(self):
        """What a web page needs to show the clock and count it down by itself."""
        running = self.since is not None
        return {
            "w": round(self.left("w"), 2),
            "b": round(self.left("b"), 2),
            "turn": self.turn,
            "running": running,
            "free": round(max(0, self.since - self.now()), 2) if running else 0,
        }
