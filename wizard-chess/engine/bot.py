"""The computer opponent.

It looks ahead through possible moves (a "minimax" search with alpha-beta
pruning) and scores the positions it reaches by counting pieces and by how
well each one is placed. The three levels differ in how far they look and in
how often they slip.
"""

import random
import time

from .board import EMPTY

LEVELS = {
    # depth: how many moves ahead. seconds: when to stop thinking.
    # noise: how much a score may be misjudged, in hundredths of a pawn.
    # blunder: how often it just plays any legal move.
    "easy": {"depth": 1, "seconds": 1.0, "noise": 60, "blunder": 0.30},
    "medium": {"depth": 2, "seconds": 2.0, "noise": 12, "blunder": 0.0},
    "hard": {"depth": 6, "seconds": 3.5, "noise": 0, "blunder": 0.0},
}

VALUES = {"p": 100, "n": 320, "b": 330, "r": 500, "q": 900, "k": 0}
MATE = 100_000

# Bonus for standing on each square, seen from white's side (top row = rank 8).
PLACEMENT = {
    "p": """ 0  0  0  0  0  0  0  0
            50 50 50 50 50 50 50 50
            10 10 20 30 30 20 10 10
             5  5 10 25 25 10  5  5
             0  0  0 20 20  0  0  0
             5 -5 -10 0  0 -10 -5 5
             5 10 10 -20 -20 10 10 5
             0  0  0  0  0  0  0  0""",
    "n": """-50 -40 -30 -30 -30 -30 -40 -50
            -40 -20  0  0  0  0 -20 -40
            -30  0 10 15 15 10  0 -30
            -30  5 15 20 20 15  5 -30
            -30  0 15 20 20 15  0 -30
            -30  5 10 15 15 10  5 -30
            -40 -20  0  5  5  0 -20 -40
            -50 -40 -30 -30 -30 -30 -40 -50""",
    "b": """-20 -10 -10 -10 -10 -10 -10 -20
            -10  0  0  0  0  0  0 -10
            -10  0  5 10 10  5  0 -10
            -10  5  5 10 10  5  5 -10
            -10  0 10 10 10 10  0 -10
            -10 10 10 10 10 10 10 -10
            -10  5  0  0  0  0  5 -10
            -20 -10 -10 -10 -10 -10 -10 -20""",
    "r": """ 0  0  0  0  0  0  0  0
             5 10 10 10 10 10 10  5
            -5  0  0  0  0  0  0 -5
            -5  0  0  0  0  0  0 -5
            -5  0  0  0  0  0  0 -5
            -5  0  0  0  0  0  0 -5
            -5  0  0  0  0  0  0 -5
             0  0  0  5  5  0  0  0""",
    "q": """-20 -10 -10 -5 -5 -10 -10 -20
            -10  0  0  0  0  0  0 -10
            -10  0  5  5  5  5  0 -10
             -5  0  5  5  5  5  0 -5
              0  0  5  5  5  5  0 -5
            -10  5  5  5  5  5  0 -10
            -10  0  5  0  0  0  0 -10
            -20 -10 -10 -5 -5 -10 -10 -20""",
    "k": """-30 -40 -40 -50 -50 -40 -40 -30
            -30 -40 -40 -50 -50 -40 -40 -30
            -30 -40 -40 -50 -50 -40 -40 -30
            -30 -40 -40 -50 -50 -40 -40 -30
            -20 -30 -30 -40 -40 -30 -30 -20
            -10 -20 -20 -20 -20 -20 -20 -10
             20 20  0  0  0  0 20 20
             20 30 10  0  0 10 30 20""",
}

# WORTH[piece][square]: piece value plus placement. Black's are negative.
WORTH = {}
for _kind, _table in PLACEMENT.items():
    _bonus = [int(n) for n in _table.split()]
    WORTH[_kind.upper()] = [VALUES[_kind] + _bonus[s ^ 56] for s in range(64)]
    WORTH[_kind] = [-(VALUES[_kind] + _bonus[s]) for s in range(64)]


def distance_from_centre(sq):
    file, rank = sq % 8, sq // 8
    return max(3 - file, file - 4) + max(3 - rank, rank - 4)


def evaluate(board):
    """How good the position is for the side to move."""
    score, pieces, white_army, black_army = 0, 0, 0, 0
    for sq, piece in enumerate(board.squares):
        if piece != EMPTY:
            score += WORTH[piece][sq]
            pieces += 1
            if piece not in "Kk":
                if piece.isupper():
                    white_army += 1
                else:
                    black_army += 1
    # Against a lone king, drive it to the edge and bring our own king closer:
    # that is where checkmates happen.
    if pieces <= 5 and (white_army == 0) != (black_army == 0):
        mine, theirs = board.kings["w"], board.kings["b"]
        if black_army:
            mine, theirs = theirs, mine
        if mine is not None and theirs is not None:
            gap = abs(mine % 8 - theirs % 8) + abs(mine // 8 - theirs // 8)
            push = 10 * distance_from_centre(theirs) + 4 * (14 - gap)
            score += push if white_army else -push
    return score if board.turn == "w" else -score


class OutOfTime(Exception):
    pass


class Search:
    def __init__(self, board, seconds):
        self.board = board
        self.deadline = time.monotonic() + seconds
        self.nodes = 0

    def order(self, moves, first=None):
        """Look at the most promising moves first: big captures by small pieces."""
        squares = self.board.squares

        def promise(move):
            if move == first:
                return 10_000
            target = squares[move[1]]
            score = VALUES[move[2]] if move[2] else 0
            if target != EMPTY:
                score += 10 * VALUES[target.lower()] - VALUES[squares[move[0]].lower()] + 1000
            return score

        return sorted(moves, key=promise, reverse=True)

    def tick(self):
        self.nodes += 1
        if self.nodes % 128 == 0 and time.monotonic() > self.deadline:
            raise OutOfTime

    def negamax(self, depth, alpha, beta, ply):
        """Best score the side to move can force, looking `depth` moves ahead."""
        self.tick()
        board, side = self.board, self.board.turn
        if board.halfmove >= 100:
            return 0
        in_check = board.in_check()
        if depth <= 0 and not in_check:
            return self.settle(alpha, beta)
        best = None
        for move in self.order(board.pseudo_moves()):
            board.make(move)
            try:
                if board.in_check(side):
                    continue
                score = -self.negamax(max(depth, 1) - 1, -beta, -alpha, ply + 1)
            finally:
                board.unmake()
            if best is None or score > best:
                best = score
            alpha = max(alpha, score)
            if alpha >= beta:
                break  # the opponent would never allow this line
        if best is None:  # no legal moves: checkmate (sooner is worse) or stalemate
            return ply - MATE if in_check else 0
        return best

    def settle(self, alpha, beta):
        """Finish any run of captures before judging, so the bot does not stop
        counting halfway through a trade."""
        self.tick()
        board, side = self.board, self.board.turn
        best = evaluate(board)
        if best >= beta:
            return best
        alpha = max(alpha, best)
        for move in self.order(board.pseudo_moves(captures_only=True)):
            board.make(move)
            try:
                if board.in_check(side):
                    continue
                score = -self.settle(-beta, -alpha)
            finally:
                board.unmake()
            best = max(best, score)
            alpha = max(alpha, score)
            if alpha >= beta:
                break
        return best


def choose_move(board, level="medium", rng=random):
    """Pick a move for the side to move. The board is left as it was."""
    return weigh_moves(board, level, rng)[0]


def weigh_moves(board, level, rng=random, avoid=None):
    """The best move and its score, leaving out the move `avoid` if there is one."""
    settings = LEVELS[level]
    moves = [m for m in board.legal_moves() if m != avoid]
    if not moves:
        return None, -MATE
    if rng.random() < settings["blunder"]:
        return rng.choice(moves), 0

    rng.shuffle(moves)
    noise = {m: rng.uniform(-1, 1) * settings["noise"] for m in moves}
    search = Search(board, settings["seconds"])
    moves = search.order(moves)
    best, best_score = moves[0], evaluate(board)
    # Look one move ahead, then two, and so on until the level's limit or time.
    for depth in range(1, settings["depth"] + 1):
        try:
            leader, leader_score, alpha = None, None, -MATE * 2
            for move in search.order(moves, best):
                board.make(move)
                try:
                    if board.seen.count(board.key()) >= 2:
                        score = 0  # a third repetition would be a draw
                    else:
                        score = -search.negamax(depth - 1, -MATE * 2, -alpha, 1)
                finally:
                    board.unmake()
                score += noise[move]
                if leader is None or score > leader_score:
                    leader, leader_score = move, score
                # Leave room for noise: only exact scores may be compared.
                alpha = max(alpha, leader_score - 2 * settings["noise"])
            best, best_score = leader, leader_score
            if leader_score > MATE - 1000:
                break  # found a forced checkmate
        except OutOfTime:
            break
    return best, best_score
