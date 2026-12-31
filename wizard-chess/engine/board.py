"""The rules of chess.

Squares are numbered 0-63: a1 = 0, b1 = 1 ... h8 = 63.
Pieces are single letters, the same ones FEN uses: capitals are white
("PNBRQK"), lower case is black ("pnbrqk"), and "." is an empty square.
A move is a tuple: (from_square, to_square, promotion), where promotion is
"q", "r", "b", "n" or "" for every ordinary move.
"""

START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
EMPTY = "."

ROOK_DIRS = [(0, 1), (0, -1), (1, 0), (-1, 0)]
BISHOP_DIRS = [(1, 1), (1, -1), (-1, 1), (-1, -1)]
KNIGHT_JUMPS = [(1, 2), (2, 1), (2, -1), (1, -2), (-1, -2), (-2, -1), (-2, 1), (-1, 2)]


def square_name(sq):
    return "abcdefgh"[sq % 8] + str(sq // 8 + 1)


def parse_square(name):
    if len(name) != 2 or name[0] not in "abcdefgh" or name[1] not in "12345678":
        raise ValueError(f"not a square: {name!r}")
    return "abcdefgh".index(name[0]) + 8 * (int(name[1]) - 1)


def _steps(sq, offsets):
    """Squares reached from sq by single steps, leaving out any off the board."""
    file, rank = sq % 8, sq // 8
    return [(rank + dr) * 8 + file + df for df, dr in offsets
            if 0 <= file + df < 8 and 0 <= rank + dr < 8]


def _ray(sq, direction):
    """Every square from sq to the edge of the board in one direction."""
    file, rank = sq % 8, sq // 8
    df, dr = direction
    squares = []
    while 0 <= file + df < 8 and 0 <= rank + dr < 8:
        file, rank = file + df, rank + dr
        squares.append(rank * 8 + file)
    return squares


# Worked out once, so finding moves is just a matter of looking them up.
KNIGHT_TO = [_steps(s, KNIGHT_JUMPS) for s in range(64)]
KING_TO = [_steps(s, ROOK_DIRS + BISHOP_DIRS) for s in range(64)]
ROOK_RAYS = [[r for d in ROOK_DIRS if (r := _ray(s, d))] for s in range(64)]
BISHOP_RAYS = [[r for d in BISHOP_DIRS if (r := _ray(s, d))] for s in range(64)]
SLIDER_RAYS = {
    "r": ROOK_RAYS,
    "b": BISHOP_RAYS,
    "q": [ROOK_RAYS[s] + BISHOP_RAYS[s] for s in range(64)],
}
PAWN_HITS = {  # squares a pawn attacks
    "w": [_steps(s, [(-1, 1), (1, 1)]) for s in range(64)],
    "b": [_steps(s, [(-1, -1), (1, -1)]) for s in range(64)],
}
# Touching one of these squares ends the right to castle on that side.
CASTLE_LOSS = {0: "Q", 7: "K", 4: "KQ", 56: "q", 63: "k", 60: "kq"}


class Board:
    def __init__(self, fen=START_FEN):
        self.set_fen(fen)

    # ----- reading and writing positions ---------------------------------

    def set_fen(self, fen):
        parts = fen.split()
        self.squares = [EMPTY] * 64
        for i, row in enumerate(parts[0].split("/")):
            sq = (7 - i) * 8
            for ch in row:
                if ch.isdigit():
                    sq += int(ch)
                else:
                    self.squares[sq] = ch
                    sq += 1
        self.turn = parts[1]
        self.castling = "" if parts[2] == "-" else parts[2]
        self.ep = None if parts[3] == "-" else parse_square(parts[3])
        self.halfmove = int(parts[4]) if len(parts) > 4 else 0
        self.fullmove = int(parts[5]) if len(parts) > 5 else 1
        # Kings may be missing: some lessons use a board with only a few pieces.
        self.kings = {"w": self._find("K"), "b": self._find("k")}
        self._undo = []
        self.seen = [self.key()]  # positions so far, for the repetition rule

    def _find(self, piece):
        return self.squares.index(piece) if piece in self.squares else None

    def fen(self):
        rows = []
        for rank in range(7, -1, -1):
            row, gap = "", 0
            for piece in self.squares[rank * 8:rank * 8 + 8]:
                if piece == EMPTY:
                    gap += 1
                else:
                    row += (str(gap) if gap else "") + piece
                    gap = 0
            rows.append(row + (str(gap) if gap else ""))
        ep = square_name(self.ep) if self.ep is not None else "-"
        return (f"{'/'.join(rows)} {self.turn} {self.castling or '-'} {ep} "
                f"{self.halfmove} {self.fullmove}")

    def key(self):
        """Two positions are 'the same' for the repetition rule if this matches."""
        return ("".join(self.squares), self.turn, self.castling, self._usable_ep())

    def _usable_ep(self):
        """The en passant square, but only if a pawn could really capture there."""
        if self.ep is None:
            return None
        pawn = "P" if self.turn == "w" else "p"
        behind = PAWN_HITS["b" if self.turn == "w" else "w"][self.ep]
        return self.ep if any(self.squares[s] == pawn for s in behind) else None

    # ----- attacks and check ---------------------------------------------

    def attacked(self, sq, by):
        """Is square sq attacked by the side `by` ('w' or 'b')?"""
        squares = self.squares
        if by == "w":
            pawn, knight, bishop, rook, queen, king = "PNBRQK"
        else:
            pawn, knight, bishop, rook, queen, king = "pnbrqk"
        # Look outwards from sq. A black pawn's hits point back at white pawns.
        for s in PAWN_HITS["b" if by == "w" else "w"][sq]:
            if squares[s] == pawn:
                return True
        for s in KNIGHT_TO[sq]:
            if squares[s] == knight:
                return True
        for s in KING_TO[sq]:
            if squares[s] == king:
                return True
        for rays, slider in ((ROOK_RAYS[sq], rook), (BISHOP_RAYS[sq], bishop)):
            for ray in rays:
                for s in ray:
                    piece = squares[s]
                    if piece != EMPTY:
                        if piece == slider or piece == queen:
                            return True
                        break
        return False

    def in_check(self, side=None):
        side = side or self.turn
        king = self.kings[side]
        return king is not None and self.attacked(king, "b" if side == "w" else "w")

    # ----- finding moves --------------------------------------------------

    def pseudo_moves(self, captures_only=False):
        """Moves that follow each piece's pattern. Some may leave the king in
        check; legal_moves() removes those."""
        squares, white = self.squares, self.turn == "w"
        moves = []
        for sq, piece in enumerate(squares):
            if piece == EMPTY or piece.isupper() != white:
                continue
            kind = piece.lower()
            if kind == "p":
                self._pawn_moves(sq, white, captures_only, moves)
            elif kind in "nk":
                for to in (KNIGHT_TO if kind == "n" else KING_TO)[sq]:
                    target = squares[to]
                    if target == EMPTY:
                        if not captures_only:
                            moves.append((sq, to, ""))
                    elif target.isupper() != white:
                        moves.append((sq, to, ""))
                if kind == "k" and not captures_only and self.castling:
                    self._castling_moves(sq, white, moves)
            else:
                for ray in SLIDER_RAYS[kind][sq]:
                    for to in ray:
                        target = squares[to]
                        if target == EMPTY:
                            if not captures_only:
                                moves.append((sq, to, ""))
                        else:
                            if target.isupper() != white:
                                moves.append((sq, to, ""))
                            break
        return moves

    def _pawn_moves(self, sq, white, captures_only, moves):
        squares = self.squares
        step, home, last = (8, 1, 7) if white else (-8, 6, 0)

        def add(to):
            if to // 8 == last:
                moves.extend((sq, to, p) for p in "qrbn")
            else:
                moves.append((sq, to, ""))

        one = sq + step
        if 0 <= one < 64 and squares[one] == EMPTY:
            if not captures_only or one // 8 == last:
                add(one)
            if not captures_only and sq // 8 == home and squares[one + step] == EMPTY:
                moves.append((sq, one + step, ""))
        for to in PAWN_HITS["w" if white else "b"][sq]:
            target = squares[to]
            if target != EMPTY and target.isupper() != white:
                add(to)
            elif to == self.ep and target == EMPTY:
                moves.append((sq, to, ""))  # en passant

    def _castling_moves(self, sq, white, moves):
        """Castling needs: the right to castle, an empty path, and a king that
        is not in check and does not pass through or land on an attacked square."""
        home, enemy = (4, "b") if white else (60, "w")
        if sq != home:
            return
        kingside, queenside = ("K", "Q") if white else ("k", "q")
        empty = lambda *path: all(self.squares[s] == EMPTY for s in path)
        safe = lambda *path: not any(self.attacked(s, enemy) for s in path)
        if kingside in self.castling and empty(sq + 1, sq + 2) and safe(sq, sq + 1, sq + 2):
            moves.append((sq, sq + 2, ""))
        if (queenside in self.castling and empty(sq - 1, sq - 2, sq - 3)
                and safe(sq, sq - 1, sq - 2)):
            moves.append((sq, sq - 2, ""))

    def legal_moves(self, captures_only=False):
        side, legal = self.turn, []
        for move in self.pseudo_moves(captures_only):
            self.make(move)
            if not self.in_check(side):
                legal.append(move)
            self.unmake()
        return legal

    # ----- playing moves --------------------------------------------------

    def make(self, move):
        """Play a move without checking it. unmake() takes it back."""
        frm, to, promotion = move
        squares, side = self.squares, self.turn
        piece, captured, taken_at = squares[frm], squares[to], to
        kind = piece.lower()
        if kind == "p" and to == self.ep and captured == EMPTY:
            taken_at = to - 8 if side == "w" else to + 8  # en passant
            captured = squares[taken_at]
        self._undo.append((move, piece, captured, taken_at, self.castling,
                           self.ep, self.halfmove))
        squares[taken_at] = EMPTY
        squares[frm] = EMPTY
        if promotion:
            squares[to] = promotion.upper() if side == "w" else promotion
        else:
            squares[to] = piece

        self.ep = None
        if kind == "k":
            self.kings[side] = to
            if abs(to - frm) == 2:  # castling: bring the rook across too
                rook_from, rook_to = (to + 1, to - 1) if to > frm else (to - 2, to + 1)
                squares[rook_to], squares[rook_from] = squares[rook_from], EMPTY
        elif kind == "p" and abs(to - frm) == 16:
            self.ep = (frm + to) // 2
        if self.castling:
            for sq in (frm, to):
                for right in CASTLE_LOSS.get(sq, ""):
                    self.castling = self.castling.replace(right, "")
        self.halfmove = 0 if kind == "p" or captured != EMPTY else self.halfmove + 1
        if side == "b":
            self.fullmove += 1
        self.turn = "b" if side == "w" else "w"

    def unmake(self):
        move, piece, captured, taken_at, castling, ep, halfmove = self._undo.pop()
        frm, to, _ = move
        squares = self.squares
        self.turn = side = "b" if self.turn == "w" else "w"
        squares[to] = EMPTY
        squares[taken_at] = captured
        squares[frm] = piece
        if piece in "Kk":
            self.kings[side] = frm
            if abs(to - frm) == 2:
                rook_from, rook_to = (to + 1, to - 1) if to > frm else (to - 2, to + 1)
                squares[rook_from], squares[rook_to] = squares[rook_to], EMPTY
        self.castling, self.ep, self.halfmove = castling, ep, halfmove
        if side == "b":
            self.fullmove -= 1

    # ----- how the game ends ----------------------------------------------

    def status(self, legal=None):
        """'playing', 'checkmate', or the reason the game is drawn."""
        if not (self.legal_moves() if legal is None else legal):
            return "checkmate" if self.in_check() else "stalemate"
        if self.halfmove >= 100:
            return "fifty-move rule"
        if self.seen.count(self.key()) >= 3:
            return "threefold repetition"
        if self._too_few_pieces():
            return "insufficient material"
        return "playing"

    def _too_few_pieces(self):
        """King against king, with at most one bishop or knight, or with
        bishops that all stand on one colour: nobody can ever give checkmate."""
        left = [(p.lower(), s) for s, p in enumerate(self.squares) if p not in ".Kk"]
        if any(kind in "pqr" for kind, _ in left):
            return False
        if len(left) <= 1:
            return True
        return (all(kind == "b" for kind, _ in left)
                and len({(s % 8 + s // 8) % 2 for _, s in left}) == 1)

    # ----- writing moves down ---------------------------------------------

    def san(self, move, legal=None):
        """The usual written form of a legal move: e4, Nxf3, O-O, e8=Q#."""
        frm, to, promotion = move
        kind = self.squares[frm].upper()
        capture = self.squares[to] != EMPTY or (kind == "P" and to == self.ep)
        if kind == "K" and abs(to - frm) == 2:
            text = "O-O" if to > frm else "O-O-O"
        elif kind == "P":
            text = (square_name(frm)[0] + "x" if capture else "") + square_name(to)
            text += "=" + promotion.upper() if promotion else ""
        else:
            # If two matching pieces could go there, say which one moved.
            rivals = [m[0] for m in (legal or self.legal_moves())
                      if m[1] == to and m[0] != frm and self.squares[m[0]] == self.squares[frm]]
            which = ""
            if rivals:
                name = square_name(frm)
                if all(r % 8 != frm % 8 for r in rivals):
                    which = name[0]
                elif all(r // 8 != frm // 8 for r in rivals):
                    which = name[1]
                else:
                    which = name
            text = kind + which + ("x" if capture else "") + square_name(to)
        self.make(move)
        if self.in_check():
            text += "+" if self.legal_moves() else "#"
        self.unmake()
        return text


def move_to_uci(move):
    return square_name(move[0]) + square_name(move[1]) + move[2]


def parse_uci(text):
    if not isinstance(text, str) or len(text) not in (4, 5):
        raise ValueError("a move looks like e2e4, or e7e8q when a pawn promotes")
    promotion = text[4:]
    if promotion and promotion not in "qrbn":
        raise ValueError(f"cannot promote to {promotion!r}")
    return parse_square(text[:2]), parse_square(text[2:4]), promotion
