"""One game of chess, described in plain dictionaries the 3D board can draw."""

from .board import EMPTY, START_FEN, Board, move_to_uci, parse_uci, square_name


class IllegalMove(ValueError):
    pass


def play(board, move):
    """Play a legal move and describe what happened, so it can be acted out."""
    frm, to, promotion = move
    piece, taken_at = board.squares[frm], to
    if piece in "Pp" and to == board.ep and board.squares[to] == EMPTY:
        taken_at = to - 8 if piece == "P" else to + 8
    captured = board.squares[taken_at]
    event = {
        "from": square_name(frm),
        "to": square_name(to),
        "piece": piece,
        "captured": None if captured == EMPTY else captured,
        "capturedAt": None if captured == EMPTY else square_name(taken_at),
        "promotion": promotion or None,
        "castle": None,
        "san": board.san(move),
    }
    if piece in "Kk" and abs(to - frm) == 2:
        rook = (to + 1, to - 1) if to > frm else (to - 2, to + 1)
        event["castle"] = {"from": square_name(rook[0]), "to": square_name(rook[1])}
    board.make(move)
    return event


def moves_by_square(moves):
    """{'e2': ['e3', 'e4'], ...}: what each piece may do."""
    table = {}
    for frm, to, _ in moves:
        targets = table.setdefault(square_name(frm), [])
        if square_name(to) not in targets:
            targets.append(square_name(to))
    return table


class Game:
    def __init__(self, fen=START_FEN):
        self.start_fen = fen
        self.board = Board(fen)
        self.moves = []
        self.history = []
        self.resigned = None  # 'w' or 'b' once a side gives up
        self.out_of_time = None  # 'w' or 'b' once a side's clock runs out

    def move(self, uci):
        """Play a move such as 'e2e4'. Raises IllegalMove if the rules forbid it."""
        if self.state()["over"]:
            raise IllegalMove("the game is over")
        try:
            move = parse_uci(uci)
        except ValueError as error:
            raise IllegalMove(str(error)) from None
        if move not in self.board.legal_moves():
            raise IllegalMove(f"{uci} is not a legal move here")
        event = play(self.board, move)
        self.board.seen.append(self.board.key())
        self.moves.append(move)
        self.history.append(event["san"])
        return event

    def undo(self, count=1):
        """Take back the last `count` moves by replaying the rest."""
        keep = self.moves[:max(0, len(self.moves) - count)]
        self.__init__(self.start_fen)
        for move in keep:
            self.move(move_to_uci(move))

    def state(self):
        legal = self.board.legal_moves()
        status, winner = self.board.status(legal), None
        if self.resigned:
            status, winner = "resignation", "b" if self.resigned == "w" else "w"
        elif status == "checkmate":
            winner = "b" if self.board.turn == "w" else "w"
        elif status == "playing" and self.out_of_time:
            status, winner = "time", "b" if self.out_of_time == "w" else "w"
            army = str.isupper if winner == "w" else str.islower
            if sum(1 for piece in self.board.squares if army(piece)) == 1:
                winner = None  # a king by himself can never give checkmate
        over = status != "playing"
        king = self.board.kings[self.board.turn]
        return {
            "fen": self.board.fen(),
            "turn": self.board.turn,
            "legal": {} if over else moves_by_square(legal),
            "check": square_name(king) if self.board.in_check() else None,
            "over": over,
            "status": status,
            "winner": winner,
            "history": list(self.history),
        }
