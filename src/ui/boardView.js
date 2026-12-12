/**
 * Knightfall Chess - Interactive Board View
 */
(function (root) {
  'use strict';

  const C = root.Knightfall.Constants;
  const Rules = root.Knightfall.Rules;
  const Pieces = root.Knightfall.Pieces;

  const { COLORS, PIECE_NAMES, FILES, RANKS, rankOf, fileOf, makeSq, sqToAlgebraic, isLightSquare } = C;

  class BoardView {
    constructor(boardEl, options = {}) {
      this.boardEl = boardEl;
      this.onMoveAttempt = options.onMoveAttempt || (() => {});
      this.onInvalidAction = options.onInvalidAction || (() => {});
      this.getGame = options.getGame;

      this.flipped = false;
      this.selectedSq = -1;
      this.focusedSq = 52; // e2 by default
      this.squares = new Array(64);
      this.dragState = null;
      this.suppressNextClick = false;
      this.lastAnimatedMoveKey = null;

      this.buildGrid();
      this.bindEvents();
    }

    buildGrid() {
      this.boardEl.innerHTML = '';
      this.boardEl.setAttribute('role', 'grid');
      this.boardEl.setAttribute('aria-label', 'Chessboard');

      this.slotEls = [];
      for (let slot = 0; slot < 64; slot++) {
        const cell = document.createElement('div');
        cell.className = 'square';
        cell.setAttribute('role', 'gridcell');
        cell.dataset.slot = String(slot);
        this.boardEl.appendChild(cell);
        this.slotEls.push(cell);
      }

      this.dragGhost = document.createElement('div');
      this.dragGhost.className = 'drag-piece-ghost';
      this.dragGhost.hidden = true;
      document.body.appendChild(this.dragGhost);
    }

    slotToSq(slot) {
      const visR = slot >> 3;
      const visF = slot & 7;
      const r = this.flipped ? 7 - visR : visR;
      const f = this.flipped ? 7 - visF : visF;
      return makeSq(r, f);
    }

    sqToSlot(sq) {
      const r = rankOf(sq);
      const f = fileOf(sq);
      const visR = this.flipped ? 7 - r : r;
      const visF = this.flipped ? 7 - f : f;
      return (visR << 3) | visF;
    }

    setFlipped(flipped) {
      this.flipped = Boolean(flipped);
      this.render();
    }

    clearSelection() {
      this.selectedSq = -1;
      this.render();
    }

    canInteract() {
      const game = this.getGame();
      if (!game) return false;
      if (game.status.isOver) return false;
      if (!game.isLiveView()) return false;
      if (game.isAiTurn()) return false;
      return true;
    }

    isMovablePiece(piece) {
      if (!piece || !this.canInteract()) return false;
      const game = this.getGame();
      return piece[0] === game.state.turn;
    }

    render(animateMove = null) {
      const game = this.getGame();
      const displayState = game.getDisplayState();
      const lastMove = game.getLastMoveForDisplay();
      const inCheckColor = Rules.isInCheck(displayState, displayState.turn) ? displayState.turn : null;
      const legalTargets = new Map();

      if (this.selectedSq !== -1 && this.canInteract()) {
        const moves = game.getLegalMovesFrom(this.selectedSq);
        for (const m of moves) {
          legalTargets.set(m.to, m);
        }
      }

      for (let slot = 0; slot < 64; slot++) {
        const cell = this.slotEls[slot];
        const sq = this.slotToSq(slot);
        this.squares[sq] = cell;

        const r = rankOf(sq);
        const f = fileOf(sq);
        const visR = slot >> 3;
        const visF = slot & 7;
        const light = isLightSquare(sq);
        const piece = displayState.board[sq];

        cell.dataset.sq = String(sq);
        cell.className = `square ${light ? 'square--light' : 'square--dark'}`;

        if (lastMove && (lastMove.from === sq || lastMove.to === sq)) {
          cell.classList.add('is-last-move');
        }
        if (this.selectedSq === sq) {
          cell.classList.add('is-selected');
        }
        if (inCheckColor && piece === inCheckColor + 'K') {
          cell.classList.add('is-in-check');
        }

        const targetMove = legalTargets.get(sq);
        if (targetMove) {
          cell.classList.add(piece ? 'is-legal-capture' : 'is-legal-move');
        }

        if (this.isMovablePiece(piece)) {
          cell.classList.add('is-interactive');
        }

        cell.tabIndex = sq === this.focusedSq ? 0 : -1;

        const sqName = sqToAlgebraic(sq);
        let aria = `${sqName}, `;
        if (piece) {
          const colorLabel = piece[0] === COLORS.WHITE ? 'White' : 'Black';
          aria += `${colorLabel} ${PIECE_NAMES[piece[1]]}`;
          if (inCheckColor && piece === inCheckColor + 'K') aria += ', in check';
        } else {
          aria += 'empty';
        }
        if (targetMove) {
          aria += piece ? ', legal capture' : ', legal move';
        }
        cell.setAttribute('aria-label', aria);

        let coordsHtml = '';
        if (visF === 0) {
          coordsHtml += `<span class="coord-label coord-rank" aria-hidden="true">${RANKS[r]}</span>`;
        }
        if (visR === 7) {
          coordsHtml += `<span class="coord-label coord-file" aria-hidden="true">${FILES[f]}</span>`;
        }

        const hintHtml = targetMove
          ? `<span class="move-hint" aria-hidden="true"></span>`
          : '';
        const pieceHtml = piece
          ? `<div class="piece-wrapper">${Pieces.renderPieceSVG(piece)}</div>`
          : '';

        cell.innerHTML = `${coordsHtml}${hintHtml}${pieceHtml}`;
      }

      if (animateMove) {
        const moveKey = `${animateMove.from}-${animateMove.to}-${game.history.length}`;
        if (moveKey !== this.lastAnimatedMoveKey) {
          this.lastAnimatedMoveKey = moveKey;
          this.animatePieceSlide(animateMove.from, animateMove.to);
        }
      }
    }

    animatePieceSlide(fromSq, toSq) {
      const fromCell = this.squares[fromSq];
      const toCell = this.squares[toSq];
      if (!fromCell || !toCell) return;

      const wrapper = toCell.querySelector('.piece-wrapper');
      if (!wrapper) return;

      const fromRect = fromCell.getBoundingClientRect();
      const toRect = toCell.getBoundingClientRect();
      const dx = fromRect.left - toRect.left;
      const dy = fromRect.top - toRect.top;

      wrapper.style.transition = 'none';
      wrapper.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;

      wrapper.getBoundingClientRect();
      wrapper.style.transition = 'transform 165ms cubic-bezier(0.22, 1, 0.36, 1)';
      wrapper.style.transform = 'translate3d(0, 0, 0)';
    }

    flashInvalidSquare(sq) {
      const cell = this.squares[sq];
      if (!cell) return;
      cell.classList.remove('is-invalid');
      void cell.offsetWidth;
      cell.classList.add('is-invalid');
      setTimeout(() => cell.classList.remove('is-invalid'), 320);
    }

    bindEvents() {
      this.boardEl.addEventListener('pointerdown', (e) => this.handlePointerDown(e));
      window.addEventListener('pointermove', (e) => this.handlePointerMove(e));
      window.addEventListener('pointerup', (e) => this.handlePointerUp(e));
      window.addEventListener('pointercancel', () => this.cancelDrag());

      this.boardEl.addEventListener('click', (e) => {
        if (this.suppressNextClick) {
          this.suppressNextClick = false;
          return;
        }
        const cell = e.target.closest('.square');
        if (!cell) return;
        const sq = Number(cell.dataset.sq);
        this.handleSquareActivate(sq);
      });

      this.boardEl.addEventListener('keydown', (e) => this.handleKeyDown(e));
    }

    handlePointerDown(e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (!this.canInteract()) return;

      const cell = e.target.closest('.square');
      if (!cell) return;
      const sq = Number(cell.dataset.sq);
      const game = this.getGame();
      const piece = game.state.board[sq];

      if (!this.isMovablePiece(piece)) return;

      const rect = cell.getBoundingClientRect();
      this.dragState = {
        pointerId: e.pointerId,
        fromSq: sq,
        piece,
        startX: e.clientX,
        startY: e.clientY,
        squareSize: rect.width,
        active: false,
        hoveredSq: -1
      };
    }

    handlePointerMove(e) {
      if (!this.dragState || e.pointerId !== this.dragState.pointerId) return;

      const dx = e.clientX - this.dragState.startX;
      const dy = e.clientY - this.dragState.startY;

      if (!this.dragState.active) {
        if (Math.hypot(dx, dy) < 5) return;
        this.dragState.active = true;
        this.selectedSq = this.dragState.fromSq;
        this.render();

        const sourceCell = this.squares[this.dragState.fromSq];
        if (sourceCell) sourceCell.classList.add('is-dragging-source');

        this.dragGhost.innerHTML = Pieces.renderPieceSVG(this.dragState.piece);
        this.dragGhost.style.width = `${this.dragState.squareSize}px`;
        this.dragGhost.style.height = `${this.dragState.squareSize}px`;
        this.dragGhost.hidden = false;
      }

      const half = this.dragState.squareSize / 2;
      this.dragGhost.style.transform = `translate3d(${e.clientX - half}px, ${e.clientY - half}px, 0) scale(1.08)`;

      const elUnder = document.elementFromPoint(e.clientX, e.clientY);
      const targetCell = elUnder ? elUnder.closest('.square') : null;
      const targetSq = targetCell ? Number(targetCell.dataset.sq) : -1;

      if (targetSq !== this.dragState.hoveredSq) {
        if (this.dragState.hoveredSq !== -1 && this.squares[this.dragState.hoveredSq]) {
          this.squares[this.dragState.hoveredSq].classList.remove('is-drop-target');
        }
        this.dragState.hoveredSq = targetSq;
        if (targetSq !== -1 && this.squares[targetSq]) {
          const legal = this.getGame().findMatchingMoves(this.dragState.fromSq, targetSq).length > 0;
          if (legal) {
            this.squares[targetSq].classList.add('is-drop-target');
          }
        }
      }
    }

    handlePointerUp(e) {
      if (!this.dragState || e.pointerId !== this.dragState.pointerId) return;
      const drag = this.dragState;
      this.dragState = null;

      if (!drag.active) {
        return;
      }

      this.suppressNextClick = true;
      this.cleanupDragVisuals();

      const elUnder = document.elementFromPoint(e.clientX, e.clientY);
      const targetCell = elUnder ? elUnder.closest('.square') : null;
      const toSq = targetCell ? Number(targetCell.dataset.sq) : -1;

      if (toSq === drag.fromSq) {
        this.selectedSq = drag.fromSq;
        this.render();
        return;
      }

      if (toSq !== -1) {
        const matching = this.getGame().findMatchingMoves(drag.fromSq, toSq);
        if (matching.length > 0) {
          this.selectedSq = -1;
          this.onMoveAttempt(drag.fromSq, toSq, true);
          return;
        }
        this.flashInvalidSquare(toSq);
        this.onInvalidAction();
      }

      this.selectedSq = -1;
      this.render();
    }

    cancelDrag() {
      if (!this.dragState) return;
      this.dragState = null;
      this.cleanupDragVisuals();
      this.render();
    }

    cleanupDragVisuals() {
      this.dragGhost.hidden = true;
      this.dragGhost.innerHTML = '';
      for (const cell of this.slotEls) {
        cell.classList.remove('is-dragging-source', 'is-drop-target');
      }
    }

    handleSquareActivate(sq) {
      if (!this.canInteract()) return;
      const game = this.getGame();
      const piece = game.state.board[sq];

      this.focusedSq = sq;

      if (this.selectedSq === -1) {
        if (this.isMovablePiece(piece)) {
          this.selectedSq = sq;
          this.render();
        }
        return;
      }

      if (this.selectedSq === sq) {
        this.selectedSq = -1;
        this.render();
        return;
      }

      const matching = game.findMatchingMoves(this.selectedSq, sq);
      if (matching.length > 0) {
        const from = this.selectedSq;
        this.selectedSq = -1;
        this.onMoveAttempt(from, sq, false);
        return;
      }

      if (this.isMovablePiece(piece)) {
        this.selectedSq = sq;
        this.render();
        return;
      }

      this.flashInvalidSquare(sq);
      this.onInvalidAction();
      this.selectedSq = -1;
      this.render();
    }

    handleKeyDown(e) {
      const slot = this.sqToSlot(this.focusedSq);
      let visR = slot >> 3;
      let visF = slot & 7;
      let movedFocus = false;

      switch (e.key) {
        case 'ArrowUp':
          visR = Math.max(0, visR - 1);
          movedFocus = true;
          break;
        case 'ArrowDown':
          visR = Math.min(7, visR + 1);
          movedFocus = true;
          break;
        case 'ArrowLeft':
          visF = Math.max(0, visF - 1);
          movedFocus = true;
          break;
        case 'ArrowRight':
          visF = Math.min(7, visF + 1);
          movedFocus = true;
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          this.handleSquareActivate(this.focusedSq);
          return;
        case 'Escape':
          if (this.selectedSq !== -1) {
            e.preventDefault();
            this.selectedSq = -1;
            this.render();
          }
          return;
        default:
          return;
      }

      if (movedFocus) {
        e.preventDefault();
        const nextSq = this.slotToSq((visR << 3) | visF);
        this.focusedSq = nextSq;
        this.render();
        const nextCell = this.squares[nextSq];
        if (nextCell) nextCell.focus();
      }
    }
  }

  root.Knightfall = root.Knightfall || {};
  root.Knightfall.BoardView = BoardView;
})(typeof globalThis !== 'undefined' ? globalThis : window);