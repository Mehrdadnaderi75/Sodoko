
import { Difficulty, Board, CellData } from '../types';

export const getSubgrid = (row: number, col: number): number => {
  return Math.floor(row / 3) * 3 + Math.floor(col / 3);
};

export const isValid = (board: Board, row: number, col: number, num: number): boolean => {
  // Check row
  for (let x = 0; x < 9; x++) {
    if (board[row][x].value === num) return false;
  }
  // Check col
  for (let x = 0; x < 9; x++) {
    if (board[x][col].value === num) return false;
  }
  // Check 3x3 box
  const startRow = row - (row % 3);
  const startCol = col - (col % 3);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (board[i + startRow][j + startCol].value === num) return false;
    }
  }
  return true;
};

const solve = (board: Board): boolean => {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col].value === null) {
        for (let num = 1; num <= 9; num++) {
          if (isValid(board, row, col, num)) {
            board[row][col].value = num;
            if (solve(board)) return true;
            board[row][col].value = null;
          }
        }
        return false;
      }
    }
  }
  return true;
};

export const generatePuzzle = (difficulty: Difficulty): { board: Board, solved: Board } => {
  // Initialize empty board
  const board: Board = Array.from({ length: 9 }, (_, r) =>
    Array.from({ length: 9 }, (_, c) => ({
      value: null,
      fixed: false,
      notes: [],
      row: r,
      col: c,
      subgrid: getSubgrid(r, c)
    }))
  );

  // Fill diagonal boxes (independent)
  for (let i = 0; i < 9; i += 3) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        let num;
        do {
          num = Math.floor(Math.random() * 9) + 1;
        } while (!isValid(board, i + r, i + c, num));
        board[i + r][i + c].value = num;
      }
    }
  }

  // Solve the rest
  solve(board);
  
  // Create a deep copy for the solution
  const solved: Board = board.map(row => row.map(cell => ({ ...cell })));

  // Remove elements based on difficulty
  const removals = {
    [Difficulty.EASY]: 30,
    [Difficulty.MEDIUM]: 40,
    [Difficulty.HARD]: 50,
    [Difficulty.EXPERT]: 58
  }[difficulty];

  let count = removals;
  while (count > 0) {
    const r = Math.floor(Math.random() * 9);
    const c = Math.floor(Math.random() * 9);
    if (board[r][c].value !== null) {
      board[r][c].value = null;
      board[r][c].fixed = false;
      count--;
    }
  }

  // Mark remaining as fixed
  board.forEach(row => row.forEach(cell => {
    if (cell.value !== null) cell.fixed = true;
  }));

  return { board, solved };
};

export const checkWin = (board: Board, solved: Board): boolean => {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c].value !== solved[r][c].value) return false;
    }
  }
  return true;
};
