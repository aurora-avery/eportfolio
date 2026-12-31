"""The tutorial: what each piece does, and exercises to try it.

Only the learner moves. After each move it is their turn again, so they can
practise without being attacked. Every exercise has a goal:
  reach      step on every marked square
  capture    take every enemy piece
  castle, en_passant, promote, mate    do exactly that
  escape     get the king out of check
  free       no goal: move around for as long as you like
"""

from .board import Board, parse_square, parse_uci, square_name
from .game import IllegalMove, moves_by_square, play

LESSONS = [
    {
        "id": "pawn", "name": "Pawn", "letter": "P",
        "rules": [
            "Moves forward one square. From its starting row it may move two.",
            "Captures one square diagonally forward, never straight ahead.",
            "On reaching the far side it becomes a queen, rook, bishop or knight.",
        ],
        "tip": "Pawns are the only pieces that never move backward.",
        "exercises": [
            {"text": "March the pawn to the marked squares. Its first step may be two squares.",
             "fen": "8/8/8/8/8/8/4P3/8 w - - 0 1", "goal": "reach", "squares": ["e4", "e5"]},
            {"text": "Pawns strike diagonally. Capture all three enemies.",
             "fen": "8/8/8/5p2/4p3/3p4/4P3/8 w - - 0 1", "goal": "capture"},
            {"text": "En passant: the dark pawn just jumped two squares to land beside yours. "
                     "Capture it as if it had moved only one, by stepping to d6.",
             "fen": "8/8/8/3pP3/8/8/8/8 w - d6 0 1", "goal": "en_passant"},
            {"text": "Reach the last row and choose what your pawn becomes.",
             "fen": "8/4P3/8/8/8/8/8/8 w - - 0 1", "goal": "promote"},
        ],
        "free": "8/8/8/2p2p2/8/3p4/2P1P1P1/8 w - - 0 1",
    },
    {
        "id": "rook", "name": "Rook", "letter": "R",
        "rules": [
            "Moves any distance in a straight line: forward, back or sideways.",
            "Cannot jump over other pieces.",
            "Captures by landing on the enemy's square.",
        ],
        "tip": "Rooks are strongest on files with no pawns in the way.",
        "exercises": [
            {"text": "Slide the rook to each marked square.",
             "fen": "8/8/8/8/8/8/8/R7 w - - 0 1", "goal": "reach", "squares": ["a6", "f6"]},
            {"text": "Capture every enemy. Only straight lines will do.",
             "fen": "8/8/1p3p2/8/8/5p2/8/1R6 w - - 0 1", "goal": "capture"},
        ],
        "free": "8/2p5/8/5p2/8/3R4/8/6p1 w - - 0 1",
    },
    {
        "id": "knight", "name": "Knight", "letter": "N",
        "rules": [
            "Moves in an L: two squares one way, then one square to the side.",
            "The only piece that jumps over others.",
            "Captures the piece it lands on, not the ones it leaps over.",
        ],
        "tip": "A knight always lands on the opposite colour of square.",
        "exercises": [
            {"text": "Leap to the marked squares. Count two, then one to the side.",
             "fen": "8/8/8/8/8/8/8/1N6 w - - 0 1", "goal": "reach", "squares": ["c3", "d5"]},
            {"text": "Your knight is walled in. Jump out and capture both enemies.",
             "fen": "8/8/8/3p4/8/2p5/PPP5/RNB5 w - - 0 1", "goal": "capture"},
        ],
        "free": "8/8/2p5/5p2/3N4/8/2p1p3/8 w - - 0 1",
    },
    {
        "id": "bishop", "name": "Bishop", "letter": "B",
        "rules": [
            "Moves any distance diagonally.",
            "Cannot jump over other pieces.",
            "Stays on the same colour of square for the whole game.",
        ],
        "tip": "Your two bishops cover different colours, so they work best as a pair.",
        "exercises": [
            {"text": "Glide along the diagonals to the marked squares.",
             "fen": "8/8/8/8/8/8/8/2B5 w - - 0 1", "goal": "reach", "squares": ["f4", "d6"]},
            {"text": "Capture all three enemies on the diagonals.",
             "fen": "8/8/1p3p2/8/3p4/8/8/B7 w - - 0 1", "goal": "capture"},
        ],
        "free": "8/1p6/8/8/4B3/8/2p3p1/8 w - - 0 1",
    },
    {
        "id": "queen", "name": "Queen", "letter": "Q",
        "rules": [
            "Moves any distance in any direction, straight or diagonal.",
            "Cannot jump over other pieces.",
            "The most powerful piece on the board.",
        ],
        "tip": "Bring her out too early and smaller pieces will chase her around.",
        "exercises": [
            {"text": "Visit the marked squares using both straight and diagonal moves.",
             "fen": "8/8/8/8/8/8/8/3Q4 w - - 0 1", "goal": "reach", "squares": ["d5", "g2"]},
            {"text": "Clear the board. She can do it in four moves.",
             "fen": "8/3p3p/8/8/8/3p3p/8/3Q4 w - - 0 1", "goal": "capture"},
        ],
        "free": "8/1p4p1/8/8/3Q4/8/1p4p1/8 w - - 0 1",
    },
    {
        "id": "king", "name": "King", "letter": "K",
        "rules": [
            "Moves one square in any direction.",
            "May never step onto a square an enemy attacks.",
            "Once a game he may castle: two squares toward a rook, which hops to his other side.",
        ],
        "tip": "Castle early. It tucks the king away and brings a rook into play.",
        "exercises": [
            {"text": "The rook guards its whole row and column, so your king cannot cross them. "
                     "Sneak up diagonally, capture it, then walk to the marked square.",
             "fen": "8/8/8/8/3r4/8/8/2K5 w - - 0 1", "goal": "reach", "squares": ["c5"]},
            {"text": "Castle: move the king two squares toward the rook.",
             "fen": "4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1", "goal": "castle"},
            {"text": "Your king is in check. Move him, block the attack, or capture the attacker.",
             "fen": "4r1k1/8/8/8/8/8/3P1P2/3QKB2 w - - 0 1", "goal": "escape"},
        ],
        "free": "8/8/2p5/8/3K4/8/5p2/8 w - - 0 1",
    },
    {
        "id": "checkmate", "name": "Checkmate", "letter": "K",
        "rules": [
            "Check means a king is under attack. That side must deal with it at once.",
            "Checkmate means there is no way out. The game ends there.",
            "If a side has no legal move but is not in check, it is stalemate: a draw.",
        ],
        "tip": "Look for moves that attack the king and cover his escape squares too.",
        "exercises": [
            {"text": "One rook holds the seventh row. Deliver checkmate with the other.",
             "fen": "6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1", "goal": "mate"},
            {"text": "Checkmate with the queen, protected by your king.",
             "fen": "6k1/8/6K1/8/8/8/1Q6/8 w - - 0 1", "goal": "mate"},
        ],
        "free": "6k1/5ppp/8/8/8/8/5PPP/3QR1K1 w - - 0 1",
    },
]
BY_ID = {lesson["id"]: lesson for lesson in LESSONS}

TRY_AGAIN = {
    "castle": "That was a legal move, but not castling. Move the king two squares toward the rook.",
    "mate": "The dark king can still get away. Try another move.",
    "en_passant": "That was a legal move, but not en passant. Step diagonally to d6.",
}


class LessonGame:
    def __init__(self, lesson_id, step=0):
        self.lesson = BY_ID[lesson_id]
        self.step = max(0, min(int(step), len(self.lesson["exercises"])))
        self.reset()

    def reset(self):
        """Step past the last exercise and you are in free practice."""
        if self.step < len(self.lesson["exercises"]):
            self.exercise = self.lesson["exercises"][self.step]
        else:
            self.exercise = {"text": "Free practice. Move as you like, for as long as you like.",
                             "fen": self.lesson["free"], "goal": "free"}
        self.board = Board(self.exercise["fen"])
        self.left = list(self.exercise.get("squares", []))
        self.done, self.failed = False, None

    def move(self, uci):
        if self.done or self.failed:
            raise IllegalMove("this exercise is finished")
        try:
            move = parse_uci(uci)
        except ValueError as error:
            raise IllegalMove(str(error)) from None
        if move not in self.board.legal_moves():
            raise IllegalMove(f"{uci} is not a legal move here")
        event = play(self.board, move)
        self._check_goal(event)
        # Hand the turn straight back to the learner.
        self.board.turn, self.board.ep = "w", None
        return event

    def _check_goal(self, event):
        goal = self.exercise["goal"]
        if event["to"] in self.left:
            self.left.remove(event["to"])
        achieved = {
            "reach": not self.left,
            "capture": not self._enemies(),
            "castle": event["castle"] is not None,
            "en_passant": event["capturedAt"] not in (None, event["to"]),
            "promote": event["promotion"] is not None,
            "mate": self.board.status() == "checkmate",
            "escape": True,  # every legal move gets out of check
            "free": False,
        }
        self.done = achieved[goal]
        if not self.done:
            if goal in TRY_AGAIN:
                self.failed = TRY_AGAIN[goal]
            elif self._pawn_missed():
                self.failed = "The pawn has gone past its target, and pawns cannot turn back."

    def _enemies(self):
        return [s for s, p in enumerate(self.board.squares) if p in "pnbrq"]

    def _pawn_missed(self):
        """A pawn can miss a goal for good, since it never moves backward."""
        goal = self.exercise["goal"]
        if self.lesson["id"] != "pawn" or goal not in ("reach", "capture"):
            return False
        rank = max((s // 8 for s, p in enumerate(self.board.squares) if p == "P"), default=8)
        targets = self._enemies() if goal == "capture" else [parse_square(s) for s in self.left]
        return any(t // 8 <= rank for t in targets)

    def state(self):
        finished = self.done or self.failed
        legal = [] if finished else self.board.legal_moves()
        king = self.board.kings["w"]
        return {
            "fen": self.board.fen(),
            "turn": "w",
            "legal": moves_by_square(legal),
            "check": square_name(king) if self.board.in_check("w") else None,
            "over": False, "status": "playing", "winner": None, "history": [],
            "lesson": {
                "id": self.lesson["id"],
                "step": self.step,
                "steps": len(self.lesson["exercises"]),
                "text": self.exercise["text"],
                "goal": self.exercise["goal"],
                "targets": list(self.left),
                "done": self.done,
                "failed": self.failed,
            },
        }
