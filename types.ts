
export enum Difficulty {
  EASY = 'Easy',
  MEDIUM = 'Medium',
  HARD = 'Hard',
  EXPERT = 'Expert'
}

export interface CellData {
  value: number | null;
  fixed: boolean;
  notes: number[];
  row: number;
  col: number;
  subgrid: number;
}

export type Board = CellData[][];

export interface GameState {
  board: Board;
  history: Board[];
  selectedCell: { row: number, col: number } | null;
  difficulty: Difficulty;
  isNoteMode: boolean;
  isGameOver: boolean;
  errors: number;
  time: number;
}
