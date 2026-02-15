
import { GoogleGenAI, Type } from "@google/genai";
import { Board, Difficulty } from "../types";

export const getAIHint = async (board: Board, difficulty: Difficulty): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Format board for prompt
  const boardStr = board.map(row => row.map(c => c.value || 0).join(',')).join('\n');
  
  const prompt = `
    You are a Sudoku Expert. I am playing a Sudoku puzzle on ${difficulty} difficulty.
    Here is the current board state (0 represents an empty cell):
    
    ${boardStr}
    
    Instructions:
    1. Identify ONE logical next move (e.g., Naked Single, Hidden Single, Pointing Pair).
    2. Tell me the row and column (1-indexed).
    3. Explain the logic briefly and clearly in a friendly tone.
    4. Do not just give the answer; explain why it must be that number.
    
    Keep the explanation under 100 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.7,
        topP: 0.8,
      },
    });

    return response.text || "I'm having trouble analyzing the board right now. Try scanning for Hidden Singles!";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "The AI assistant is resting. Keep going, you've got this!";
  }
};
