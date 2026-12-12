/**
 * Knightfall Chess - Core Rules & Move Generation Engine
 *
 * Pure, framework-free chess rules implementation covering:
 * - FEN parsing and serialization
 * - Pseudo-legal and strictly legal move generation
 * - Fast makeMove / unmakeMove reversible state updates
 * - Castling, en passant, and pawn promotion
 * - Check, checkmate, stalemate, insufficient material, and fifty-move detection
 * - Standard Algebraic Notation (SAN) formatting
 */
(function (root) {
  'use strict';

  const C = typeof module !== 'undefined' && module.exports
    ? require('./constants.js')
    : root.Knightfall.Constants;

  const {
    COLORS, PIECE_TYPES, MOVE_FLAGS, CASTLE_RIGHTS, CASTLING_MASK,
    INITIAL_FEN, FILES, RANKS, KNIGHT_OFFSETS, KING_OFFSETS,
    BISHOP_DIRS, ROOK_DIRS,
    rankOf, fileOf, makeSq, isValidCoord, sqToAlgebraic, algebraicToSq,
    oppositeColor, isLightSquare
  } = C;

  const PROMOTION_PIECES = [
    PIECE_TYPES.QUEEN,
    PIECE_TYPES.ROOK,
    PIECE_TYPES.BISHOP,
    PIECE_TYPES.KNIGHT
  ];

  /**
   * Parse a FEN string into a mutable ChessPosition state object.
   */
  function parseFEN(fen = INITIAL_FEN) {
    const parts = fen.trim().split(/\s+/);
    if (parts.length < 4) {
      throw new Error(`Invalid FEN: "${fen}"`);
    }

    const [placement, turn, castlingStr, epStr, halfStr = '0', fullStr = '1'] = parts;
    const board = new Array(64).fill(null);
    const kingSq = { w: -1, b: -1 };

    const ranks = placement.split('/');
    if (ranks.length !== 8) {
      throw new Error(`Invalid FEN board ranks in "${fen}"`);
    }

    for (let r = 0; r < 8; r++) {
      let f = 0;
      for (const ch of ranks[r]) {
        if (ch >= '1' && ch <= '8') {
          f += Number(ch);
        } else {
          const color = ch === ch.toUpperCase() ? COLORS.WHITE : COLORS.BLACK;
          const type = ch.toUpperCase();
          const sq = makeSq(r, f);
          board[sq] = color + type;
          if (type === PIECE_TYPES.KING) {
            kingSq[color] = sq;
          }
          f++;
        }
      }
      if (f !== 8) {
        throw new Error(`Invalid FEN rank width at rank ${8 - r}`);
      }
    }

    let castling = 0;
    if (castlingStr.includes('K')) castling |= CASTLE_RIGHTS.WK;
    if (castlingStr.includes('Q')) castling |= CASTLE_RIGHTS.WQ;
    if (castlingStr.includes('k')) castling |= CASTLE_RIGHTS.BK;
    if (castlingStr.includes('q')) castling |= CASTLE_RIGHTS.BQ;

    return {
      board,
      turn: turn === COLORS.BLACK ? COLORS.BLACK : COLORS.WHITE,
      castling,
      epSquare: epStr === '-' ? -1 : algebraicToSq(epStr),
      halfmoveClock: parseInt(halfStr, 10) || 0,
      fullmoveNumber: parseInt(fullStr, 10) || 1,
      kingSq
    };
  }

  /**
   * Clone a ChessPosition state cleanly.
   */
  function cloneState(state) {
    return {
      board: state.board.slice(),
      turn: state.turn,
      castling: state.castling,
      epSquare: state.epSquare,
      halfmoveClock: state.halfmoveClock,
      fullmoveNumber: state.fullmoveNumber,
      kingSq: { w: state.kingSq.w, b: state.kingSq.b }
    };
  }

  /**
   * Serialize the board placement + metadata to a FEN string.
   */
  function toFEN(state) {
    const placement = [];
    for (let r = 0; r < 8; r++) {
      let row = '';
      let empty = 0;
      for (let f = 0; f < 8; f++) {
        const piece = state.board[makeSq(r, f)];
        if (!piece) {
          empty++;
        } else {
          if (empty > 0) {
            row += empty;
            empty = 0;
          }
          row += piece[0] === COLORS.WHITE ? piece[1] : piece[1].toLowerCase();
        }
      }
      if (empty > 0) row += empty;
      placement.push(row);
    }

    let castling = '';
    if (state.castling & CASTLE_RIGHTS.WK) castling += 'K';
    if (state.castling & CASTLE_RIGHTS.WQ) castling += 'Q';
    if (state.castling & CASTLE_RIGHTS.BK) castling += 'k';
    if (state.castling & CASTLE_RIGHTS.BQ) castling += 'q';
    if (!castling) castling = '-';

    const ep = state.epSquare === -1 ? '-' : sqToAlgebraic(state.epSquare);
    return `${placement.join('/')} ${state.turn} ${castling} ${ep} ${state.halfmoveClock} ${state.fullmoveNumber}`;
  }

  /**
   * Canonical key for FIDE threefold repetition detection.
   * Per FIDE rules, en passant square only distinguishes positions if an EP capture is legal.
   */
  function getPositionKey(state, legalMoves) {
    const base = toFEN(state).split(' ').slice(0, 3).join(' ');
    const hasLegalEp = state.epSquare !== -1 &&
      legalMoves.some((m) => (m.flags & MOVE_FLAGS.EN_PASSANT) !== 0);
    return `${base} ${hasLegalEp ? sqToAlgebraic(state.epSquare) : '-'}`;
  }

  /**
   * Check whether a square is attacked by any piece of `attackerColor`.
   */
  function isSquareAttacked(state, sq, attackerColor) {
    const board = state.board;
    const r = rankOf(sq);
    const f = fileOf(sq);

    // 1. Pawn attacks (checked in reverse from target square)
    const pawnDir = attackerColor === COLORS.WHITE ? 1 : -1;
    const pawnPiece = attackerColor + PIECE_TYPES.PAWN;
    const pr = r + pawnDir;
    if (pr >= 0 && pr <= 7) {
      if (f > 0 && board[makeSq(pr, f - 1)] === pawnPiece) return true;
      if (f < 7 && board[makeSq(pr, f + 1)] === pawnPiece) return true;
    }

    // 2. Knight attacks
    const knightPiece = attackerColor + PIECE_TYPES.KNIGHT;
    for (let i = 0; i < KNIGHT_OFFSETS.length; i++) {
      const nr = r + KNIGHT_OFFSETS[i][0];
      const nf = f + KNIGHT_OFFSETS[i][1];
      if (isValidCoord(nr, nf) && board[makeSq(nr, nf)] === knightPiece) {
        return true;
      }
    }

    // 3. King attacks
    const kingPiece = attackerColor + PIECE_TYPES.KING;
    for (let i = 0; i < KING_OFFSETS.length; i++) {
      const kr = r + KING_OFFSETS[i][0];
      const kf = f + KING_OFFSETS[i][1];
      if (isValidCoord(kr, kf) && board[makeSq(kr, kf)] === kingPiece) {
        return true;
      }
    }

    // 4. Diagonal sliders (Bishop / Queen)
    const bishopPiece = attackerColor + PIECE_TYPES.BISHOP;
    const queenPiece = attackerColor + PIECE_TYPES.QUEEN;
    for (let d = 0; d < BISHOP_DIRS.length; d++) {
      let sr = r + BISHOP_DIRS[d][0];
      let sf = f + BISHOP_DIRS[d][1];
      while (isValidCoord(sr, sf)) {
        const p = board[makeSq(sr, sf)];
        if (p) {
          if (p === bishopPiece || p === queenPiece) return true;
          break;
        }
        sr += BISHOP_DIRS[d][0];
        sf += BISHOP_DIRS[d][1];
      }
    }

    // 5. Orthogonal sliders (Rook / Queen)
    const rookPiece = attackerColor + PIECE_TYPES.ROOK;
    for (let d = 0; d < ROOK_DIRS.length; d++) {
      let sr = r + ROOK_DIRS[d][0];
      let sf = f + ROOK_DIRS[d][1];
      while (isValidCoord(sr, sf)) {
        const p = board[makeSq(sr, sf)];
        if (p) {
          if (p === rookPiece || p === queenPiece) return true;
          break;
        }
        sr += ROOK_DIRS[d][0];
        sf += ROOK_DIRS[d][1];
      }
    }

    return false;
  }

  function isInCheck(state, color = state.turn) {
    const kSq = state.kingSq[color];
    if (kSq === -1) return false;
    return isSquareAttacked(state, kSq, oppositeColor(color));
  }

  /**
   * Generate all pseudo-legal moves for the active side.
   */
  function generatePseudoLegalMoves(state, onlyCaptures = false) {
    const moves = [];
    const board = state.board;
    const color = state.turn;
    const enemy = oppositeColor(color);

    for (let sq = 0; sq < 64; sq++) {
      const piece = board[sq];
      if (!piece || piece[0] !== color) continue;

      const type = piece[1];
      const r = rankOf(sq);
      const f = fileOf(sq);

      if (type === PIECE_TYPES.PAWN) {
        const dir = color === COLORS.WHITE ? -1 : 1;
        const startRank = color === COLORS.WHITE ? 6 : 1;
        const promoRank = color === COLORS.WHITE ? 0 : 7;

        // Forward pushes
        if (!onlyCaptures) {
          const oneR = r + dir;
          if (isValidCoord(oneR, f)) {
            const oneSq = makeSq(oneR, f);
            if (!board[oneSq]) {
              if (oneR === promoRank) {
                for (const promo of PROMOTION_PIECES) {
                  moves.push({ from: sq, to: oneSq, piece, captured: null, promotion: promo, flags: MOVE_FLAGS.PROMOTION });
                }
              } else {
                moves.push({ from: sq, to: oneSq, piece, captured: null, promotion: null, flags: MOVE_FLAGS.NONE });
                // Double push from starting rank
                if (r === startRank) {
                  const twoSq = makeSq(r + dir * 2, f);
                  if (!board[twoSq]) {
                    moves.push({ from: sq, to: twoSq, piece, captured: null, promotion: null, flags: MOVE_FLAGS.DOUBLE_PAWN });
                  }
                }
              }
            }
          }
        }

        // Diagonal captures & en passant
        for (const df of [-1, 1]) {
          const cr = r + dir;
          const cf = f + df;
          if (!isValidCoord(cr, cf)) continue;
          const targetSq = makeSq(cr, cf);
          const target = board[targetSq];

          if (target && target[0] === enemy) {
            if (cr === promoRank) {
              for (const promo of PROMOTION_PIECES) {
                moves.push({
                  from: sq,
                  to: targetSq,
                  piece,
                  captured: target,
                  promotion: promo,
                  flags: MOVE_FLAGS.CAPTURE | MOVE_FLAGS.PROMOTION
                });
              }
            } else {
              moves.push({
                from: sq,
                to: targetSq,
                piece,
                captured: target,
                promotion: null,
                flags: MOVE_FLAGS.CAPTURE
              });
            }
          } else if (targetSq === state.epSquare) {
            moves.push({
              from: sq,
              to: targetSq,
              piece,
              captured: enemy + PIECE_TYPES.PAWN,
              promotion: null,
              flags: MOVE_FLAGS.CAPTURE | MOVE_FLAGS.EN_PASSANT
            });
          }
        }
      } else if (type === PIECE_TYPES.KNIGHT || type === PIECE_TYPES.KING) {
        const offsets = type === PIECE_TYPES.KNIGHT ? KNIGHT_OFFSETS : KING_OFFSETS;
        for (let i = 0; i < offsets.length; i++) {
          const tr = r + offsets[i][0];
          const tf = f + offsets[i][1];
          if (!isValidCoord(tr, tf)) continue;
          const targetSq = makeSq(tr, tf);
          const target = board[targetSq];
          if (!target) {
            if (!onlyCaptures) {
              moves.push({ from: sq, to: targetSq, piece, captured: null, promotion: null, flags: MOVE_FLAGS.NONE });
            }
          } else if (target[0] === enemy) {
            moves.push({ from: sq, to: targetSq, piece, captured: target, promotion: null, flags: MOVE_FLAGS.CAPTURE });
          }
        }

        // Castling (only when not generating captures-only)
        if (type === PIECE_TYPES.KING && !onlyCaptures) {
          if (color === COLORS.WHITE && sq === 60) {
            if (
              (state.castling & CASTLE_RIGHTS.WK) &&
              !board[61] && !board[62] && board[63] === 'wR' &&
              !isSquareAttacked(state, 60, COLORS.BLACK) &&
              !isSquareAttacked(state, 61, COLORS.BLACK) &&
              !isSquareAttacked(state, 62, COLORS.BLACK)
            ) {
              moves.push({ from: 60, to: 62, piece, captured: null, promotion: null, flags: MOVE_FLAGS.CASTLE_KING });
            }
            if (
              (state.castling & CASTLE_RIGHTS.WQ) &&
              !board[59] && !board[58] && !board[57] && board[56] === 'wR' &&
              !isSquareAttacked(state, 60, COLORS.BLACK) &&
              !isSquareAttacked(state, 59, COLORS.BLACK) &&
              !isSquareAttacked(state, 58, COLORS.BLACK)
            ) {
              moves.push({ from: 60, to: 58, piece, captured: null, promotion: null, flags: MOVE_FLAGS.CASTLE_QUEEN });
            }
          } else if (color === COLORS.BLACK && sq === 4) {
            if (
              (state.castling & CASTLE_RIGHTS.BK) &&
              !board[5] && !board[6] && board[7] === 'bR' &&
              !isSquareAttacked(state, 4, COLORS.WHITE) &&
              !isSquareAttacked(state, 5, COLORS.WHITE) &&
              !isSquareAttacked(state, 6, COLORS.WHITE)
            ) {
              moves.push({ from: 4, to: 6, piece, captured: null, promotion: null, flags: MOVE_FLAGS.CASTLE_KING });
            }
            if (
              (state.castling & CASTLE_RIGHTS.BQ) &&
              !board[3] && !board[2] && !board[1] && board[0] === 'bR' &&
              !isSquareAttacked(state, 4, COLORS.WHITE) &&
              !isSquareAttacked(state, 3, COLORS.WHITE) &&
              !isSquareAttacked(state, 2, COLORS.WHITE)
            ) {
              moves.push({ from: 4, to: 2, piece, captured: null, promotion: null, flags: MOVE_FLAGS.CASTLE_QUEEN });
            }
          }
        }
      } else {
        // Sliding pieces: B, R, Q
        const dirs = type === PIECE_TYPES.BISHOP
          ? BISHOP_DIRS
          : type === PIECE_TYPES.ROOK
            ? ROOK_DIRS
            : C.QUEEN_DIRS;

        for (let d = 0; d < dirs.length; d++) {
          let tr = r + dirs[d][0];
          let tf = f + dirs[d][1];
          while (isValidCoord(tr, tf)) {
            const targetSq = makeSq(tr, tf);
            const target = board[targetSq];
            if (!target) {
              if (!onlyCaptures) {
                moves.push({ from: sq, to: targetSq, piece, captured: null, promotion: null, flags: MOVE_FLAGS.NONE });
              }
            } else {
              if (target[0] === enemy) {
                moves.push({ from: sq, to: targetSq, piece, captured: target, promotion: null, flags: MOVE_FLAGS.CAPTURE });
              }
              break;
            }
            tr += dirs[d][0];
            tf += dirs[d][1];
          }
        }
      }
    }

    return moves;
  }

  /**
   * Apply a move in-place and return an undo record for fast reversal.
   */
  function makeMove(state, move) {
    const board = state.board;
    const color = state.turn;
    const enemy = oppositeColor(color);

    const undo = {
      prevCastling: state.castling,
      prevEpSquare: state.epSquare,
      prevHalfmove: state.halfmoveClock,
      prevFullmove: state.fullmoveNumber,
      prevKingSq: state.kingSq[color],
      epCapturedSq: -1
    };

    board[move.from] = null;

    if (move.flags & MOVE_FLAGS.EN_PASSANT) {
      const capSq = makeSq(rankOf(move.from), fileOf(move.to));
      board[capSq] = null;
      undo.epCapturedSq = capSq;
    }

    if (move.flags & MOVE_FLAGS.CASTLE_KING) {
      const rookFrom = color === COLORS.WHITE ? 63 : 7;
      const rookTo = color === COLORS.WHITE ? 61 : 5;
      board[rookTo] = board[rookFrom];
      board[rookFrom] = null;
    } else if (move.flags & MOVE_FLAGS.CASTLE_QUEEN) {
      const rookFrom = color === COLORS.WHITE ? 56 : 0;
      const rookTo = color === COLORS.WHITE ? 59 : 3;
      board[rookTo] = board[rookFrom];
      board[rookFrom] = null;
    }

    const placedPiece = (move.flags & MOVE_FLAGS.PROMOTION)
      ? color + move.promotion
      : move.piece;
    board[move.to] = placedPiece;

    if (move.piece[1] === PIECE_TYPES.KING) {
      state.kingSq[color] = move.to;
    }

    state.castling &= CASTLING_MASK[move.from] & CASTLING_MASK[move.to];
    state.epSquare = (move.flags & MOVE_FLAGS.DOUBLE_PAWN)
      ? (move.from + move.to) >> 1
      : -1;

    if (move.piece[1] === PIECE_TYPES.PAWN || (move.flags & MOVE_FLAGS.CAPTURE)) {
      state.halfmoveClock = 0;
    } else {
      state.halfmoveClock++;
    }

    if (color === COLORS.BLACK) {
      state.fullmoveNumber++;
    }

    state.turn = enemy;
    return undo;
  }

  /**
   * Reverse a move previously applied with makeMove.
   */
  function unmakeMove(state, move, undo) {
    const board = state.board;
    const mover = oppositeColor(state.turn);

    state.turn = mover;
    state.castling = undo.prevCastling;
    state.epSquare = undo.prevEpSquare;
    state.halfmoveClock = undo.prevHalfmove;
    state.fullmoveNumber = undo.prevFullmove;
    state.kingSq[mover] = undo.prevKingSq;

    if (move.flags & MOVE_FLAGS.CASTLE_KING) {
      const rookFrom = mover === COLORS.WHITE ? 63 : 7;
      const rookTo = mover === COLORS.WHITE ? 61 : 5;
      board[rookFrom] = board[rookTo];
      board[rookTo] = null;
    } else if (move.flags & MOVE_FLAGS.CASTLE_QUEEN) {
      const rookFrom = mover === COLORS.WHITE ? 56 : 0;
      const rookTo = mover === COLORS.WHITE ? 59 : 3;
      board[rookFrom] = board[rookTo];
      board[rookTo] = null;
    }

    board[move.from] = move.piece;

    if (move.flags & MOVE_FLAGS.EN_PASSANT) {
      board[move.to] = null;
      board[undo.epCapturedSq] = move.captured;
    } else {
      board[move.to] = move.captured;
    }
  }

  /**
   * Generate all strictly legal moves for the active side.
   */
  function generateLegalMoves(state, onlyCaptures = false) {
    const pseudo = generatePseudoLegalMoves(state, onlyCaptures);
    const legal = [];
    const mover = state.turn;
    const enemy = oppositeColor(mover);

    for (let i = 0; i < pseudo.length; i++) {
      const move = pseudo[i];
      const undo = makeMove(state, move);
      if (!isSquareAttacked(state, state.kingSq[mover], enemy)) {
        legal.push(move);
      }
      unmakeMove(state, move, undo);
    }

    return legal;
  }

  /**
   * Check FIDE dead-position (insufficient material) conditions.
   */
  function hasInsufficientMaterial(state) {
    const minors = { w: [], b: [] };

    for (let sq = 0; sq < 64; sq++) {
      const p = state.board[sq];
      if (!p) continue;
      const type = p[1];
      if (type === PIECE_TYPES.PAWN || type === PIECE_TYPES.ROOK || type === PIECE_TYPES.QUEEN) {
        return false;
      }
      if (type === PIECE_TYPES.BISHOP || type === PIECE_TYPES.KNIGHT) {
        minors[p[0]].push({ type, sq });
      }
    }

    const totalMinors = minors.w.length + minors.b.length;
    if (totalMinors <= 1) {
      return true;
    }

    if (
      minors.w.length === 1 &&
      minors.b.length === 1 &&
      minors.w[0].type === PIECE_TYPES.BISHOP &&
      minors.b[0].type === PIECE_TYPES.BISHOP
    ) {
      return isLightSquare(minors.w[0].sq) === isLightSquare(minors.b[0].sq);
    }

    return false;
  }

  /**
   * Format a legal move in Standard Algebraic Notation (SAN),
   * given the pre-move state, pre-move legal moves, and post-move check/mate state.
   */
  function formatSAN(stateBefore, move, legalMovesBefore) {
    if (move.flags & MOVE_FLAGS.CASTLE_KING) {
      return appendCheckSuffix(stateBefore, move, 'O-O');
    }
    if (move.flags & MOVE_FLAGS.CASTLE_QUEEN) {
      return appendCheckSuffix(stateBefore, move, 'O-O-O');
    }

    const type = move.piece[1];
    const isCapture = (move.flags & MOVE_FLAGS.CAPTURE) !== 0;
    const toAlg = sqToAlgebraic(move.to);
    let san = '';

    if (type === PIECE_TYPES.PAWN) {
      if (isCapture) {
        san += FILES[fileOf(move.from)] + 'x';
      }
      san += toAlg;
      if (move.flags & MOVE_FLAGS.PROMOTION) {
        san += '=' + move.promotion;
      }
    } else {
      san += type;

      const ambiguous = legalMovesBefore.filter(
        (m) => m.from !== move.from && m.to === move.to && m.piece === move.piece
      );
      if (ambiguous.length > 0) {
        const sameFile = ambiguous.some((m) => fileOf(m.from) === fileOf(move.from));
        const sameRank = ambiguous.some((m) => rankOf(m.from) === rankOf(move.from));
        if (!sameFile) {
          san += FILES[fileOf(move.from)];
        } else if (!sameRank) {
          san += RANKS[rankOf(move.from)];
        } else {
          san += sqToAlgebraic(move.from);
        }
      }

      if (isCapture) san += 'x';
      san += toAlg;
    }

    return appendCheckSuffix(stateBefore, move, san);
  }

  function appendCheckSuffix(stateBefore, move, baseSan) {
    const undo = makeMove(stateBefore, move);
    const inCheck = isInCheck(stateBefore, stateBefore.turn);
    let suffix = '';
    if (inCheck) {
      const replies = generateLegalMoves(stateBefore);
      suffix = replies.length === 0 ? '#' : '+';
    }
    unmakeMove(stateBefore, move, undo);
    return baseSan + suffix;
  }

  /**
   * Evaluate terminal/draw status for the current position.
   */
  function evaluateGameStatus(state, legalMoves, repetitionCount = 1) {
    if (legalMoves.length === 0) {
      if (isInCheck(state, state.turn)) {
        const winner = oppositeColor(state.turn);
        return {
          isOver: true,
          outcome: winner === COLORS.WHITE ? '1-0' : '0-1',
          winner,
          reason: 'checkmate'
        };
      }
      return {
        isOver: true,
        outcome: '½-½',
        winner: null,
        reason: 'stalemate'
      };
    }

    if (repetitionCount >= 3) {
      return {
        isOver: true,
        outcome: '½-½',
        winner: null,
        reason: 'threefold'
      };
    }

    if (state.halfmoveClock >= 100) {
      return {
        isOver: true,
        outcome: '½-½',
        winner: null,
        reason: 'fifty-move'
      };
    }

    if (hasInsufficientMaterial(state)) {
      return {
        isOver: true,
        outcome: '½-½',
        winner: null,
        reason: 'insufficient'
      };
    }

    return {
      isOver: false,
      outcome: '*',
      winner: null,
      reason: null
    };
  }

  const exportsObj = {
    PROMOTION_PIECES,
    parseFEN,
    cloneState,
    toFEN,
    getPositionKey,
    isSquareAttacked,
    isInCheck,
    generatePseudoLegalMoves,
    generateLegalMoves,
    makeMove,
    unmakeMove,
    formatSAN,
    hasInsufficientMaterial,
    evaluateGameStatus
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsObj;
  } else {
    root.Knightfall = root.Knightfall || {};
    root.Knightfall.Rules = exportsObj;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);