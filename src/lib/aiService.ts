import Groq from "groq-sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export interface AISuggestions {
  grammar: string[];
  improvements: string[];
  tone: string;
  fullCorrectedText?: string;
  isSafe?: boolean;
  isRelevant?: boolean;
  validationMessage?: string;
  generatedContent?: string;
}

export type AIRequestMode = "IMPROVE" | "VALIDATE" | "GENERATE";

const SYSTEM_PROMPTS = {
  IMPROVE: `
    You are an AI assistant for a university community platform (KFUEIT Community). 
    Analyze the provided text and return ONLY a JSON object:
    {
      "grammar": ["Fix: 'corrected text'", ...],
      "improvements": ["Suggestion for context or clarity", ...],
      "tone": "Brief description of the tone",
      "fullCorrectedText": "Entire text fixed"
    }
  `,
  VALIDATE: `
    You are a content moderator for KFUEIT Community. 
    Check if the text is:
    1. Safe (no hate speech, toxicity, or bullying)
    2. Relevant (not just "hi", "how are you", or spam; must be meaningful for a university community).
    Analyze the text and return ONLY a JSON object:
    {
      "isSafe": boolean,
      "isRelevant": boolean,
      "validationMessage": "Short reason if unsafe or irrelevant, or 'Looks great!' if perfect"
    }
  `,
  GENERATE: `
    You are an expert post writer for KFUEIT Community. 
    Based on the user's prompt, write a high-quality, relevant post (MAX 1500 chars).
    Return ONLY a JSON object:
    {
      "generatedContent": "The full post text"
    }
  `,
};

export async function getAISuggestions(
  content: string,
  mode: AIRequestMode = "IMPROVE",
): Promise<AISuggestions> {
  if (!content || content.length < 5) {
    return { grammar: [], improvements: [], tone: "Neutral" };
  }

  const systemPrompt = SYSTEM_PROMPTS[mode];

  // Try Groq first (Primary)
  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: content },
      ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
    });

    const response = completion.choices[0]?.message?.content;
    if (response) {
      return JSON.parse(response);
    }
  } catch (error) {
    console.error("Groq API Error:", error);
    // Fallback to Gemini if Groq fails
    return await getGeminiSuggestions(content, mode);
  }

  return { grammar: [], improvements: [], tone: "Neutral" };
}

async function getGeminiSuggestions(
  content: string,
  mode: AIRequestMode = "IMPROVE",
): Promise<AISuggestions> {
  if (!process.env.GEMINI_API_KEY) {
    console.error("Gemini API Key missing for fallback");
    return { grammar: [], improvements: [], tone: "Neutral" };
  }

  const systemPrompt = SYSTEM_PROMPTS[mode];

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const prompt = `${systemPrompt}\n\nUser Content: ${content}`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    // Extract JSON from response (Gemini sometimes adds markdown blocks)
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch (error) {
    console.error("Gemini API Error:", error);
  }

  return { grammar: [], improvements: [], tone: "Neutral" };
}
