const boardEl = document.querySelector("#board");
const stateText = document.querySelector("#stateText");
const turnBadge = document.querySelector("#turnBadge");
const capturedWhiteEl = document.querySelector("#capturedWhite");
const capturedBlackEl = document.querySelector("#capturedBlack");
const movesEl = document.querySelector("#moves");
const newBtn = document.querySelector("#newBtn");
const undoBtn = document.querySelector("#undoBtn");
const flipBtn = document.querySelector("#flipBtn");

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

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const BACK_RANK = ["r", "n", "b", "q", "k", "b", "n", "r"];
const VALUE_ORDER = { q: 1, r: 2, b: 3, n: 4, p: 5, k: 6 };

let game = freshGame();
let selected = null;
let legalTargets = [];
let flipped = false;

newBtn.addEventListener("click", () => {
  game = freshGame();
  selected = null;
  legalTargets = [];
  render();
});

undoBtn.addEventListener("click", () => {
  const prev = game.history.pop();
  if (!prev) return;
  game.board = prev.board;
  game.turn = prev.turn;
  game.enPassant = prev.enPassant;
  game.captured = prev.captured;
  game.moves = prev.moves;
  game.gameOver = false;
  selected = null;
  legalTargets = [];
  render();
});

flipBtn.addEventListener("click", () => {
  flipped = !flipped;
  render();
});

function freshGame() {
  return {
    board: initialBoard(),
    turn: "w",
    enPassant: null,
    captured: [],
    moves: [],
    history: [],
    gameOver: false,
  };
}

function initialBoard() {
  const board = Array(64).fill(null);
  for (let col = 0; col < 8; col += 1) {
    board[col] = piece("b", BACK_RANK[col]);
    board[8 + col] = piece("b", "p");
    board[48 + col] = piece("w", "p");
    board[56 + col] = piece("w", BACK_RANK[col]);
  }
  return board;
}

function piece(color, type) {
  return { color, type, moved: false };
}

function render() {
  boardEl.innerHTML = "";
  const visible = visibleSquares();
  const kingInCheck = findKing(game.board, game.turn);
  const isCheck = kingInCheck !== -1 && isInCheck(game.board, game.turn);

  visible.forEach((index) => {
    const sq = document.createElement("button");
    const row = Math.floor(index / 8);
    const col = index % 8;
    const target = legalTargets.find((move) => move.to === index);
    const occupant = game.board[index];
    sq.type = "button";
    sq.className = `square ${(row + col) % 2 === 0 ? "light" : "dark"}`;
    sq.setAttribute("aria-label", squareName(index));

    if (selected === index) sq.classList.add("selected");
    if (target && !occupant) sq.classList.add("target");
    if (target && occupant) sq.classList.add("capture");
    if (isCheck && index === kingInCheck) sq.classList.add("in-check");

    if ((flipped ? row === 7 : row === 0) || (flipped ? col === 7 : col === 0)) {
      const coord = document.createElement("span");
      coord.className = "coord";
      coord.textContent = coordLabel(index);
      sq.appendChild(coord);
    }

    if (occupant) {
      const glyph = document.createElement("span");
      glyph.textContent = PIECES[occupant.color + occupant.type];
      sq.appendChild(glyph);
    }

    sq.addEventListener("click", () => onSquareClick(index));
    boardEl.appendChild(sq);
  });

  const sideName = game.turn === "w" ? "Blancas" : "Negras";
  turnBadge.textContent = sideName;
  turnBadge.className = `turn-badge ${game.turn === "w" ? "white" : "black"}`;
  stateText.textContent = statusText();
  renderCaptured();
  renderMoves();
}

function visibleSquares() {
  const indices = [...Array(64).keys()];
  return flipped ? indices.reverse() : indices;
}

function coordLabel(index) {
  const row = Math.floor(index / 8);
  const col = index % 8;
  const rank = 8 - row;
  if ((flipped ? row === 7 : row === 0) && (flipped ? col === 7 : col === 0)) {
    return `${FILES[col]}${rank}`;
  }
  if (flipped ? row === 7 : row === 0) return FILES[col];
  return String(rank);
}

function onSquareClick(index) {
  if (game.gameOver) return;
  const clicked = game.board[index];
  const move = legalTargets.find((target) => target.to === index);

  if (selected !== null && move) {
    makeMove(move);
    return;
  }

  if (clicked && clicked.color === game.turn) {
    selected = index;
    legalTargets = legalMovesFor(game.board, index, game);
  } else {
    selected = null;
    legalTargets = [];
  }

  render();
}

function makeMove(move) {
  const before = snapshot();
  const moving = game.board[move.from];
  const captured = move.enPassant
    ? game.board[move.to + (moving.color === "w" ? 8 : -8)]
    : game.board[move.to];
  const nextBoard = applyMove(game.board, move);
  const notation = moveNotation(move, captured, nextBoard);

  game.history.push(before);
  game.board = nextBoard;
  game.enPassant = moving.type === "p" && Math.abs(move.to - move.from) === 16
    ? (move.from + move.to) / 2
    : null;
  if (captured) game.captured.push(captured);
  game.moves.push(notation);
  game.turn = other(game.turn);
  selected = null;
  legalTargets = [];

  if (allLegalMoves(game.board, game.turn, game).length === 0) {
    game.gameOver = true;
  }

  render();
}

function snapshot() {
  return {
    board: cloneBoard(game.board),
    turn: game.turn,
    enPassant: game.enPassant,
    captured: game.captured.map((p) => ({ ...p })),
    moves: [...game.moves],
  };
}

function cloneBoard(board) {
  return board.map((p) => (p ? { ...p } : null));
}

function applyMove(board, move) {
  const next = cloneBoard(board);
  const moving = { ...next[move.from], moved: true };
  next[move.from] = null;

  if (move.enPassant) {
    next[move.to + (moving.color === "w" ? 8 : -8)] = null;
  }

  if (move.castle) {
    const rookFrom = move.to > move.from ? move.from + 3 : move.from - 4;
    const rookTo = move.to > move.from ? move.from + 1 : move.from - 1;
    next[rookTo] = { ...next[rookFrom], moved: true };
    next[rookFrom] = null;
  }

  const promotionRow = moving.color === "w" ? 0 : 7;
  if (moving.type === "p" && Math.floor(move.to / 8) === promotionRow) {
    moving.type = "q";
  }

  next[move.to] = moving;
  return next;
}

function legalMovesFor(board, index, state) {
  const moving = board[index];
  if (!moving) return [];
  return pseudoMoves(board, index, state).filter((move) => {
    const next = applyMove(board, move);
    return !isInCheck(next, moving.color);
  });
}

function allLegalMoves(board, color, state) {
  const moves = [];
  for (let i = 0; i < board.length; i += 1) {
    if (board[i]?.color === color) {
      moves.push(...legalMovesFor(board, i, state));
    }
  }
  return moves;
}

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

function pawnMoves(board, index, p, state) {
  const moves = [];
  const dir = p.color === "w" ? -8 : 8;
  const row = Math.floor(index / 8);
  const col = index % 8;
  const startRow = p.color === "w" ? 6 : 1;
  const one = index + dir;
  const two = index + dir * 2;

  if (inBounds(one) && !board[one]) {
    moves.push({ from: index, to: one });
    if (row === startRow && !board[two]) {
      moves.push({ from: index, to: two });
    }
  }

  [-1, 1].forEach((dc) => {
    const targetCol = col + dc;
    const target = index + dir + dc;
    if (targetCol < 0 || targetCol > 7 || !inBounds(target)) return;
    if (board[target] && board[target].color !== p.color) {
      moves.push({ from: index, to: target });
    }
    if (state.enPassant === target) {
      moves.push({ from: index, to: target, enPassant: true });
    }
  });

  return moves;
}

function knightMoves(board, index, p) {
  const moves = [];
  const row = Math.floor(index / 8);
  const col = index % 8;
  const jumps = [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ];

  jumps.forEach(([dr, dc]) => {
    addStepMove(board, moves, index, row + dr, col + dc, p.color);
  });

  return moves;
}

function kingMoves(board, index, p, state) {
  const moves = [];
  const row = Math.floor(index / 8);
  const col = index % 8;

  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr !== 0 || dc !== 0) addStepMove(board, moves, index, row + dr, col + dc, p.color);
    }
  }

  if (!p.moved && !isInCheck(board, p.color)) {
    addCastle(board, moves, index, p.color, state, "king");
    addCastle(board, moves, index, p.color, state, "queen");
  }

  return moves;
}

function addCastle(board, moves, kingIndex, color, state, side) {
  const row = color === "w" ? 7 : 0;
  const rookIndex = side === "king" ? row * 8 + 7 : row * 8;
  const between = side === "king" ? [row * 8 + 5, row * 8 + 6] : [row * 8 + 1, row * 8 + 2, row * 8 + 3];
  const pass = side === "king" ? [row * 8 + 5, row * 8 + 6] : [row * 8 + 3, row * 8 + 2];
  const rook = board[rookIndex];

  if (!rook || rook.type !== "r" || rook.color !== color || rook.moved) return;
  if (between.some((square) => board[square])) return;
  if (pass.some((square) => isSquareAttacked(board, square, other(color)))) return;

  moves.push({ from: kingIndex, to: side === "king" ? row * 8 + 6 : row * 8 + 2, castle: true });
}

function slideMoves(board, index, p, dirs) {
  const moves = [];
  dirs.forEach((dir) => {
    let current = index;
    while (true) {
      const next = current + dir;
      if (!inBounds(next) || wrapped(current, next, dir)) break;
      if (!board[next]) {
        moves.push({ from: index, to: next });
      } else {
        if (board[next].color !== p.color) moves.push({ from: index, to: next });
        break;
      }
      current = next;
    }
  });
  return moves;
}

function addStepMove(board, moves, from, row, col, color) {
  if (row < 0 || row > 7 || col < 0 || col > 7) return;
  const to = row * 8 + col;
  if (!board[to] || board[to].color !== color) moves.push({ from, to });
}

function isInCheck(board, color) {
  const king = findKing(board, color);
  return king !== -1 && isSquareAttacked(board, king, other(color));
}

function findKing(board, color) {
  return board.findIndex((p) => p?.color === color && p.type === "k");
}

function isSquareAttacked(board, square, byColor) {
  const row = Math.floor(square / 8);
  const col = square % 8;
  const pawnDir = byColor === "w" ? 1 : -1;
  for (const dc of [-1, 1]) {
    const r = row + pawnDir;
    const c = col + dc;
    if (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r * 8 + c];
      if (p?.color === byColor && p.type === "p") return true;
    }
  }

  for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
    const r = row + dr;
    const c = col + dc;
    if (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r * 8 + c];
      if (p?.color === byColor && p.type === "n") return true;
    }
  }

  for (const [dirs, types] of [
    [[-9, -7, 7, 9], ["b", "q"]],
    [[-8, -1, 1, 8], ["r", "q"]],
  ]) {
    for (const dir of dirs) {
      let current = square;
      while (true) {
        const next = current + dir;
        if (!inBounds(next) || wrapped(current, next, dir)) break;
        const p = board[next];
        if (p) {
          if (p.color === byColor && types.includes(p.type)) return true;
          break;
        }
        current = next;
      }
    }
  }

  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const p = board[r * 8 + c];
        if (p?.color === byColor && p.type === "k") return true;
      }
    }
  }

  return false;
}

function moveNotation(move, captured, nextBoard) {
  const moving = game.board[move.from];
  const pieceName = moving.type === "p" ? "" : moving.type.toUpperCase();
  const capture = captured ? "x" : "-";
  const promoted = moving.type === "p" && nextBoard[move.to]?.type === "q" ? "=Q" : "";
  let text = move.castle ? (move.to > move.from ? "O-O" : "O-O-O") : `${pieceName}${squareName(move.from)}${capture}${squareName(move.to)}${promoted}`;
  const enemy = other(moving.color);
  const check = isInCheck(nextBoard, enemy);
  const mate = check && allLegalMoves(nextBoard, enemy, { ...game, board: nextBoard, turn: enemy }).length === 0;
  if (mate) text += "#";
  else if (check) text += "+";
  return text;
}

function renderCaptured() {
  const white = game.captured.filter((p) => p.color === "w").sort(pieceSort);
  const black = game.captured.filter((p) => p.color === "b").sort(pieceSort);
  capturedWhiteEl.textContent = white.map((p) => PIECES[p.color + p.type]).join(" ");
  capturedBlackEl.textContent = black.map((p) => PIECES[p.color + p.type]).join(" ");
}

function renderMoves() {
  movesEl.innerHTML = "";
  for (let i = 0; i < game.moves.length; i += 2) {
    const li = document.createElement("li");
    li.textContent = game.moves[i + 1] ? `${game.moves[i]}   ${game.moves[i + 1]}` : game.moves[i];
    movesEl.appendChild(li);
  }
  movesEl.scrollTop = movesEl.scrollHeight;
}

function statusText() {
  const legal = allLegalMoves(game.board, game.turn, game);
  const check = isInCheck(game.board, game.turn);
  const name = game.turn === "w" ? "blancas" : "negras";
  if (legal.length === 0 && check) return `Jaque mate: ganan ${game.turn === "w" ? "negras" : "blancas"}`;
  if (legal.length === 0) return "Tablas por ahogado";
  if (check) return `Jaque a ${name}`;
  return `Mueven ${name}`;
}

function squareName(index) {
  return `${FILES[index % 8]}${8 - Math.floor(index / 8)}`;
}

function pieceSort(a, b) {
  return VALUE_ORDER[a.type] - VALUE_ORDER[b.type];
}

function inBounds(index) {
  return index >= 0 && index < 64;
}

function wrapped(from, to, dir) {
  const fromCol = from % 8;
  const toCol = to % 8;
  if ([-9, -1, 7].includes(dir)) return toCol > fromCol;
  if ([-7, 1, 9].includes(dir)) return toCol < fromCol;
  return false;
}

function other(color) {
  return color === "w" ? "b" : "w";
}

render();
