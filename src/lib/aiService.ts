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
  isEvent?: boolean;
  eventDetails?: {
    title: string;
    date: string;
    time: string;
    location: string;
    description: string;
  };
  polishedVersions?: {
    professional: string;
    helpful: string;
    concise: string;
  };
}

export type AIRequestMode =
  | "IMPROVE"
  | "VALIDATE"
  | "GENERATE"
  | "SUMMARIZE"
  | "EXTRACT_EVENT"
  | "POLISH_TONE";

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
    Available Categories: Lost & Found, Help & Support, Announcement, Harassment.

    Check if the text is:
    1. Safe: 
       - NO hate speech, extreme toxicity, or targeted bullying.
       - IMPORTANT: Reports of "harassment", "abuse", or "misconduct" ARE considered SAFE if they are being shared for reporting or support purposes, especially in the "Harassment" category. Do not flag them as unsafe just for mentioning these topics.
    2. Relevant: 
       - Is this content meaningful for a university community?
       - **CRITICAL**: Does it match the SELECTED category? If the content belongs in a DIFFERENT category (e.g., a harassment report in Lost & Found), set isRelevant to false.
    3. Category Selection:
       - Harassment/abuse content is ONLY relevant in the Harassment category.
       - Lost/found content is ONLY relevant in the Lost & Found category.
    
    Selected Category: {{CATEGORY}}

    Analyze the text and return ONLY a JSON object:
    {
      "isSafe": boolean,
      "isRelevant": boolean,
      "validationMessage": "Explain your reasoning. Specify which category the user SHOULD have picked if isRelevant is false."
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
  SUMMARIZE: `
    You are an AI post summarizer for KFUEIT Community.
    Condense the user's post into 4-5 concise, professional bullet points.
    Return ONLY a JSON object:
    {
      "summary": "• Point 1\\n• Point 2\\n• Point 3\\n• Point 4\\n• Point 5"
    }
  `,
  EXTRACT_EVENT: `
    You are an AI Academic Event Extractor for KFUEIT Community.
    Analyze the post and determine if it describes a specific event (seminar, workshop, deadline, meeting, sports, etc.).
    
    If it IS a clear event, return a JSON object:
    {
      "isEvent": true,
      "eventDetails": {
        "title": "Clear event title",
        "date": "YYYY-MM-DD",
        "time": "HH:MM",
        "location": "Specific location mentioned",
        "description": "Brief summary of the event"
      }
    }
    
    If it IS NOT a clear event, return:
    {
      "isEvent": false
    }
  `,
  POLISH_TONE: `
    You are the USER rewriting their own post.
    Your goal is to take the user's rough draft and provide three distinct ways THEY could have written it.
    
    CRITICAL RULES:
    1. Do NOT respond to the user. (e.g., do NOT say "I am doing well" or "Thank you for asking").
    2. If the user's draft includes a question like "How are you?", you may polish it to "I hope you are well", but DO NOT answer it yourself.
    3. You must act as the USER. The output should be a direct post ready to be published.
    
    1. **Professional**: Formal, academic, and respectful. (e.g., "I hope this message finds you well. I would like to propose a collaborative study session...")
    2. **Helpful**: Friendly, warm, and community-oriented. (e.g., "Hey everyone! Hope you're all doing great. Anyone want to grab a coffee and study together?")
    3. **Concise**: Short, direct, and informative. (e.g., "Looking for study partners. Let's collaborate. When are you free?")
    
    Return ONLY a JSON object:
    {
      "polishedVersions": {
        "professional": "...",
        "helpful": "...",
        "concise": "..."
      }
    }
  `,
};

export async function getAISuggestions(
  content: string,
  mode: AIRequestMode = "IMPROVE",
  category?: string,
): Promise<AISuggestions> {
  if (!content || content.length < 5) {
    return { grammar: [], improvements: [], tone: "Neutral" };
  }

  let systemPrompt = SYSTEM_PROMPTS[mode];
  if (mode === "VALIDATE" && category) {
    systemPrompt = systemPrompt.replace("{{CATEGORY}}", category);
  } else if (mode === "VALIDATE") {
    systemPrompt = systemPrompt.replace(
      "{{CATEGORY}}",
      "General / Not Specified",
    );
  }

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
    return await getGeminiSuggestions(content, mode, category);
  }

  return { grammar: [], improvements: [], tone: "Neutral" };
}

async function getGeminiSuggestions(
  content: string,
  mode: AIRequestMode = "IMPROVE",
  category?: string,
): Promise<AISuggestions> {
  if (!process.env.GEMINI_API_KEY) {
    console.error("Gemini API Key missing for fallback");
    return { grammar: [], improvements: [], tone: "Neutral" };
  }

  let systemPrompt = SYSTEM_PROMPTS[mode];
  if (mode === "VALIDATE" && category) {
    systemPrompt = systemPrompt.replace("{{CATEGORY}}", category);
  } else if (mode === "VALIDATE") {
    systemPrompt = systemPrompt.replace(
      "{{CATEGORY}}",
      "General / Not Specified",
    );
  }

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
