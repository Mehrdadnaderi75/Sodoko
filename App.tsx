
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Difficulty, Board, CellData, GameState } from './types';
import { generatePuzzle, getSubgrid, checkWin } from './services/sudokuLogic';
import { getAIHint } from './services/geminiService';

// Helper for deep copying board
const copyBoard = (board: Board): Board => board.map(row => row.map(cell => ({ ...cell, notes: [...cell.notes] })));

const App: React.FC = () => {
  const [board, setBoard] = useState<Board>([]);
  const [solution, setSolution] = useState<Board>([]);
  const [history, setHistory] = useState<Board[]>([]);
  const [selected, setSelected] = useState<{ row: number; col: number } | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.EASY);
  const [isNoteMode, setIsNoteMode] = useState(false);
  const [errors, setErrors] = useState(0);
  const [time, setTime] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [aiHint, setAiHint] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  // Fixed: Replaced NodeJS.Timeout with any to avoid namespace errors in browser environment
  const timerRef = useRef<any>(null);

  // Initialize game
  const startNewGame = useCallback((level: Difficulty = difficulty) => {
    const { board: newBoard, solved } = generatePuzzle(level);
    setBoard(newBoard);
    setSolution(solved);
    setHistory([]);
    setErrors(0);
    setTime(0);
    setIsGameOver(false);
    setSelected(null);
    setAiHint(null);
  }, [difficulty]);

  useEffect(() => {
    startNewGame();
  }, []);

  // Timer logic
  useEffect(() => {
    if (!isGameOver) {
      timerRef.current = setInterval(() => {
        setTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isGameOver]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleCellClick = (row: number, col: number) => {
    if (isGameOver) return;
    setSelected({ row, col });
    setAiHint(null);
  };

  const handleInput = useCallback((num: number) => {
    if (!selected || isGameOver) return;
    const { row, col } = selected;
    if (board[row][col].fixed) return;

    const newBoard = copyBoard(board);
    const cell = newBoard[row][col];

    if (isNoteMode) {
      if (cell.value !== null) return;
      const noteIdx = cell.notes.indexOf(num);
      if (noteIdx > -1) {
        cell.notes.splice(noteIdx, 1);
      } else {
        cell.notes.push(num);
        cell.notes.sort((a, b) => a - b);
      }
    } else {
      if (cell.value === num) {
        cell.value = null;
      } else {
        cell.value = num;
        if (num !== solution[row][col].value) {
          setErrors(prev => prev + 1);
        }
      }
      cell.notes = [];
    }

    setHistory(prev => [...prev, copyBoard(board)]);
    setBoard(newBoard);

    if (checkWin(newBoard, solution)) {
      setIsGameOver(true);
    }
  }, [selected, board, isNoteMode, solution, isGameOver]);

  const handleUndo = () => {
    if (history.length === 0 || isGameOver) return;
    const prevBoard = history[history.length - 1];
    setBoard(prevBoard);
    setHistory(prev => prev.slice(0, -1));
  };

  const requestHint = async () => {
    if (isAiLoading || isGameOver) return;
    setIsAiLoading(true);
    setAiHint(null);
    const hint = await getAIHint(board, difficulty);
    setAiHint(hint);
    setIsAiLoading(false);
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isGameOver) return;
      if (e.key >= '1' && e.key <= '9') {
        handleInput(parseInt(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        if (selected) {
          const { row, col } = selected;
          if (!board[row][col].fixed) {
            const newBoard = copyBoard(board);
            newBoard[row][col].value = null;
            newBoard[row][col].notes = [];
            setBoard(newBoard);
          }
        }
      } else if (e.key === 'n') {
        setIsNoteMode(prev => !prev);
      } else if (e.key === 'ArrowUp' && selected && selected.row > 0) {
        setSelected({ ...selected, row: selected.row - 1 });
      } else if (e.key === 'ArrowDown' && selected && selected.row < 8) {
        setSelected({ ...selected, row: selected.row + 1 });
      } else if (e.key === 'ArrowLeft' && selected && selected.col > 0) {
        setSelected({ ...selected, col: selected.col - 1 });
      } else if (e.key === 'ArrowRight' && selected && selected.col < 8) {
        setSelected({ ...selected, col: selected.col + 1 });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selected, board, handleInput, isGameOver]);

  if (board.length === 0) return <div className="flex h-screen items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center p-4 md:p-8">
      {/* Header */}
      <header className="w-full max-w-xl flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Sudoku Master</h1>
          <p className="text-slate-500 font-medium">{difficulty}</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-mono font-bold text-blue-600">{formatTime(time)}</p>
          <p className="text-sm text-red-500 font-medium">Mistakes: {errors}/3</p>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="w-full max-w-xl grid grid-cols-1 gap-6">
        {/* Sudoku Grid */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border-4 border-slate-600 p-1">
          <div className="sudoku-grid gap-[1px] bg-slate-200 border border-slate-200">
            {board.map((rowArr, r) => 
              rowArr.map((cell, c) => {
                const isSelected = selected?.row === r && selected?.col === c;
                const isRelated = selected && (selected.row === r || selected.col === c || getSubgrid(r, c) === getSubgrid(selected.row, selected.col));
                const isSameValue = selected && cell.value !== null && cell.value === board[selected.row][selected.col].value;
                const isError = cell.value !== null && cell.value !== solution[r][c].value;
                
                return (
                  <div
                    key={`${r}-${c}`}
                    onClick={() => handleCellClick(r, c)}
                    className={`cell text-lg md:text-2xl h-full border border-slate-100
                      ${isSelected ? 'cell-active' : isSameValue ? 'cell-same-value' : isRelated ? 'cell-related' : 'bg-white'}
                      ${isError ? 'cell-error' : ''}
                      ${cell.fixed ? 'cell-fixed' : 'cell-user'}
                    `}
                  >
                    {cell.value || (
                      <div className="grid grid-cols-3 w-full h-full p-0.5 pointer-events-none">
                        {[1,2,3,4,5,6,7,8,9].map(n => (
                          <div key={n} className="text-[8px] md:text-[10px] flex items-center justify-center text-slate-400">
                            {cell.notes.includes(n) ? n : ''}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button
            onClick={() => setIsNoteMode(!isNoteMode)}
            className={`py-3 px-4 rounded-xl font-semibold transition-all shadow-sm flex flex-col items-center justify-center gap-1
              ${isNoteMode ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
          >
            <span className="text-xs uppercase tracking-wider">Notes</span>
            <span className="text-sm">{isNoteMode ? 'ON' : 'OFF'}</span>
          </button>
          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="bg-white py-3 px-4 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 shadow-sm"
          >
            Undo
          </button>
          <button
            onClick={requestHint}
            disabled={isAiLoading}
            className="bg-indigo-50 py-3 px-4 rounded-xl font-semibold text-indigo-600 hover:bg-indigo-100 shadow-sm flex items-center justify-center gap-2"
          >
            {isAiLoading ? 'Thinking...' : 'AI Hint'}
          </button>
          <button
            onClick={() => startNewGame()}
            className="bg-slate-800 py-3 px-4 rounded-xl font-semibold text-white hover:bg-slate-900 shadow-md"
          >
            New Game
          </button>
        </div>

        {/* Number Pad */}
        <div className="grid grid-cols-9 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
            <button
              key={num}
              onClick={() => handleInput(num)}
              className="aspect-square bg-white border border-slate-200 rounded-lg text-xl md:text-2xl font-bold text-blue-600 hover:bg-blue-50 active:scale-95 transition-all shadow-sm"
            >
              {num}
            </button>
          ))}
        </div>

        {/* AI Hint Section */}
        {aiHint && (
          <div className="bg-indigo-600 text-white p-4 rounded-2xl shadow-lg animate-fade-in relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-10">
                <svg width="60" height="60" viewBox="0 0 24 24" fill="currentColor">
                   <path d="M12 2L4.5 20.29L5.21 21L12 18L18.79 21L19.5 20.29L12 2Z"/>
                </svg>
             </div>
             <h3 className="font-bold text-indigo-200 mb-1 text-sm uppercase tracking-widest">Expert Insight</h3>
             <p className="text-sm leading-relaxed">{aiHint}</p>
          </div>
        )}

        {/* Difficulty Selection */}
        <div className="flex justify-center gap-2 mt-2">
          {Object.values(Difficulty).map(level => (
            <button
              key={level}
              onClick={() => {
                setDifficulty(level);
                startNewGame(level);
              }}
              className={`px-3 py-1 text-xs font-bold rounded-full transition-all 
                ${difficulty === level ? 'bg-slate-800 text-white' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'}`}
            >
              {level}
            </button>
          ))}
        </div>
      </main>

      {/* Game Over Overlay */}
      {isGameOver && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl animate-fade-in">
            <div className="mb-4 text-6xl">🏆</div>
            <h2 className="text-3xl font-bold text-slate-800 mb-2">Well Done!</h2>
            <p className="text-slate-500 mb-6">
              You solved the {difficulty} puzzle in {formatTime(time)} with {errors} mistakes.
            </p>
            <button
              onClick={() => startNewGame()}
              className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-blue-700 transition-colors shadow-lg"
            >
              Play Again
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-auto pt-12 pb-4 text-slate-400 text-sm">
        <p>© 2024 Sudoku Master Pro • Built with Gemini AI</p>
      </footer>
    </div>
  );
};

export default App;
