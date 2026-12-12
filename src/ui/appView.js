/**
 * Knightfall Chess - Application Shell & UI View Controller
 */
(function (root) {
  'use strict';

  const C = root.Knightfall.Constants;
  const Rules = root.Knightfall.Rules;
  const Pieces = root.Knightfall.Pieces;
  const { TIME_CONTROLS } = root.Knightfall.Game;

  const { COLORS, MOVE_FLAGS, oppositeColor } = C;

  const REASON_LABELS = {
    checkmate: 'by Checkmate',
    stalemate: 'by Stalemate',
    threefold: 'by Threefold Repetition',
    'fifty-move': 'by Fifty-Move Rule',
    insufficient: 'by Insufficient Material',
    resignation: 'by Resignation',
    timeout: 'on Time'
  };

  function formatClock(ms) {
    const safe = Math.max(0, ms);
    if (safe < 20000 && safe > 0) {
      const secs = (safe / 1000).toFixed(1);
      return `0:${secs.padStart(4, '0')}`;
    }
    const totalSec = Math.ceil(safe / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  class AppView {
    constructor(options) {
      this.game = options.game;
      this.boardView = options.boardView;
      this.sound = options.sound;
      this.onRequestNewGame = options.onRequestNewGame;
      this.onPreferencesChange = options.onPreferencesChange || (() => {});

      this.els = {
        app: document.getElementById('app'),
        statusBanner: document.getElementById('status-banner'),
        reviewBadge: document.getElementById('review-badge'),
        playerTop: document.getElementById('player-top'),
        playerBottom: document.getElementById('player-bottom'),
        moveList: document.getElementById('move-list'),
        modeSummary: document.getElementById('mode-summary'),
        btnNewGame: document.getElementById('btn-new-game'),
        btnRestart: document.getElementById('btn-restart'),
        btnUndo: document.getElementById('btn-undo'),
        btnRedo: document.getElementById('btn-redo'),
        btnFlip: document.getElementById('btn-flip'),
        btnResign: document.getElementById('btn-resign'),
        btnMute: document.getElementById('btn-mute'),
        btnTheme: document.getElementById('btn-theme'),
        navStart: document.getElementById('nav-start'),
        navPrev: document.getElementById('nav-prev'),
        navNext: document.getElementById('nav-next'),
        navLive: document.getElementById('nav-live'),
        promoModal: document.getElementById('promotion-modal'),
        promoChoices: document.getElementById('promotion-choices'),
        promoCancel: document.getElementById('promotion-cancel'),
        gameOverModal: document.getElementById('gameover-modal'),
        gameOverIcon: document.getElementById('gameover-icon'),
        gameOverTitle: document.getElementById('gameover-title'),
        gameOverReason: document.getElementById('gameover-reason'),
        gameOverScore: document.getElementById('gameover-score'),
        gameOverPlayAgain: document.getElementById('gameover-play-again'),
        gameOverReview: document.getElementById('gameover-review'),
        newGameModal: document.getElementById('newgame-modal'),
        newGameForm: document.getElementById('newgame-form'),
        newGameCancel: document.getElementById('newgame-cancel'),
        aiOptionsGroup: document.getElementById('ai-options-group')
      };

      this.pendingPromotion = null;
      this.aiThinking = false;
      this.gameOverDismissed = false;

      this.bindUIEvents();
    }

    bindUIEvents() {
      this.els.btnUndo.addEventListener('click', () => {
        if (this.aiThinking) return;
        this.game.undo();
      });

      this.els.btnRedo.addEventListener('click', () => {
        if (this.aiThinking) return;
        this.game.redo();
      });

      this.els.btnFlip.addEventListener('click', () => {
        this.boardView.setFlipped(!this.boardView.flipped);
        this.renderPlayers();
      });

      this.els.btnRestart.addEventListener('click', () => {
        this.gameOverDismissed = false;
        this.onRequestNewGame({
          mode: this.game.mode,
          aiColor: this.game.aiColor,
          aiDifficulty: this.game.aiDifficulty,
          timeControlId: this.game.timeControlId
        });
      });

      this.els.btnResign.addEventListener('click', () => {
        if (this.game.status.isOver || this.aiThinking) return;
        const resigningColor = this.game.mode === 'ai'
          ? oppositeColor(this.game.aiColor)
          : this.game.state.turn;
        this.game.resign(resigningColor);
      });

      this.els.btnMute.addEventListener('click', () => {
        this.sound.setMuted(!this.sound.isMuted());
        this.renderToggles();
        this.onPreferencesChange();
      });

      this.els.btnTheme.addEventListener('click', () => {
        const nextTheme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
        document.documentElement.dataset.theme = nextTheme;
        this.renderToggles();
        this.onPreferencesChange();
      });

      this.els.navStart.addEventListener('click', () => this.game.setViewPly(0));
      this.els.navPrev.addEventListener('click', () => this.game.setViewPly(this.game.viewPly - 1));
      this.els.navNext.addEventListener('click', () => this.game.setViewPly(this.game.viewPly + 1));
      this.els.navLive.addEventListener('click', () => this.game.setViewPly(this.game.history.length));

      this.els.reviewBadge.addEventListener('click', (e) => {
        if (e.target.closest('[data-action="jump-live"]')) {
          this.game.setViewPly(this.game.history.length);
        }
      });

      this.els.promoCancel.addEventListener('click', () => this.cancelPromotion());
      this.els.promoModal.addEventListener('click', (e) => {
        if (e.target === this.els.promoModal) this.cancelPromotion();
      });

      this.els.gameOverPlayAgain.addEventListener('click', () => {
        this.closeModal(this.els.gameOverModal);
        this.gameOverDismissed = false;
        this.onRequestNewGame({
          mode: this.game.mode,
          aiColor: this.game.aiColor,
          aiDifficulty: this.game.aiDifficulty,
          timeControlId: this.game.timeControlId
        });
      });

      this.els.gameOverReview.addEventListener('click', () => {
        this.gameOverDismissed = true;
        this.closeModal(this.els.gameOverModal);
      });

      this.els.btnNewGame.addEventListener('click', () => this.openNewGameModal());
      this.els.newGameCancel.addEventListener('click', () => this.closeModal(this.els.newGameModal));
      this.els.newGameModal.addEventListener('click', (e) => {
        if (e.target === this.els.newGameModal) this.closeModal(this.els.newGameModal);
      });

      this.els.newGameForm.addEventListener('change', () => {
        const mode = this.els.newGameForm.elements.mode.value;
        this.els.aiOptionsGroup.hidden = mode !== 'ai';
      });

      this.els.newGameForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const form = this.els.newGameForm.elements;
        const mode = form.mode.value;
        const playerSide = form.playerSide.value;
        const aiDifficulty = form.difficulty.value;
        const timeControlId = form.timeControl.value;
        const aiColor = playerSide === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE;

        this.closeModal(this.els.newGameModal);
        this.gameOverDismissed = false;
        this.boardView.setFlipped(mode === 'ai' && playerSide === COLORS.BLACK);
        this.onRequestNewGame({ mode, aiColor, aiDifficulty, timeControlId });
      });

      window.addEventListener('keydown', (e) => this.handleGlobalShortcut(e));
    }

    handleGlobalShortcut(e) {
      if (this.pendingPromotion) {
        const keyMap = { q: 'Q', '1': 'Q', r: 'R', '2': 'R', b: 'B', '3': 'B', n: 'N', '4': 'N' };
        const chosen = keyMap[e.key.toLowerCase()];
        if (chosen) {
          e.preventDefault();
          this.resolvePromotion(chosen);
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          this.cancelPromotion();
          return;
        }
      }

      if (!this.els.newGameModal.hidden || !this.els.gameOverModal.hidden) {
        if (e.key === 'Escape') {
          this.closeModal(this.els.newGameModal);
          this.closeModal(this.els.gameOverModal);
        }
        return;
      }

      if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

      const key = e.key.toLowerCase();
      if (key === 'f' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        this.els.btnFlip.click();
      } else if (key === 'z' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        this.els.btnUndo.click();
      } else if (key === 'y' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        this.els.btnRedo.click();
      } else if (key === 'm' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        this.els.btnMute.click();
      } else if (key === 't' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        this.els.btnTheme.click();
      }
    }

    openModal(modalEl) {
      modalEl.hidden = false;
      requestAnimationFrame(() => modalEl.classList.add('is-open'));
    }

    closeModal(modalEl) {
      modalEl.classList.remove('is-open');
      modalEl.hidden = true;
    }

    openNewGameModal() {
      const form = this.els.newGameForm.elements;
      form.mode.value = this.game.mode;
      form.playerSide.value = oppositeColor(this.game.aiColor);
      form.difficulty.value = this.game.aiDifficulty;
      form.timeControl.value = this.game.timeControlId;
      this.els.aiOptionsGroup.hidden = this.game.mode !== 'ai';
      this.openModal(this.els.newGameModal);
    }

    promptPromotion(color, onSelect) {
      this.pendingPromotion = onSelect;
      const choices = [
        { type: 'Q', label: 'Queen', shortcut: 'Q' },
        { type: 'R', label: 'Rook', shortcut: 'R' },
        { type: 'B', label: 'Bishop', shortcut: 'B' },
        { type: 'N', label: 'Knight', shortcut: 'N' }
      ];

      this.els.promoChoices.innerHTML = choices
        .map((c) => `
          <button type="button" class="promo-btn" data-piece="${c.type}" aria-label="Promote to ${c.label}">
            <span class="promo-btn__svg">${Pieces.renderPieceSVG(color + c.type)}</span>
            <span class="promo-btn__label">${c.label}</span>
            <kbd class="promo-btn__key">${c.shortcut}</kbd>
          </button>
        `)
        .join('');

      this.els.promoChoices.querySelectorAll('.promo-btn').forEach((btn) => {
        btn.addEventListener('click', () => this.resolvePromotion(btn.dataset.piece));
      });

      this.openModal(this.els.promoModal);
      const firstBtn = this.els.promoChoices.querySelector('.promo-btn');
      if (firstBtn) firstBtn.focus();
    }

    resolvePromotion(pieceType) {
      const cb = this.pendingPromotion;
      this.pendingPromotion = null;
      this.closeModal(this.els.promoModal);
      if (cb) cb(pieceType);
    }

    cancelPromotion() {
      const cb = this.pendingPromotion;
      this.pendingPromotion = null;
      this.closeModal(this.els.promoModal);
      if (cb) cb(null);
    }

    setAiThinking(thinking) {
      this.aiThinking = thinking;
      this.renderPlayers();
      this.renderControls();
    }

    renderAll(animateMove = null) {
      this.boardView.render(animateMove);
      this.renderStatus();
      this.renderPlayers();
      this.renderMoveHistory();
      this.renderControls();
      this.renderToggles();
      this.syncGameOverModal();
    }

    renderStatus() {
      const { status, state, history, viewPly, mode, aiColor } = this.game;
      const tc = TIME_CONTROLS[this.game.timeControlId] || TIME_CONTROLS.untimed;

      if (mode === 'ai') {
        const capDiff = this.game.aiDifficulty[0].toUpperCase() + this.game.aiDifficulty.slice(1);
        const sideLabel = aiColor === COLORS.BLACK ? 'Playing White' : 'Playing Black';
        this.els.modeSummary.textContent = `vs AI (${capDiff}) · ${sideLabel} · ${tc.label}`;
      } else {
        this.els.modeSummary.textContent = `Pass & Play · ${tc.label}`;
      }

      if (!this.game.isLiveView()) {
        this.els.reviewBadge.hidden = false;
        this.els.reviewBadge.innerHTML = `
          <span>Viewing ply ${viewPly} / ${history.length}</span>
          <button type="button" class="link-btn" data-action="jump-live">Back to live</button>
        `;
      } else {
        this.els.reviewBadge.hidden = true;
      }

      this.els.statusBanner.classList.remove('is-check', 'is-gameover');
      if (status.isOver) {
        this.els.statusBanner.classList.add('is-gameover');
        const reasonText = REASON_LABELS[status.reason] || '';
        if (status.winner) {
          const winnerName = status.winner === COLORS.WHITE ? 'White' : 'Black';
          this.els.statusBanner.textContent = `${winnerName} wins ${reasonText} (${status.outcome})`;
        } else {
          this.els.statusBanner.textContent = `Draw ${reasonText} (${status.outcome})`;
        }
        return;
      }

      const turnName = state.turn === COLORS.WHITE ? 'White' : 'Black';
      const inCheck = Rules.isInCheck(state, state.turn);
      if (inCheck) {
        this.els.statusBanner.classList.add('is-check');
        this.els.statusBanner.textContent = `${turnName} to move — Check!`;
      } else if (this.aiThinking) {
        this.els.statusBanner.textContent = `${turnName} (AI) is thinking…`;
      } else {
        this.els.statusBanner.textContent = `${turnName} to move`;
      }
    }

    renderPlayers() {
      const topColor = this.boardView.flipped ? COLORS.WHITE : COLORS.BLACK;
      const bottomColor = this.boardView.flipped ? COLORS.BLACK : COLORS.WHITE;
      const captured = this.game.getCapturedInfo();

      this.renderPlayerBar(this.els.playerTop, topColor, captured);
      this.renderPlayerBar(this.els.playerBottom, bottomColor, captured);
    }

    renderPlayerBar(el, color, captured) {
      const isWhite = color === COLORS.WHITE;
      const activeTurn = !this.game.status.isOver && this.game.state.turn === color && this.game.isLiveView();
      const isAiPlayer = this.game.mode === 'ai' && this.game.aiColor === color;

      let name = isWhite ? 'White' : 'Black';
      if (this.game.mode === 'ai') {
        const diff = this.game.aiDifficulty[0].toUpperCase() + this.game.aiDifficulty.slice(1);
        name = isAiPlayer ? `Knightfall AI (${diff})` : `You (${name})`;
      }

      const piecesCaptured = isWhite ? captured.byWhite : captured.byBlack;
      const advantage = isWhite ? captured.whiteAdvantage : captured.blackAdvantage;
      const untimed = this.game.isUntimed();
      const ms = this.game.clocks[color];
      const lowTime = !untimed && ms > 0 && ms < 30000;

      el.classList.toggle('is-active-turn', activeTurn);
      el.innerHTML = `
        <div class="player-meta">
          <span class="player-badge player-badge--${color}" aria-hidden="true"></span>
          <div class="player-title-wrap">
            <span class="player-name">${name}</span>
            ${isAiPlayer && this.aiThinking ? '<span class="thinking-pill">Thinking…</span>' : ''}
          </div>
        </div>
        <div class="captured-tray" aria-label="${isWhite ? 'White' : 'Black'} captures">
          ${piecesCaptured.map((p) => `<span class="captured-piece">${Pieces.renderPieceSVG(p)}</span>`).join('')}
          ${advantage > 0 ? `<span class="material-adv">+${advantage}</span>` : ''}
        </div>
        <div class="player-clock ${untimed ? 'is-untimed' : ''} ${lowTime ? 'is-low' : ''} ${activeTurn && this.game.clockStarted ? 'is-running' : ''}">
          ${untimed ? '∞' : formatClock(ms)}
        </div>
      `;
    }

    renderClocksOnly() {
      const topColor = this.boardView.flipped ? COLORS.WHITE : COLORS.BLACK;
      const bottomColor = this.boardView.flipped ? COLORS.BLACK : COLORS.WHITE;
      this.updateClockEl(this.els.playerTop, topColor);
      this.updateClockEl(this.els.playerBottom, bottomColor);
    }

    updateClockEl(container, color) {
      const clockEl = container.querySelector('.player-clock');
      if (!clockEl || this.game.isUntimed()) return;
      const ms = this.game.clocks[color];
      clockEl.textContent = formatClock(ms);
      clockEl.classList.toggle('is-low', ms > 0 && ms < 30000);
    }

    renderMoveHistory() {
      const { history, viewPly } = this.game;
      if (history.length === 0) {
        this.els.moveList.innerHTML = '<div class="move-list-empty">Make a move to start the notation log.</div>';
        return;
      }

      const rows = [];
      for (let i = 0; i < history.length; i += 2) {
        const moveNum = Math.floor(i / 2) + 1;
        const whiteEntry = history[i];
        const blackEntry = history[i + 1];

        const wActive = viewPly === i + 1 ? 'is-active' : '';
        const bActive = blackEntry && viewPly === i + 2 ? 'is-active' : '';

        rows.push(`
          <div class="move-row">
            <span class="move-num">${moveNum}.</span>
            <button type="button" class="move-btn ${wActive}" data-ply="${i + 1}">${whiteEntry.san}</button>
            ${blackEntry
              ? `<button type="button" class="move-btn ${bActive}" data-ply="${i + 2}">${blackEntry.san}</button>`
              : '<span class="move-placeholder"></span>'}
          </div>
        `);
      }

      this.els.moveList.innerHTML = rows.join('');
      this.els.moveList.querySelectorAll('.move-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.game.setViewPly(Number(btn.dataset.ply));
        });
      });

      const activeBtn = this.els.moveList.querySelector('.move-btn.is-active');
      if (activeBtn) {
        activeBtn.scrollIntoView({ block: 'nearest' });
      }
    }

    renderControls() {
      const hasHistory = this.game.history.length > 0;
      const busy = this.aiThinking;

      this.els.btnUndo.disabled = busy || !this.game.canUndo();
      this.els.btnRedo.disabled = busy || !this.game.canRedo();
      this.els.btnResign.disabled = busy || this.game.status.isOver;

      this.els.navStart.disabled = !hasHistory || this.game.viewPly === 0;
      this.els.navPrev.disabled = !hasHistory || this.game.viewPly === 0;
      this.els.navNext.disabled = !hasHistory || this.game.isLiveView();
      this.els.navLive.disabled = !hasHistory || this.game.isLiveView();
    }

    renderToggles() {
      const muted = this.sound.isMuted();
      this.els.btnMute.setAttribute('aria-pressed', String(muted));
      this.els.btnMute.dataset.state = muted ? 'muted' : 'unmuted';
      this.els.btnMute.querySelector('.btn-label').textContent = muted ? 'Sound Off' : 'Sound On';

      const isLight = document.documentElement.dataset.theme === 'light';
      this.els.btnTheme.setAttribute('aria-pressed', String(isLight));
      this.els.btnTheme.querySelector('.btn-label').textContent = isLight ? 'Light' : 'Dark';
    }

    syncGameOverModal() {
      const { status } = this.game;
      if (!status.isOver) {
        this.gameOverDismissed = false;
        this.closeModal(this.els.gameOverModal);
        return;
      }

      if (this.gameOverDismissed) return;

      if (status.winner) {
        this.els.gameOverIcon.textContent = '♔';
        this.els.gameOverTitle.textContent = `${status.winner === COLORS.WHITE ? 'White' : 'Black'} Wins`;
      } else {
        this.els.gameOverIcon.textContent = '½';
        this.els.gameOverTitle.textContent = 'Draw';
      }

      this.els.gameOverReason.textContent = REASON_LABELS[status.reason] || '';
      this.els.gameOverScore.textContent = status.outcome;
      this.openModal(this.els.gameOverModal);
    }

    playMoveAudio(entry) {
      const { move, san } = entry;
      if (this.game.status.isOver) {
        this.sound.playGameOver(this.game.status.winner === null);
        return;
      }
      if (san.endsWith('+') || san.endsWith('#')) {
        this.sound.playCheck();
      } else if (move.flags & MOVE_FLAGS.PROMOTION) {
        this.sound.playPromote();
      } else if (move.flags & (MOVE_FLAGS.CASTLE_KING | MOVE_FLAGS.CASTLE_QUEEN)) {
        this.sound.playCastle();
      } else if (move.flags & MOVE_FLAGS.CAPTURE) {
        this.sound.playCapture();
      } else {
        this.sound.playMove();
      }
    }
  }

  root.Knightfall = root.Knightfall || {};
  root.Knightfall.AppView = AppView;
})(typeof globalThis !== 'undefined' ? globalThis : window);