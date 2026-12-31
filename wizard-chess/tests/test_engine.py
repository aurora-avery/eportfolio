"""Checks the rules against known answers and against the python-chess library."""
import random
from collections import deque

import chess
import pytest

from engine.board import Board, move_to_uci, parse_square
from engine.bot import choose_move
from engine.game import Game, IllegalMove
from engine.lessons import LESSONS, LessonGame


def perft(board, depth):
    """Count every possible sequence of moves; published totals exist to compare."""
    moves = board.legal_moves()
    if depth == 1:
        return len(moves)
    total = 0
    for move in moves:
        board.make(move)
        total += perft(board, depth - 1)
        board.unmake()
    return total


@pytest.mark.parametrize("fen, depth, expected", [
    ("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", 4, 197281),
    ("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", 3, 97862),
    ("8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1", 4, 43238),
    ("r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1", 3, 9467),
    ("rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8", 3, 62379),
])
def test_perft(fen, depth, expected):
    assert perft(Board(fen), depth) == expected


def test_random_games_match_python_chess():
    rng = random.Random(7)
    for _ in range(60):
        game, ref = Game(), chess.Board()
        while not game.state()["over"]:
            moves = game.board.legal_moves()
            assert {move_to_uci(m) for m in moves} == {m.uci() for m in ref.legal_moves}
            uci = move_to_uci(rng.choice(moves))
            san = ref.san(chess.Move.from_uci(uci))
            assert game.move(uci)["san"] == san
            ref.push_uci(uci)
            assert game.board.fen().split()[:3] == ref.fen().split()[:3]
        status = game.state()["status"]
        assert (status == "checkmate") == ref.is_checkmate()
        assert (status == "stalemate") == ref.is_stalemate()
        assert (status == "insufficient material") == (
            ref.is_insufficient_material() and not ref.is_stalemate() and not ref.is_checkmate()
            and not ref.is_fifty_moves() and not ref.is_repetition(3))
        assert (status == "threefold repetition") == (ref.is_repetition(3) and not ref.is_fifty_moves())


def test_fools_mate_and_undo():
    game = Game()
    for uci in ("f2f3", "e7e5", "g2g4", "d8h4"):
        game.move(uci)
    assert game.state()["status"] == "checkmate" and game.state()["winner"] == "b"
    with pytest.raises(IllegalMove):
        game.move("a2a3")
    game.undo(2)
    assert game.history == ["f3", "e5"]


@pytest.mark.parametrize("bad", ["e2e5", "", "zz", "e2e4k", None, 5, "e7e5"])
def test_bad_moves_are_refused(bad):
    with pytest.raises(IllegalMove):
        Game().move(bad)


@pytest.mark.parametrize("level", ["medium", "hard"])
def test_bot_finds_mate_in_one(level):
    board = Board("6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1")
    before = board.fen()
    assert move_to_uci(choose_move(board, level)) == "b1b8"
    assert board.fen() == before


def test_bot_takes_a_free_queen():
    board = Board("4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1")
    for seed in range(10):
        assert move_to_uci(choose_move(board, "medium", random.Random(seed))) == "e4d5"


EXERCISES = [(l["id"], i) for l in LESSONS for i in range(len(l["exercises"]))]


@pytest.mark.parametrize("lesson_id, step", EXERCISES)
def test_every_exercise_can_be_solved(lesson_id, step):
    queue, seen = deque([[]]), set()
    while queue:
        line = queue.popleft()
        game = LessonGame(lesson_id, step)
        for uci in line:
            game.move(uci)
        if game.done:
            return
        key = (game.board.fen().split()[0], tuple(game.left))
        if key in seen or game.failed or len(line) > 7:
            continue
        seen.add(key)
        legal = game.state()["legal"]
        for frm, targets in legal.items():
            for to in targets:
                last = to[1] == "8" and game.board.squares[parse_square(frm)] == "P"
                queue.append(line + [frm + to + ("q" if last else "")])
    pytest.fail("no solution found")


def test_queen_exercise_takes_four_moves():
    """The lesson text promises four."""
    game = LessonGame("queen", 1)
    for uci in ("d1d3", "d3d7", "d7h7", "h7h3"):
        game.move(uci)
    assert game.done


def test_free_practice_never_ends():
    for lesson in LESSONS:
        game = LessonGame(lesson["id"], 99)
        for _ in range(12):
            legal = game.board.legal_moves()
            if not legal:
                break
            game.move(move_to_uci(legal[0]))
            assert not game.done and not game.failed
