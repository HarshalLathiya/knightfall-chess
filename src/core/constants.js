/**
 * Knightfall Chess - Core Constants & Coordinate Helpers
 *
 * Board indexing uses 0..63 in standard FEN order:
 *   0 = a8, 7 = h8 (rank index 0)
 *  56 = a1, 63 = h1 (rank index 7)
 */
(function (root) {
  'use strict';

  const COLORS = {
    WHITE: 'w',
    BLACK: 'b'
  };

  const PIECE_TYPES = {
    PAWN: 'P',
    KNIGHT: 'N',
    BISHOP: 'B',
    ROOK: 'R',
    QUEEN: 'Q',
    KING: 'K'
  };

  const PIECE_NAMES = {
    P: 'Pawn',
    N: 'Knight',
    B: 'Bishop',
    R: 'Rook',
    Q: 'Queen',
    K: 'King'
  };

  const PIECE_VALUES = {
    P: 100,
    N: 320,
    B: 330,
    R: 500,
    Q: 900,
    K: 20000
  };

  const MATERIAL_POINTS = {
    P: 1,
    N: 3,
    B: 3,
    R: 5,
    Q: 9,
    K: 0
  };

  const MOVE_FLAGS = {
    NONE: 0,
    CAPTURE: 1 << 0,
    DOUBLE_PAWN: 1 << 1,
    EN_PASSANT: 1 << 2,
    CASTLE_KING: 1 << 3,
    CASTLE_QUEEN: 1 << 4,
    PROMOTION: 1 << 5
  };

  const CASTLE_RIGHTS = {
    WK: 1 << 0, // White kingside (K)
    WQ: 1 << 1, // White queenside (Q)
    BK: 1 << 2, // Black kingside (k)
    BQ: 1 << 3  // Black queenside (q)
  };

  // Mask applied to castling rights on every move: state.castling &= CASTLING_MASK[from] & CASTLING_MASK[to]
  const CASTLING_MASK = new Array(64).fill(15);
  CASTLING_MASK[0] &= ~CASTLE_RIGHTS.BQ;                   // a8
  CASTLING_MASK[4] &= ~(CASTLE_RIGHTS.BK | CASTLE_RIGHTS.BQ); // e8
  CASTLING_MASK[7] &= ~CASTLE_RIGHTS.BK;                   // h8
  CASTLING_MASK[56] &= ~CASTLE_RIGHTS.WQ;                  // a1
  CASTLING_MASK[60] &= ~(CASTLE_RIGHTS.WK | CASTLE_RIGHTS.WQ); // e1
  CASTLING_MASK[63] &= ~CASTLE_RIGHTS.WK;                  // h1

  const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

  // Direction offsets [dRank, dFile]
  const KNIGHT_OFFSETS = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2],  [1, 2],  [2, -1],  [2, 1]
  ];

  const KING_OFFSETS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1]
  ];

  const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const QUEEN_DIRS = [...BISHOP_DIRS, ...ROOK_DIRS];

  function rankOf(sq) {
    return sq >> 3;
  }

  function fileOf(sq) {
    return sq & 7;
  }

  function makeSq(rank, file) {
    return (rank << 3) | file;
  }

  function isValidCoord(rank, file) {
    return rank >= 0 && rank <= 7 && file >= 0 && file <= 7;
  }

  function sqToAlgebraic(sq) {
    if (sq < 0 || sq > 63) return '-';
    return FILES[sq & 7] + RANKS[sq >> 3];
  }

  function algebraicToSq(alg) {
    if (!alg || alg.length !== 2) return -1;
    const file = FILES.indexOf(alg[0]);
    const rank = RANKS.indexOf(alg[1]);
    if (file === -1 || rank === -1) return -1;
    return (rank << 3) | file;
  }

  function oppositeColor(color) {
    return color === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE;
  }

  function isLightSquare(sq) {
    return (((sq >> 3) + (sq & 7)) & 1) === 0;
  }

  const exportsObj = {
    COLORS,
    PIECE_TYPES,
    PIECE_NAMES,
    PIECE_VALUES,
    MATERIAL_POINTS,
    MOVE_FLAGS,
    CASTLE_RIGHTS,
    CASTLING_MASK,
    INITIAL_FEN,
    FILES,
    RANKS,
    KNIGHT_OFFSETS,
    KING_OFFSETS,
    BISHOP_DIRS,
    ROOK_DIRS,
    QUEEN_DIRS,
    rankOf,
    fileOf,
    makeSq,
    isValidCoord,
    sqToAlgebraic,
    algebraicToSq,
    oppositeColor,
    isLightSquare
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsObj;
  } else {
    root.Knightfall = root.Knightfall || {};
    root.Knightfall.Constants = exportsObj;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);