import { GoogleGenAI, Type } from "@google/genai";

let lastApiKey: string | null = null;
let ai: GoogleGenAI | null = null;

export function getGemini(customApiKey?: string) {
  const apiKey = customApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Gemini API Key is required. Please set it in Settings.");
  }
  
  if (!ai || lastApiKey !== apiKey) {
    ai = new GoogleGenAI({ apiKey });
    lastApiKey = apiKey;
  }
  return ai;
}

export async function generateMCQs(text: string, count: number = 5, customApiKey?: string, cycleIndex: number = 0) {
  const gemini = getGemini(customApiKey);
  const response = await gemini.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Generate ${count} multiple choice questions (MCQs) based on the following text. 
    
    NEURAL_SEED: ${cycleIndex}
    PROMPT_INVARIANT: Do not repeat common or obvious questions. Dig into different nuances, technical details, and contextual relations within the text than you might have in previous interactions. Explore edge cases and varied phrasing.
    
    TEXT:
    ${text.substring(0, 80000)}`,
    config: {
      responseMimeType: "application/json",
      systemInstruction: "You are an expert exam creator. Make sure questions are challenging but accurate to the text. Vary your focal points to ensure educational breadth.",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "Exactly 4 options"
            },
            correctAnswer: { type: Type.STRING },
            difficulty: { type: Type.STRING, description: "Easy, Medium, or Hard" },
            subject: { type: Type.STRING, description: "General topic of the question" }
          },
          required: ["question", "options", "correctAnswer", "difficulty", "subject"]
        }
      }
    }
  });

  try {
    const jsonStr = response.text || "[]";
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error("Failed to parse MCQs", e);
    return [];
  }
}

export async function createMockTestPattern(textContexts: string[], customApiKey?: string) {
   const gemini = getGemini(customApiKey);
   const combinedText = textContexts.join("\n\n").substring(0, 80000);
   const response = await gemini.models.generateContent({
     model: "gemini-3.1-pro-preview",
     contents: `Analyze these provided texts and generate 10 Mock Test questions reflecting a balanced difficulty distribution.\n\nTEXTS:\n${combinedText}`,
     config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswer: { type: Type.STRING },
            difficulty: { type: Type.STRING },
            subject: { type: Type.STRING }
          },
          required: ["question", "options", "correctAnswer", "difficulty", "subject"]
        }
      }
     }
   });
   try {
    const jsonStr = response.text || "[]";
    return JSON.parse(jsonStr);
  } catch (e) {
     return [];
  }
}
