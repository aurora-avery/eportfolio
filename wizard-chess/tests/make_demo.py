"""Writes js/demo-game.json, the game that plays behind the menu.

It searches for a short game in which every kind of piece captures early on.
Run from the wizard-chess folder:  python -m tests.make_demo
"""
import json
import random
from pathlib import Path

from engine.board import EMPTY
from engine.board import move_to_uci
from engine.game import Game

best, best_score = None, -1e9
for seed in range(900):
    rng, game, events, kinds = random.Random(seed), Game(), [], set()
    for ply in range(44):
        moves = game.board.legal_moves()
        if not moves:
            break
        sq = game.board.squares

        def appeal(m):
            kind = sq[m[0]].lower()
            take = sq[m[1]] != EMPTY and sq[m[1]] not in "Kk"
            return (30 if take and kind not in kinds else 6 if take else 0) + rng.random() * 8 + (3 if m[1] % 8 in (2, 3, 4, 5) else 0)

        move = max(moves, key=appeal)
        taking, kind = sq[move[1]] != EMPTY, sq[move[0]].lower()
        events.append(game.move(move_to_uci(move)))
        if taking:
            kinds.add(kind)
        if len(kinds) == 6:
            break
    score = len(kinds) * 100 - len(events)
    if score > best_score:
        best, best_score = events, score
Path(__file__).parent.parent.joinpath("js/demo-game.json").write_text(json.dumps(best))
print(len(best), "moves:", " ".join(e["san"] for e in best))
