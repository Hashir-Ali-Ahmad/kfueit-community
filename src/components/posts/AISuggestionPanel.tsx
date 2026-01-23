"use client";

import { useState, useCallback, useEffect } from "react";
import { Sparkles, CheckCircle2, Lightbulb, MessageSquare, Loader2, ChevronDown, ChevronUp, AlertCircle, ShieldAlert, ShieldCheck, Wand2, Wand } from "lucide-react";

interface AISuggestions {
  grammar: string[];
  improvements: string[];
  tone: string;
  fullCorrectedText?: string;
  isSafe?: boolean;
  isRelevant?: boolean;
  validationMessage?: string;
  generatedContent?: string;
  polishedVersions?: {
    professional: string;
    helpful: string;
    concise: string;
  };
}

interface Props {
  content: string;
  category?: string;
  onApplyFix?: (fixedContent: string) => void;
  onValidationChange?: (isValid: boolean) => void;
}

export default function AISuggestionPanel({ content, category, onApplyFix, onValidationChange }: Props) {
  const [suggestions, setSuggestions] = useState<AISuggestions | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);
  const [generatorPrompt, setGeneratorPrompt] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [lastValidatedContent, setLastValidatedContent] = useState("");
  const [lastValidatedCategory, setLastValidatedCategory] = useState("");

  // Reset validation results if content or category changes
  useEffect(() => {
    if (content !== lastValidatedContent || category !== lastValidatedCategory) {
      setSuggestions(prev => {
        if (!prev) return null;
        return {
          ...prev,
          isSafe: undefined,
          isRelevant: undefined,
          validationMessage: undefined
        };
      });
      onValidationChange?.(false);
    }
  }, [content, category, lastValidatedContent, lastValidatedCategory, onValidationChange]);

  const fetchAI = useCallback(async (text: string, mode: "IMPROVE" | "VALIDATE" | "GENERATE" | "POLISH_TONE") => {
    if ((mode === "IMPROVE" || mode === "VALIDATE" || mode === "POLISH_TONE") && (!text || text.trim().length < 5)) return;
    if (mode === "GENERATE" && !generatorPrompt.trim()) return;

    setLoading(mode === "IMPROVE" || mode === "GENERATE" || mode === "POLISH_TONE");
    setIsValidating(mode === "VALIDATE");
    setError(null);

    try {
      const response = await fetch("/api/ai/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          content: mode === "GENERATE" ? generatorPrompt : text, 
          mode,
          category 
        }),
      });

      if (!response.ok) {
        throw new Error(response.status === 429 ? "Rate limit reached." : "API error");
      }

      const data = await response.json();
      
      if (mode === "VALIDATE") {
        setSuggestions(prev => ({ ...prev, ...data }));
        setLastValidatedContent(text);
        setLastValidatedCategory(category || "");
        onValidationChange?.(data.isSafe && data.isRelevant);
      } else if (mode === "GENERATE") {
        if (data.generatedContent) {
          onApplyFix?.(data.generatedContent);
          setGeneratorPrompt("");
          setSuggestions(null); // Clear to show generation worked
        }
      } else {
        setSuggestions(data);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
      setIsValidating(false);
    }
  }, [generatorPrompt, onApplyFix, onValidationChange]);

  if (!content.trim() && !suggestions) {
    return (
        <div className="mt-4 p-4 bg-secondary/30 border border-dashed border-border rounded-2xl">
            <div className="flex items-center gap-2 mb-3">
                <Wand size={16} className="text-primary" />
                <span className="text-sm font-bold text-foreground">AI Post Generator</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
                <input 
                    type="text" 
                    placeholder="E.g. Write a post about a lost key..." 
                    value={generatorPrompt}
                    onChange={(e) => setGeneratorPrompt(e.target.value)}
                    className="flex-1 bg-card border border-border p-3 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium text-foreground placeholder:text-muted-foreground"
                />
                <button 
                    onClick={() => fetchAI("", "GENERATE")}
                    disabled={loading || !generatorPrompt.trim()}
                    className="bg-primary text-primary-foreground px-6 py-2 rounded-xl text-sm font-bold hover:opacity-90 disabled:opacity-50 cursor-pointer shadow-lg shadow-primary/10 transition-all active:scale-95 whitespace-nowrap"
                >
                    {loading ? <Loader2 size={18} className="animate-spin" /> : "Generate"}
                </button>
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground font-medium italic">
              AI will draft a full post based on your prompt (max 1500 chars).
            </p>
        </div>
    );
  }

  // If we have content but no suggestions yet, we still want to show the header
  // so the user can click "Validate" or "Improve".
  if (content.trim().length === 0 && !suggestions) return null;

  return (
    <div className="mt-4 bg-card border border-border rounded-2xl overflow-hidden shadow-sm transition-all duration-300">
      <div 
        className="p-4 border-b border-border flex items-center justify-between cursor-pointer hover:bg-secondary/30"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-2">
          <Sparkles size={16} className={loading || isValidating ? "animate-pulse text-primary" : "text-primary"} />
          <h4 className="text-sm font-bold text-foreground">AI Writing Assistant</h4>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-3 flex-wrap justify-end">
            <button
               onClick={(e) => { e.stopPropagation(); fetchAI(content, "VALIDATE"); }}
               disabled={isValidating || content.trim().length < 5}
               className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[9px] sm:text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                suggestions?.isSafe && suggestions?.isRelevant 
                ? "bg-green-500/10 text-green-500 border border-green-500/20" 
                : "bg-primary text-primary-foreground hover:opacity-90"
               }`}
            >
              {isValidating ? <Loader2 size={10} className="animate-spin" /> : <ShieldCheck size={10} />}
              {suggestions?.isSafe && suggestions?.isRelevant ? "Validated" : "Validate to Publish"}
            </button>
            <button
               onClick={(e) => { e.stopPropagation(); fetchAI(content, "POLISH_TONE"); }}
               disabled={loading || content.trim().length < 5}
               className="bg-accent/40 text-foreground text-[9px] sm:text-[10px] font-bold px-2 sm:px-3 py-1.5 rounded-lg hover:bg-accent/20 transition-all cursor-pointer whitespace-nowrap border border-accent/20"
            >
              Polish Tone
            </button>
            <button
               onClick={(e) => { e.stopPropagation(); fetchAI(content, "IMPROVE"); }}
               disabled={loading || content.trim().length < 5}
               className="bg-secondary text-foreground text-[9px] sm:text-[10px] font-bold px-2 sm:px-3 py-1.5 rounded-lg hover:bg-secondary/80 transition-all cursor-pointer whitespace-nowrap"
            >
              Improve
            </button>
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 space-y-4">
          {error && <div className="text-destructive text-xs p-3 bg-destructive/10 rounded-xl flex items-center gap-2"><AlertCircle size={14}/>{error}</div>}

          {/* Validation Status */}
          {suggestions && (suggestions.isSafe !== undefined || suggestions.isRelevant !== undefined) && (
            <div className={`p-3 rounded-xl border ${suggestions.isSafe && suggestions.isRelevant ? "bg-green-500/5 border-green-500/20" : "bg-orange-500/5 border-orange-500/20"}`}>
                <div className="flex flex-wrap gap-4 mb-2">
                    <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-tighter">
                        {suggestions.isSafe ? <ShieldCheck size={14} className="text-green-500"/> : <ShieldAlert size={14} className="text-red-500"/>}
                        Safe Content: {suggestions.isSafe ? "YES" : "NO"}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-tighter">
                        {suggestions.isRelevant ? <CheckCircle2 size={14} className="text-green-500"/> : <AlertCircle size={14} className="text-orange-500"/>}
                        Relevant: {suggestions.isRelevant ? "YES" : "NO"}
                    </div>
                </div>
                <p className="text-xs text-muted-foreground font-medium">{suggestions.validationMessage}</p>
            </div>
          )}

          {suggestions?.polishedVersions && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Wand2 size={12} className="text-accent" />
                <span className="text-[10px] font-bold text-accent uppercase tracking-widest">Tone Polisher</span>
              </div>
              
              <div className="grid grid-cols-1 gap-3">
                {[
                  { id: 'professional', label: 'Professional', color: 'blue', desc: 'Formal & Academic' },
                  { id: 'helpful', label: 'Helpful', color: 'green', desc: 'Friendly & Social' },
                  { id: 'concise', label: 'Concise', color: 'red', desc: 'Brief & Punchy' }
                ].map((tone) => (
                  <div key={tone.id} className="bg-secondary/50 border border-border rounded-xl p-3 hover:border-accent/30 transition-all group">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full bg-${tone.color}-500`}></span>
                        <span className="text-[10px] font-bold text-foreground">{tone.label}</span>
                        <span className="text-[8px] text-muted-foreground font-medium uppercase">{tone.desc}</span>
                      </div>
                      <button 
                        onClick={() => onApplyFix?.(suggestions.polishedVersions![tone.id as keyof typeof suggestions.polishedVersions])}
                        className="text-[9px] bg-accent text-white px-3 py-1 rounded-full font-bold opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        Apply Tone
                      </button>
                    </div>
                    <p className="text-xs text-foreground/80 leading-relaxed italic line-clamp-3">
                      "{suggestions.polishedVersions![tone.id as keyof typeof suggestions.polishedVersions]}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {suggestions?.grammar && suggestions.grammar.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-green-500 uppercase">Grammar Fixes</span>
                {suggestions.fullCorrectedText && (
                  <button onClick={() => onApplyFix?.(suggestions.fullCorrectedText!)} className="text-[10px] bg-green-500 text-white px-2 py-0.5 rounded-full cursor-pointer">Apply All</button>
                )}
              </div>
              {suggestions.grammar.map((g, i) => <div key={i} className="text-xs bg-secondary p-2 rounded-lg border border-border">{g}</div>)}
            </div>
          )}

          {loading && (
            <div className="text-center py-4"><Loader2 size={20} className="animate-spin mx-auto text-primary/50"/><p className="text-[10px] mt-2 text-muted-foreground font-medium">AI is thinking...</p></div>
          )}
        </div>
      )}
    </div>
  );
}
