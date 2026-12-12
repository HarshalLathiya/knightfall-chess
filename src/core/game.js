/**
 * Knightfall Chess - Match & State Controller
 *
 * Manages match lifecycle, move history (SAN), undo/redo stacks,
 * threefold repetition counts, captured piece trays, chess clocks,
 * and optional localStorage persistence.
 */
(function (root) {
  'use strict';

  const C = typeof module !== 'undefined' && module.exports
    ? require('./constants.js')
    : root.Knightfall.Constants;

  const Rules = typeof module !== 'undefined' && module.exports
    ? require('./rules.js')
    : root.Knightfall.Rules;

  const { COLORS, INITIAL_FEN, MATERIAL_POINTS, oppositeColor } = C;

  const PIECE_SORT_ORDER = { Q: 0, R: 1, B: 2, N: 3, P: 4 };

  const TIME_CONTROLS = {
    untimed: { id: 'untimed', label: 'Untimed', baseMs: 0, incrementMs: 0 },
    blitz3_2: { id: 'blitz3_2', label: '3 + 2 Blitz', baseMs: 3 * 60 * 1000, incrementMs: 2000 },
    blitz5_0: { id: 'blitz5_0', label: '5 + 0 Blitz', baseMs: 5 * 60 * 1000, incrementMs: 0 },
    rapid10_0: { id: 'rapid10_0', label: '10 + 0 Rapid', baseMs: 10 * 60 * 1000, incrementMs: 0 },
    rapid15_10: { id: 'rapid15_10', label: '15 + 10 Rapid', baseMs: 15 * 60 * 1000, incrementMs: 10000 }
  };

  class ChessGame {
    constructor(options = {}) {
      this.listeners = new Set();
      this.newGame(options);
    }

    subscribe(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }

    emit(eventType, payload = null) {
      for (const fn of this.listeners) {
        fn(eventType, this, payload);
      }
    }

    newGame(options = {}) {
      const fen = options.fen || INITIAL_FEN;
      this.initialFen = fen;
      this.mode = options.mode || this.mode || 'local';
      this.aiColor = options.aiColor || this.aiColor || COLORS.BLACK;
      this.aiDifficulty = options.aiDifficulty || this.aiDifficulty || 'club';
      this.timeControlId = options.timeControlId || this.timeControlId || 'untimed';

      const tc = TIME_CONTROLS[this.timeControlId] || TIME_CONTROLS.untimed;
      this.clocks = {
        w: tc.baseMs,
        b: tc.baseMs
      };
      this.clockStarted = false;

      this.state = Rules.parseFEN(fen);
      this.history = [];
      this.redoStack = [];
      this.viewPly = 0;
      this.positionCounts = new Map();

      this.legalMoves = Rules.generateLegalMoves(this.state);
      const initKey = Rules.getPositionKey(this.state, this.legalMoves);
      this.positionCounts.set(initKey, 1);

      this.status = Rules.evaluateGameStatus(this.state, this.legalMoves, 1);
      this.emit('reset');
    }

    isUntimed() {
      const tc = TIME_CONTROLS[this.timeControlId] || TIME_CONTROLS.untimed;
      return tc.baseMs === 0;
    }

    isLiveView() {
      return this.viewPly === this.history.length;
    }

    setViewPly(ply) {
      const clamped = Math.max(0, Math.min(this.history.length, ply));
      if (clamped !== this.viewPly) {
        this.viewPly = clamped;
        this.emit('viewChange');
      }
    }

    getDisplayState() {
      if (this.viewPly === this.history.length) {
        return this.state;
      }
      if (this.viewPly === 0) {
        return Rules.parseFEN(this.initialFen);
      }
      return Rules.parseFEN(this.history[this.viewPly - 1].fenAfter);
    }

    getLastMoveForDisplay() {
      if (this.viewPly === 0) return null;
      return this.history[this.viewPly - 1].move;
    }

    isAiTurn() {
      return this.mode === 'ai' && !this.status.isOver && this.state.turn === this.aiColor;
    }

    getLegalMovesFrom(sq) {
      if (this.status.isOver || !this.isLiveView()) return [];
      return this.legalMoves.filter((m) => m.from === sq);
    }

    findMatchingMoves(from, to) {
      if (this.status.isOver || !this.isLiveView()) return [];
      return this.legalMoves.filter((m) => m.from === from && m.to === to);
    }

    makeMove(from, to, promotion = null) {
      if (this.status.isOver) return null;

      if (!this.isLiveView()) {
        this.viewPly = this.history.length;
      }

      const candidates = this.legalMoves.filter((m) => m.from === from && m.to === to);
      if (candidates.length === 0) return null;

      let chosen = candidates[0];
      if (candidates.length > 1) {
        if (!promotion) return null;
        chosen = candidates.find((m) => m.promotion === promotion) || null;
        if (!chosen) return null;
      }

      const fenBefore = Rules.toFEN(this.state);
      const san = Rules.formatSAN(this.state, chosen, this.legalMoves);
      const clockSnapshotBefore = { w: this.clocks.w, b: this.clocks.b };
      const mover = this.state.turn;

      const undo = Rules.makeMove(this.state, chosen);
      this.legalMoves = Rules.generateLegalMoves(this.state);

      const tc = TIME_CONTROLS[this.timeControlId] || TIME_CONTROLS.untimed;
      if (tc.baseMs > 0) {
        this.clockStarted = true;
        this.clocks[mover] += tc.incrementMs;
      }

      const positionKey = Rules.getPositionKey(this.state, this.legalMoves);
      const count = (this.positionCounts.get(positionKey) || 0) + 1;
      this.positionCounts.set(positionKey, count);

      const entry = {
        move: chosen,
        san,
        fenBefore,
        fenAfter: Rules.toFEN(this.state),
        positionKey,
        undo,
        clockSnapshotBefore
      };

      this.history.push(entry);
      this.redoStack = [];
      this.viewPly = this.history.length;
      this.status = Rules.evaluateGameStatus(this.state, this.legalMoves, count);

      this.emit('move', entry);
      return entry;
    }

    canUndo() {
      return this.history.length > 0;
    }

    canRedo() {
      return this.redoStack.length > 0;
    }

    undoPly() {
      if (this.history.length === 0) return false;
      const entry = this.history.pop();

      const currentCount = this.positionCounts.get(entry.positionKey) || 1;
      if (currentCount <= 1) {
        this.positionCounts.delete(entry.positionKey);
      } else {
        this.positionCounts.set(entry.positionKey, currentCount - 1);
      }

      Rules.unmakeMove(this.state, entry.move, entry.undo);
      this.clocks = { ...entry.clockSnapshotBefore };
      if (this.history.length === 0) {
        this.clockStarted = false;
      }

      this.redoStack.push(entry);
      this.viewPly = this.history.length;
      this.legalMoves = Rules.generateLegalMoves(this.state);

      const key = Rules.getPositionKey(this.state, this.legalMoves);
      const repCount = this.positionCounts.get(key) || 1;
      this.status = Rules.evaluateGameStatus(this.state, this.legalMoves, repCount);
      return true;
    }

    undo() {
      if (!this.canUndo()) return false;
      if (this.mode === 'ai') {
        const lastMovedByAi = this.state.turn !== this.aiColor;
        this.undoPly();
        if (lastMovedByAi && this.history.length > 0) {
          this.undoPly();
        }
      } else {
        this.undoPly();
      }
      this.emit('undo');
      return true;
    }

    redoPly() {
      if (this.redoStack.length === 0) return false;
      const entry = this.redoStack.pop();
      const mover = this.state.turn;

      Rules.makeMove(this.state, entry.move);
      const tc = TIME_CONTROLS[this.timeControlId] || TIME_CONTROLS.untimed;
      if (tc.baseMs > 0) {
        this.clockStarted = true;
        this.clocks[mover] += tc.incrementMs;
      }

      this.legalMoves = Rules.generateLegalMoves(this.state);
      const count = (this.positionCounts.get(entry.positionKey) || 0) + 1;
      this.positionCounts.set(entry.positionKey, count);

      this.history.push(entry);
      this.viewPly = this.history.length;
      this.status = Rules.evaluateGameStatus(this.state, this.legalMoves, count);
      return true;
    }

    redo() {
      if (!this.canRedo()) return false;
      if (this.mode === 'ai') {
        this.redoPly();
        if (this.canRedo() && this.state.turn === this.aiColor && !this.status.isOver) {
          this.redoPly();
        }
      } else {
        this.redoPly();
      }
      this.emit('redo');
      return true;
    }

    resign(color = this.state.turn) {
      if (this.status.isOver) return;
      const winner = oppositeColor(color);
      this.status = {
        isOver: true,
        outcome: winner === COLORS.WHITE ? '1-0' : '0-1',
        winner,
        reason: 'resignation'
      };
      this.emit('gameOver');
    }

    timeout(color) {
      if (this.status.isOver) return;
      const winner = oppositeColor(color);
      this.status = {
        isOver: true,
        outcome: winner === COLORS.WHITE ? '1-0' : '0-1',
        winner,
        reason: 'timeout'
      };
      this.emit('gameOver');
    }

    tickClock(elapsedMs) {
      if (this.isUntimed() || !this.clockStarted || this.status.isOver) return false;
      const active = this.state.turn;
      this.clocks[active] = Math.max(0, this.clocks[active] - elapsedMs);
      if (this.clocks[active] === 0) {
        this.timeout(active);
        return true;
      }
      return false;
    }

    getCapturedInfo() {
      const capturedByWhite = [];
      const capturedByBlack = [];
      let whitePoints = 0;
      let blackPoints = 0;

      for (let i = 0; i < this.viewPly; i++) {
        const cap = this.history[i].move.captured;
        if (!cap) continue;
        const type = cap[1];
        if (cap[0] === COLORS.BLACK) {
          capturedByWhite.push(cap);
          whitePoints += MATERIAL_POINTS[type];
        } else {
          capturedByBlack.push(cap);
          blackPoints += MATERIAL_POINTS[type];
        }
      }

      const sortPieces = (a, b) => PIECE_SORT_ORDER[a[1]] - PIECE_SORT_ORDER[b[1]];
      capturedByWhite.sort(sortPieces);
      capturedByBlack.sort(sortPieces);

      return {
        byWhite: capturedByWhite,
        byBlack: capturedByBlack,
        whiteAdvantage: Math.max(0, whitePoints - blackPoints),
        blackAdvantage: Math.max(0, blackPoints - whitePoints)
      };
    }

    toJSON() {
      return {
        version: 1,
        initialFen: this.initialFen,
        mode: this.mode,
        aiColor: this.aiColor,
        aiDifficulty: this.aiDifficulty,
        timeControlId: this.timeControlId,
        clocks: this.clocks,
        clockStarted: this.clockStarted,
        moves: this.history.map((h) => ({
          from: h.move.from,
          to: h.move.to,
          promotion: h.move.promotion
        })),
        status: this.status
      };
    }

    loadFromJSON(data) {
      if (!data || data.version !== 1 || !Array.isArray(data.moves)) return false;
      try {
        this.newGame({
          fen: data.initialFen || INITIAL_FEN,
          mode: data.mode,
          aiColor: data.aiColor,
          aiDifficulty: data.aiDifficulty,
          timeControlId: data.timeControlId
        });

        for (const m of data.moves) {
          const ok = this.makeMove(m.from, m.to, m.promotion || null);
          if (!ok) return false;
        }

        if (data.clocks) {
          this.clocks = {
            w: Number(data.clocks.w) || 0,
            b: Number(data.clocks.b) || 0
          };
          this.clockStarted = Boolean(data.clockStarted);
        }

        if (data.status && data.status.isOver && (data.status.reason === 'resignation' || data.status.reason === 'timeout')) {
          this.status = data.status;
        }
        this.emit('reset');
        return true;
      } catch (_err) {
        return false;
      }
    }
  }

  const exportsObj = {
    ChessGame,
    TIME_CONTROLS
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsObj;
  } else {
    root.Knightfall = root.Knightfall || {};
    root.Knightfall.Game = exportsObj;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);