# ♟️ Knightfall Chess

### A Modern Browser-Based Chess Experience

A clean, modular, and feature-rich chess application built with **HTML5, CSS3, and Vanilla JavaScript (ES6+)**. Experience complete FIDE chess rules, intelligent AI opponents, interactive game analysis, and a polished chess interface — all running directly in your browser.

<p align="center">
  **Zero Backend · Zero Frameworks · Zero External Runtime Dependencies**
</p>

---

## 📸 Screenshots

> Replace these placeholders with screenshots from your application.

| Desktop – Dark Theme | Desktop – Light Theme |
|:---:|:---:|
| ![Dark Theme](docs/screenshot-dark.png) | ![Light Theme](docs/screenshot-light.png) |

| Mobile – Touch Interface |
|:---:|
| ![Mobile View](docs/screenshot-mobile.png) |

---

## ✨ Features

### ♟️ Complete Chess Rules

- Full legal piece movement and capture validation.
- Kingside and Queenside castling.
- En passant, including horizontal-pin edge cases.
- Pawn promotion with an interactive piece-selection modal.
- Automatic detection of:
  - Check and Checkmate
  - Stalemate
  - Threefold Repetition
  - Fifty-Move Rule
  - Insufficient Material
- Legal move highlighting and checked-king indication.
- Last-move visualization and strict turn enforcement.

### 🤖 Intelligent AI Opponents

Play against a built-in JavaScript chess engine with three difficulty levels:

| Difficulty | Description |
|---|---|
| Casual | Beginner-friendly opponent |
| Club | Intermediate challenge |
| Master | Advanced strategic challenge |

**AI Engine Techniques:**
- Negamax Search
- Alpha-Beta Pruning
- Quiescence Search
- MVV-LVA Move Ordering
- Tapered Piece-Square Tables

### 🎮 Game Modes

- **Pass & Play:** Two players can play locally on the same device.
- **Play Against AI:** Challenge the built-in chess engine.

### 📊 Match & Analysis Tools

- Live Standard Algebraic Notation (SAN) move history.
- Interactive move-by-move game review.
- Navigate through previous and subsequent positions.
- Captured-piece trays with material advantage indicators.
- Optional Fischer chess clocks.

**Available Time Controls:**

| Mode | Time Control |
|---|---|
| Untimed | No clock |
| Bullet | 3 + 2 |
| Blitz | 5 + 0 |
| Rapid | 10 + 0 |
| Rapid | 15 + 10 |

- Undo and Redo.
- Restart Game.
- Flip Board.
- Resign.
- Automatic match and preference persistence using `localStorage`.

### 🎨 User Experience & Accessibility

- Modern Dark and Light themes.
- Smooth drag-and-drop interactions.
- Click-to-move functionality.
- FLIP-based board slide animations.
- Full touch-device support.
- Procedural sound effects using Web Audio API.
- Sound mute/unmute controls.
- Keyboard navigation using arrow keys, Enter, Space, and Escape.
- Descriptive ARIA labels for chessboard squares.
- Responsive interface for desktop and mobile devices.

---

## 🛠️ Technology Stack

<p align="left">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5"/>
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3"/>
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript"/>
</p>

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling, responsive layout and animations |
| Vanilla JavaScript (ES6+) | Chess logic, AI engine and application functionality |
| Web Audio API | Procedural sound effects |
| localStorage | Match and preference persistence |
| SVG | Chess piece graphics |
| Node.js | Automated test execution |

**Architecture Principles:**
- Modular code organization.
- Separation of concerns.
- Reusable game logic.
- No frontend frameworks.
- No backend infrastructure.
- No external runtime dependencies.

---

## 🏗️ Project Architecture

Knightfall Chess follows a modular architecture that separates chess rules, game state, AI decision-making, audio processing, and user interface rendering.

```text
Knightfall-Chess/
│
├── index.html
│
├── src/
│   ├── core/
│   │   ├── constants.js
│   │   ├── rules.js
│   │   └── game.js
│   │
│   ├── ai/
│   │   └── engine.js
│   │
│   ├── audio/
│   │   └── sound.js
│   │
│   ├── ui/
│   │   ├── pieces.js
│   │   ├── boardView.js
│   │   └── appView.js
│   │
│   └── main.js
│
├── tests/
│   └── chess.test.js
│
├── docs/
│   ├── screenshot-dark.png
│   ├── screenshot-light.png
│   └── screenshot-mobile.png
│
├── LICENSE
└── README.md
```

### Core Modules

| Module | Responsibility |
|---|---|
| `constants.js` | Board coordinates, piece definitions and move flags |
| `rules.js` | FEN parsing, move generation, validation, SAN and game-ending conditions |
| `game.js` | Game state, history, undo/redo, clocks and persistence |
| `engine.js` | AI search algorithms and move evaluation |
| `sound.js` | Procedural chess sound generation |
| `pieces.js` | Inline Staunton SVG chess pieces |
| `boardView.js` | Board rendering, interactions and accessibility |
| `appView.js` | Modals, move list, player bars and clocks |
| `main.js` | Application initialization and module integration |

---

## 🚀 Getting Started

### Prerequisites

- A modern web browser (Chrome, Firefox, Edge or Safari).
- Git (optional).
- Node.js v18+ (only required for automated testing).

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/knightfall-chess.git
```

### 2. Navigate to the Project

```bash
cd knightfall-chess
```

### 3. Launch the Application

Simply open:

```text
index.html
```

You can double-click the file to launch Knightfall Chess directly in your browser.

**No installation, build process, package manager, or backend server required.**

### Alternative: Run Using a Local Server

Using Python:

```bash
python -m http.server 8080
```

Or using Node.js:

```bash
npx serve .
```

Open your browser and visit:

```text
http://localhost:8080
```

---

## 🧪 Testing

Knightfall Chess includes automated chess rules and performance testing.

### Run Tests

Make sure Node.js v18 or later is installed.

```bash
node tests/chess.test.js
```

The test suite validates chess rules and move-generation behavior, including edge cases.

---

## 🌐 Deployment

Knightfall Chess can be hosted for free using **GitHub Pages**.

1. Push your project to a public GitHub repository.
2. Open the repository's **Settings**.
3. Navigate to **Pages**.
4. Select the deployment branch (usually `main`).
5. Select the root folder (`/`).
6. Save the configuration.

Your application will be available through your GitHub Pages URL.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| Arrow Keys | Navigate chessboard |
| Enter / Space | Select or interact |
| Escape | Cancel current selection |
| T | Switch Dark / Light Theme |

---

## 🎯 Project Goals

Knightfall Chess was developed with the following objectives:

- Implement complete chess rules without relying on external chess libraries.
- Develop an intelligent chess engine using search algorithms.
- Apply modular JavaScript architecture and clean coding principles.
- Build an accessible and responsive browser-based application.
- Deliver a complete chess experience without backend infrastructure.

---

## 🔮 Future Enhancements

Potential improvements for future versions:

- Online multiplayer chess.
- PGN import and export.
- Opening book integration.
- Advanced position evaluation.
- Chess puzzles and training mode.
- Game statistics and player profiles.
- AI-powered game analysis.

---

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Harshal Lathiya**

Computer Applications Student | Full Stack Developer | Software Engineering Enthusiast

- GitHub: [@HarshalLathiya](https://github.com/HarshalLathiya)

---

<p align="center">
  <strong>♟️ Knightfall Chess</strong>
  <br/>
  Think Strategically. Play Intelligently. Master the Game.
  <br/><br/>
  ⭐ If you like this project, consider giving it a star!
</p>