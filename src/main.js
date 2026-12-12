/**
 * Knightfall Chess - Application Bootstrap
 */
(function (root) {
  'use strict';

  const { ChessGame } = root.Knightfall.Game;
  const AI = root.Knightfall.AI;
  const SoundEngine = root.Knightfall.SoundEngine;
  const BoardView = root.Knightfall.BoardView;
  const AppView = root.Knightfall.AppView;

  const STORAGE_GAME_KEY = 'knightfall_chess_match_v1';
  const STORAGE_PREFS_KEY = 'knightfall_chess_prefs_v1';

  function readStorage(key) {
    try {
      const raw = root.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_err) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      root.localStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      // Ignore storage quota or private-mode restrictions
    }
  }

  function init() {
    const sound = new SoundEngine();
    const prefs = readStorage(STORAGE_PREFS_KEY);
    if (prefs) {
      if (prefs.theme === 'light' || prefs.theme === 'dark') {
        document.documentElement.dataset.theme = prefs.theme;
      }
      sound.setMuted(Boolean(prefs.muted));
    }

    const game = new ChessGame({ mode: 'local', timeControlId: 'untimed' });
    const savedMatch = readStorage(STORAGE_GAME_KEY);
    if (savedMatch) {
      game.loadFromJSON(savedMatch);
    }

    let aiToken = 0;
    let lastMoveWasDrag = false;

    const boardEl = document.getElementById('chessboard');
    const boardView = new BoardView(boardEl, {
      getGame: () => game,
      onInvalidAction: () => sound.playInvalid(),
      onMoveAttempt: (from, to, wasDragged) => {
        const matching = game.findMatchingMoves(from, to);
        if (matching.length === 0) return;

        lastMoveWasDrag = wasDragged;

        if (matching.length > 1) {
          appView.promptPromotion(game.state.turn, (promo) => {
            if (!promo) {
              boardView.render();
              return;
            }
            game.makeMove(from, to, promo);
          });
          return;
        }

        game.makeMove(from, to, matching[0].promotion);
      }
    });

    const appView = new AppView({
      game,
      boardView,
      sound,
      onRequestNewGame: (options) => {
        aiToken++;
        appView.setAiThinking(false);
        boardView.clearSelection();
        game.newGame(options);
        saveMatch();
        maybeTriggerAiMove();
      },
      onPreferencesChange: () => {
        writeStorage(STORAGE_PREFS_KEY, {
          theme: document.documentElement.dataset.theme || 'dark',
          muted: sound.isMuted()
        });
      }
    });

    function saveMatch() {
      writeStorage(STORAGE_GAME_KEY, game.toJSON());
    }

    function maybeTriggerAiMove() {
      if (!game.isAiTurn()) return;

      const currentToken = ++aiToken;
      appView.setAiThinking(true);

      setTimeout(() => {
        if (currentToken !== aiToken || !game.isAiTurn()) {
          appView.setAiThinking(false);
          return;
        }

        const result = AI.chooseBestMove(
          game.state,
          game.aiDifficulty,
          game.positionCounts
        );

        appView.setAiThinking(false);
        if (currentToken !== aiToken || !result) return;

        lastMoveWasDrag = false;
        game.makeMove(result.move.from, result.move.to, result.move.promotion);
      }, 240);
    }

    game.subscribe((eventType, _game, payload) => {
      if (eventType === 'move' && payload) {
        const animateMove = lastMoveWasDrag ? null : payload.move;
        lastMoveWasDrag = false;
        appView.renderAll(animateMove);
        appView.playMoveAudio(payload);
        saveMatch();
        maybeTriggerAiMove();
      } else if (eventType === 'undo' || eventType === 'redo') {
        aiToken++;
        appView.setAiThinking(false);
        boardView.clearSelection();
        appView.renderAll();
        saveMatch();
      } else if (eventType === 'gameOver') {
        aiToken++;
        appView.setAiThinking(false);
        boardView.clearSelection();
        appView.renderAll();
        sound.playGameOver(game.status.winner === null);
        saveMatch();
      } else {
        appView.renderAll();
        saveMatch();
      }
    });

    let lastTickAt = performance.now();
    setInterval(() => {
      const now = performance.now();
      const delta = now - lastTickAt;
      lastTickAt = now;

      if (!game.isUntimed() && game.clockStarted && !game.status.isOver) {
        const flagged = game.tickClock(delta);
        if (!flagged) {
          appView.renderClocksOnly();
        }
      }
    }, 100);

    if (game.mode === 'ai' && game.aiColor === 'w') {
      boardView.setFlipped(true);
    }

    appView.renderAll();
    maybeTriggerAiMove();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);