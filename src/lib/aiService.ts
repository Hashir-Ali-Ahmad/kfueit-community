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
}

const SYSTEM_PROMPT = `
You are an AI assistant for a university community platform (KFUEIT Community). 
Your task is to analyze user posts and provide helpful suggestions for grammar, content improvements, and tone.

Analyze the provided text and return ONLY a JSON object with this structure:
{
  "grammar": ["Fix: 'corrected text'", ...],
  "improvements": ["Suggestion for context or clarity", ...],
  "tone": "Brief description of the tone (e.g., Friendly, Professional, Urgent)",
  "fullCorrectedText": "The entire original text with all grammar and spelling errors fixed."
}

Keep suggestions concise and helpful for university students. 
If the text is too short to analyze, provide empty arrays for grammar and improvements.
Do not include any other text in your response, only the JSON.
`;

export async function getAISuggestions(
  content: string,
): Promise<AISuggestions> {
  if (!content || content.length < 10) {
    return { grammar: [], improvements: [], tone: "Neutral" };
  }

  // Try Groq first (Primary)
  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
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
    return await getGeminiSuggestions(content);
  }

  return { grammar: [], improvements: [], tone: "Neutral" };
}

async function getGeminiSuggestions(content: string): Promise<AISuggestions> {
  if (!process.env.GEMINI_API_KEY) {
    console.error("Gemini API Key missing for fallback");
    return { grammar: [], improvements: [], tone: "Neutral" };
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const prompt = `${SYSTEM_PROMPT}\n\nUser Content: ${content}`;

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
