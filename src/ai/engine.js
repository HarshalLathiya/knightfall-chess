/**
 * Knightfall Chess - Client-Side AI Engine
 *
 * Implements Negamax search with Alpha-Beta pruning, Quiescence Search,
 * MVV-LVA + Killer move ordering, and tapered Piece-Square Table evaluation.
 */
(function (root) {
  'use strict';

  const C = typeof module !== 'undefined' && module.exports
    ? require('../core/constants.js')
    : root.Knightfall.Constants;

  const Rules = typeof module !== 'undefined' && module.exports
    ? require('../core/rules.js')
    : root.Knightfall.Rules;

  const { COLORS, PIECE_TYPES, PIECE_VALUES, MOVE_FLAGS } = C;

  const INF = 1000000;
  const MATE_SCORE = 900000;

  const PST = {
    P: [
       0,  0,  0,  0,  0,  0,  0,  0,
      50, 50, 50, 50, 50, 50, 50, 50,
      10, 10, 20, 30, 30, 20, 10, 10,
       5,  5, 10, 27, 27, 10,  5,  5,
       0,  0,  0, 24, 24,  0,  0,  0,
       5, -5,-10,  0,  0,-10, -5,  5,
       5, 10, 10,-22,-22, 10, 10,  5,
       0,  0,  0,  0,  0,  0,  0,  0
    ],
    N: [
      -50,-40,-30,-30,-30,-30,-40,-50,
      -40,-20,  0,  0,  0,  0,-20,-40,
      -30,  0, 10, 15, 15, 10,  0,-30,
      -30,  5, 15, 20, 20, 15,  5,-30,
      -30,  0, 15, 20, 20, 15,  0,-30,
      -30,  5, 10, 15, 15, 10,  5,-30,
      -40,-20,  0,  5,  5,  0,-20,-40,
      -50,-40,-30,-30,-30,-30,-40,-50
    ],
    B: [
      -20,-10,-10,-10,-10,-10,-10,-20,
      -10,  0,  0,  0,  0,  0,  0,-10,
      -10,  0,  5, 10, 10,  5,  0,-10,
      -10,  5,  5, 10, 10,  5,  5,-10,
      -10,  0, 10, 10, 10, 10,  0,-10,
      -10, 10, 10, 10, 10, 10, 10,-10,
      -10,  5,  0,  0,  0,  0,  5,-10,
      -20,-10,-10,-10,-10,-10,-10,-20
    ],
    R: [
       0,  0,  0,  0,  0,  0,  0,  0,
       5, 10, 10, 10, 10, 10, 10,  5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
       0,  0,  0,  5,  5,  0,  0,  0
    ],
    Q: [
      -20,-10,-10, -5, -5,-10,-10,-20,
      -10,  0,  0,  0,  0,  0,  0,-10,
      -10,  0,  5,  5,  5,  5,  0,-10,
       -5,  0,  5,  5,  5,  5,  0, -5,
        0,  0,  5,  5,  5,  5,  0, -5,
      -10,  5,  5,  5,  5,  5,  0,-10,
      -10,  0,  5,  0,  0,  0,  0,-10,
      -20,-10,-10, -5, -5,-10,-10,-20
    ],
    K_MID: [
      -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30,
      -20,-30,-30,-40,-40,-30,-30,-20,
      -10,-20,-20,-20,-20,-20,-20,-10,
       20, 20,  0,  0,  0,  0, 20, 20,
       20, 30, 10,  0,  0, 10, 30, 20
    ],
    K_END: [
      -50,-40,-30,-20,-20,-30,-40,-50,
      -30,-20,-10,  0,  0,-10,-20,-30,
      -30,-10, 20, 30, 30, 20,-10,-30,
      -30,-10, 30, 40, 40, 30,-10,-30,
      -30,-10, 30, 40, 40, 30,-10,-30,
      -30,-10, 20, 30, 30, 20,-10,-30,
      -30,-30,  0,  0,  0,  0,-30,-30,
      -50,-30,-30,-30,-30,-30,-30,-50
    ]
  };

  const DIFFICULTY_CONFIG = {
    casual: { depth: 1, quiescenceDepth: 0, noise: 38, timeLimitMs: 300 },
    club:   { depth: 2, quiescenceDepth: 3, noise: 8,  timeLimitMs: 600 },
    master: { depth: 3, quiescenceDepth: 4, noise: 0,  timeLimitMs: 1200 }
  };

  function evaluate(state) {
    const board = state.board;
    let whiteScore = 0;
    let blackScore = 0;
    let nonPawnMaterial = 0;
    let whiteBishops = 0;
    let blackBishops = 0;

    for (let sq = 0; sq < 64; sq++) {
      const p = board[sq];
      if (!p) continue;
      const color = p[0];
      const type = p[1];
      if (type === PIECE_TYPES.KING) continue;

      const val = PIECE_VALUES[type];
      if (type !== PIECE_TYPES.PAWN) {
        nonPawnMaterial += val;
      }
      if (type === PIECE_TYPES.BISHOP) {
        if (color === COLORS.WHITE) whiteBishops++;
        else blackBishops++;
      }

      const pstSq = color === COLORS.WHITE ? sq : (sq ^ 56);
      const positional = PST[type][pstSq];
      if (color === COLORS.WHITE) {
        whiteScore += val + positional;
      } else {
        blackScore += val + positional;
      }
    }

    const endgameWeight = Math.max(0, Math.min(1, 1 - nonPawnMaterial / 3200));
    for (const color of [COLORS.WHITE, COLORS.BLACK]) {
      const kSq = state.kingSq[color];
      if (kSq === -1) continue;
      const pstSq = color === COLORS.WHITE ? kSq : (kSq ^ 56);
      const kingScore = Math.round(
        PST.K_MID[pstSq] * (1 - endgameWeight) + PST.K_END[pstSq] * endgameWeight
      );
      if (color === COLORS.WHITE) whiteScore += kingScore;
      else blackScore += kingScore;
    }

    if (whiteBishops >= 2) whiteScore += 30;
    if (blackBishops >= 2) blackScore += 30;

    const net = whiteScore - blackScore;
    return state.turn === COLORS.WHITE ? net : -net;
  }

  function scoreMoveForOrder(move, killersAtPly) {
    let score = 0;
    if (move.flags & MOVE_FLAGS.PROMOTION) {
      score += 80000 + PIECE_VALUES[move.promotion];
    }
    if (move.flags & MOVE_FLAGS.CAPTURE) {
      const victim = move.captured ? PIECE_VALUES[move.captured[1]] : 100;
      const attacker = PIECE_VALUES[move.piece[1]];
      score += 50000 + victim * 10 - attacker;
    } else if (killersAtPly) {
      if (killersAtPly[0] && killersAtPly[0].from === move.from && killersAtPly[0].to === move.to) {
        score += 30000;
      } else if (killersAtPly[1] && killersAtPly[1].from === move.from && killersAtPly[1].to === move.to) {
        score += 20000;
      }
    }
    if (move.flags & (MOVE_FLAGS.CASTLE_KING | MOVE_FLAGS.CASTLE_QUEEN)) {
      score += 500;
    }
    return score;
  }

  function orderMoves(moves, killersAtPly) {
    return moves
      .map((move) => ({ move, order: scoreMoveForOrder(move, killersAtPly) }))
      .sort((a, b) => b.order - a.order)
      .map((item) => item.move);
  }

  function quiescence(state, alpha, beta, qDepth, ctx) {
    ctx.nodes++;
    if ((ctx.nodes & 1023) === 0 && Date.now() > ctx.deadline) {
      ctx.aborted = true;
      return alpha;
    }

    const standPat = evaluate(state);
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    if (qDepth <= 0) return alpha;

    const captures = orderMoves(Rules.generateLegalMoves(state, true), null);
    for (let i = 0; i < captures.length; i++) {
      const move = captures[i];
      const undo = Rules.makeMove(state, move);
      const score = -quiescence(state, -beta, -alpha, qDepth - 1, ctx);
      Rules.unmakeMove(state, move, undo);

      if (ctx.aborted) return alpha;
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function negamax(state, depth, ply, alpha, beta, ctx) {
    ctx.nodes++;
    if ((ctx.nodes & 1023) === 0 && Date.now() > ctx.deadline) {
      ctx.aborted = true;
      return alpha;
    }

    if (state.halfmoveClock >= 100 || Rules.hasInsufficientMaterial(state)) {
      return 0;
    }

    if (depth <= 0) {
      return ctx.quiescenceDepth > 0
        ? quiescence(state, alpha, beta, ctx.quiescenceDepth, ctx)
        : evaluate(state);
    }

    const legal = Rules.generateLegalMoves(state, false);
    if (legal.length === 0) {
      return Rules.isInCheck(state, state.turn) ? -MATE_SCORE + ply : 0;
    }

    const ordered = orderMoves(legal, ctx.killers[ply]);
    let best = -INF;

    for (let i = 0; i < ordered.length; i++) {
      const move = ordered[i];
      const undo = Rules.makeMove(state, move);
      const score = -negamax(state, depth - 1, ply + 1, -beta, -alpha, ctx);
      Rules.unmakeMove(state, move, undo);

      if (ctx.aborted) return best;

      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) {
        if ((move.flags & MOVE_FLAGS.CAPTURE) === 0 && ctx.killers[ply]) {
          ctx.killers[ply][1] = ctx.killers[ply][0];
          ctx.killers[ply][0] = move;
        }
        break;
      }
    }

    return best;
  }

  function chooseBestMove(originalState, difficulty = 'club', positionCounts = null) {
    const cfg = DIFFICULTY_CONFIG[difficulty] || DIFFICULTY_CONFIG.club;
    const state = Rules.cloneState(originalState);
    const legal = Rules.generateLegalMoves(state, false);
    if (legal.length === 0) return null;
    if (legal.length === 1) return { move: legal[0], score: 0, nodes: 1 };

    const ordered = orderMoves(legal, null);
    const ctx = {
      nodes: 0,
      quiescenceDepth: cfg.quiescenceDepth,
      deadline: Date.now() + cfg.timeLimitMs,
      aborted: false,
      killers: Array.from({ length: 16 }, () => [null, null])
    };

    let bestMove = ordered[0];
    let bestScore = -INF;

    for (let i = 0; i < ordered.length; i++) {
      const move = ordered[i];
      const undo = Rules.makeMove(state, move);

      let score;
      let isRepetitionDraw = false;
      if (positionCounts) {
        const replies = Rules.generateLegalMoves(state, false);
        const key = Rules.getPositionKey(state, replies);
        if ((positionCounts.get(key) || 0) >= 2) {
          isRepetitionDraw = true;
        }
      }

      if (isRepetitionDraw) {
        score = 0;
      } else {
        score = -negamax(state, cfg.depth - 1, 1, -INF, INF, ctx);
      }

      Rules.unmakeMove(state, move, undo);

      if (ctx.aborted && i > 0) break;

      const noisyScore = cfg.noise > 0
        ? score + (Math.random() * 2 - 1) * cfg.noise
        : score;

      if (noisyScore > bestScore) {
        bestScore = noisyScore;
        bestMove = move;
      }
    }

    return {
      move: bestMove,
      score: Math.round(bestScore),
      nodes: ctx.nodes
    };
  }

  const exportsObj = {
    DIFFICULTY_CONFIG,
    evaluate,
    chooseBestMove
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsObj;
  } else {
    root.Knightfall = root.Knightfall || {};
    root.Knightfall.AI = exportsObj;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);