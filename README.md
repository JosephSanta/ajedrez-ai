# Ajedrez AI

![HTML](https://img.shields.io/badge/HTML-5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=for-the-badge&logo=javascript&logoColor=111)

A polished, browser-based chess game built with plain HTML, CSS, and JavaScript.

The project is intentionally lightweight: no frameworks, no build tools, no dependencies. It focuses on clean game logic, responsive layout, accessible board controls, and a smooth local two-player chess experience.

## Features

- Two-player local chess gameplay: white vs black
- Legal move validation for all standard chess pieces
- Turn indicator that updates after every valid move
- Check, checkmate, and stalemate detection
- Castling support on both king side and queen side
- En passant capture support
- Automatic pawn promotion to queen
- Captured pieces panel for both sides
- Move history with compact chess-style notation
- Undo button for quick move rollback
- Flip board button for playing from either side
- Responsive layout for desktop and mobile screens
- Accessible button-based board with square labels like `e4`, `a1`, and `h8`

## Demo

Open `index.html` directly in any modern browser.

No installation is required.

## Project Structure

```text
ajedrez-ai/
├── index.html
├── app.js
├── styles.css
├── .gitignore
└── README.md
```

## How It Works

The board state is stored in a 64-item array:

```js
const board = Array(64).fill(null);
```

Each position represents one square on the chessboard. When a player clicks a piece:

1. The game finds the selected piece.
2. It calculates pseudo-legal moves for that piece.
3. It filters out moves that would leave the current king in check.
4. It highlights valid destination squares.
5. When the player chooses a target square, the move is applied.
6. The turn switches to the other side.
7. The game checks for check, checkmate, or stalemate.

Piece rendering uses Unicode chess symbols:

```js
const PIECES = {
  wk: "♔",
  wq: "♕",
  wr: "♖",
  wb: "♗",
  wn: "♘",
  wp: "♙",
  bk: "♚",
  bq: "♛",
  br: "♜",
  bb: "♝",
  bn: "♞",
  bp: "♟",
};
```

Legal move generation is split by piece type, which keeps the logic readable and easier to improve:

```js
function pseudoMoves(board, index, state) {
  const p = board[index];
  if (!p) return [];
  if (p.type === "p") return pawnMoves(board, index, p, state);
  if (p.type === "n") return knightMoves(board, index, p);
  if (p.type === "b") return slideMoves(board, index, p, [-9, -7, 7, 9]);
  if (p.type === "r") return slideMoves(board, index, p, [-8, -1, 1, 8]);
  if (p.type === "q") return slideMoves(board, index, p, [-9, -8, -7, -1, 1, 7, 8, 9]);
  return kingMoves(board, index, p, state);
}
```

## Tech Stack

- **HTML**: semantic structure, side panel, controls, and interactive board buttons
- **CSS**: responsive layout, visual states, hover effects, board sizing, and polished styling
- **JavaScript**: game state, legal move generation, special rules, turn handling, check detection, move history, and undo behavior

## Run Locally

Clone the repository:

```bash
git clone https://github.com/JosephSanta/ajedrez-ai.git
```

Open the project folder:

```bash
cd ajedrez-ai
```

Then open `index.html` in your browser.

You can also run a tiny local server:

```bash
python3 -m http.server 4173
```

Then visit:

```text
http://127.0.0.1:4173
```

## Design Notes

- The board uses a fixed 8x8 CSS grid with stable square dimensions.
- Squares are real buttons, which keeps the game keyboard-friendly and accessible.
- Legal destinations are highlighted after selecting a piece.
- Capture targets use a ring indicator, while empty targets use a dot indicator.
- The current king is visually highlighted when in check.
- The interface uses a compact chess-board-first layout instead of a marketing page.
- The game is fully static, so it can be hosted easily with GitHub Pages.

## Possible Improvements

- Add a single-player AI opponent
- Add selectable promotion pieces instead of automatic queen promotion
- Add PGN export and import
- Add timers for blitz or rapid games
- Add captured material scoring
- Add sound effects and move animations
- Add drag-and-drop piece movement
- Deploy the game with GitHub Pages

## License

This project is open source and available for learning, practice, and improvement.
