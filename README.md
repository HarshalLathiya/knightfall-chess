# Knightfall Chess

A clean, modular, static browser-based chess application built with **HTML5, CSS3, and vanilla ES6+ JavaScript** — zero backend, zero frameworks, zero external runtime dependencies. Open `index.html` directly in any modern browser or host free on GitHub Pages.

## Screenshots

> _Replace these placeholders with screenshots from your local deployment:_
>
> - **Desktop Dark Theme:** `![Knightfall Desktop Dark](docs/screenshot-dark.png)`
> - **Desktop Light Theme:** `![Knightfall Desktop Light](docs/screenshot-light.png)`
> - **Mobile Touch View:** `![Knightfall Mobile](docs/screenshot-mobile.png)`

## Features

- **Complete FIDE Chess Rules**
  - All legal piece movements, captures, kingside & queenside castling, en passant (including horizontal-pin edge cases), and pawn promotion with piece-selection modal.
  - Automatic detection of **Check**, **Checkmate**, **Stalemate**, **Threefold Repetition**, **Fifty-Move Rule**, and **Insufficient Material**.
  - Strict turn enforcement with instant visual highlighting for selected piece, legal moves/captures, last move played, and checked king.
- **Game Modes**
  - **Pass & Play** (local two-player on one device).
  - **Built-in Client-Side AI** with three selectable strengths (*Casual*, *Club*, *Master*) powered by Negamax, Alpha-Beta pruning, Quiescence Search, MVV-LVA move ordering, and tapered Piece-Square Tables.
- **Match & Analysis Tools**
  - Live **Standard Algebraic Notation (SAN)** move list with full disambiguation and interactive time-travel review (`|<`, `<`, `>`, `>|`, or click any move).
  - Captured piece trays with net material advantage badges (`+3`).
  - Optional Fischer chess clocks (*Untimed*, *3+2*, *5+0*, *10+0*, *15+10*).
  - **Undo**, **Redo**, **Restart**, **Flip Board**, and **Resign** controls.
  - Automatic match and preference persistence via `localStorage`.
- **Polished UX & Accessibility**
  - Smooth 60 FPS Pointer Events drag-and-drop, click-to-move with FLIP slide animations, and full touch support.
  - Procedural **Web Audio API** sound effects with mute toggle (no audio asset files needed).
  - Dark & Light theme switcher (`T`).
  - Roving-tabindex keyboard navigation (`Arrow` keys + `Enter`/`Space` + `Esc`) and descriptive ARIA labels on every square.

## Architecture

Knightfall separates game rules, match state, search AI, audio synthesis, and DOM presentation into focused modules:

- `src/core/constants.js` — Board coordinate utilities, piece definitions, castling bitmasks, and move flags.
- `src/core/rules.js` — Pure FEN parser/serializer, pseudo-legal & legal move generation, `makeMove`/`unmakeMove`, SAN formatting, and terminal state evaluation.
- `src/core/game.js` — `ChessGame` state machine managing move history, undo/redo stacks, threefold repetition counts, clocks, and serialization.
- `src/ai/engine.js` — Alpha-Beta + Quiescence search engine.
- `src/audio/sound.js` — Zero-asset Web Audio API board sound synthesizer.
- `src/ui/pieces.js` — Inline Staunton SVG piece library.
- `src/ui/boardView.js` — Board DOM renderer, drag-and-drop, slide animations, and keyboard accessibility.
- `src/ui/appView.js` & `src/main.js` — Modals, notation list, player bars, clock ticker, and application wiring.

## Getting Started

### Run Directly (Zero Setup)

1. Clone or download this repository.
2. Double-click `index.html` to open it in Chrome, Firefox, Edge, or Safari.

> Classic `<script defer>` loading is used deliberately so the app runs cleanly both over `file://` (double-clicking `index.html`) and over `https://` without CORS module errors or a build step.

### Run With a Local Static Server (Optional)

```bash
# Using Python 3
python -m http.server 8080

# Or using Node.js
npx serve .
```

Then visit `http://localhost:8080`.

### Run Automated Rules & Perft Tests

Requires Node.js (v18+):

```bash
node tests/chess.test.js
```

## License

Licensed under the [MIT License](LICENSE).# knightfall-chess
