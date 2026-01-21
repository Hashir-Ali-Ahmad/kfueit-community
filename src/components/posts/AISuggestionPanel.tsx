"use client";

import { useState, useEffect, useCallback } from "react";
import { Sparkles, CheckCircle2, Lightbulb, MessageSquare, Loader2, ChevronDown, ChevronUp, AlertCircle } from "lucide-react";

interface AISuggestions {
  grammar: string[];
  improvements: string[];
  tone: string;
  fullCorrectedText?: string;
}

interface Props {
  content: string;
  onApplyFix?: (fixedContent: string) => void;
}

export default function AISuggestionPanel({ content, onApplyFix }: Props) {
  const [suggestions, setSuggestions] = useState<AISuggestions | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);
  const [lastFetchedContent, setLastFetchedContent] = useState("");

  const fetchSuggestions = useCallback(async (text: string) => {
    if (!text || text.trim().split(/\s+/).length < 3 || text === lastFetchedContent) {
      return;
    }

    setLastFetchedContent(text);

    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error("Rate limit reached. Please wait a moment.");
        }
        throw new Error("Failed to get suggestions");
      }

      const data = await response.json();
      setSuggestions(data);
    } catch (err: any) {
      console.error("AI Suggestion Error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Removed automatic effect to save API limits as per user request

  if (!content.trim() || content.length < 10) return null;

  return (
    <div className="mt-4 bg-card border border-border rounded-2xl overflow-hidden transition-all duration-300 shadow-sm">
      <div 
        className="p-4 border-b border-border flex items-center justify-between cursor-pointer hover:bg-secondary/30 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
            <Sparkles size={16} className={loading ? "animate-pulse" : ""} />
          </div>
          <h4 className="text-sm font-bold text-foreground">AI Writing Assistant</h4>
          {loading ? (
            <div className="flex items-center gap-1 ml-2">
              <Loader2 size={12} className="animate-spin text-muted-foreground" />
              <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Analyzing...</span>
            </div>
          ) : content.length >= 10 && (
            <button
               onClick={(e) => {
                 e.stopPropagation();
                 fetchSuggestions(content);
               }}
               className="ml-2 flex items-center gap-1.5 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-1 rounded-lg hover:opacity-90 transition-all cursor-pointer shadow-sm"
            >
              <Sparkles size={10} />
              Improve with AI
            </button>
          )}
        </div>
        <div className="text-muted-foreground">
          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 space-y-4">
          {error ? (
            <div className="flex items-center gap-2 text-destructive text-xs font-medium bg-destructive/10 p-3 rounded-xl border border-destructive/20">
              <AlertCircle size={14} />
              {error}
            </div>
          ) : suggestions ? (
            <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
              {/* Grammar Section */}
              {suggestions.grammar.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-green-500 uppercase tracking-wider">
                    <CheckCircle2 size={14} />
                    Grammar & Spelling
                    {suggestions.fullCorrectedText && (
                      <button 
                        onClick={() => onApplyFix?.(suggestions.fullCorrectedText!)}
                        className="ml-auto text-[10px] bg-green-500 text-white px-2 py-0.5 rounded-full hover:bg-green-600 transition-colors cursor-pointer"
                      >
                        Apply All Fixes
                      </button>
                    )}
                  </div>
                  <div className="grid gap-2">
                    {suggestions.grammar.map((item, idx) => (
                      <div key={idx} className="text-sm bg-green-500/5 text-foreground/90 p-2.5 rounded-xl border border-green-500/10">
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Improvements Section */}
              {suggestions.improvements.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-500 uppercase tracking-wider">
                    <Lightbulb size={14} />
                    Content Suggestions
                  </div>
                  <div className="grid gap-2">
                    {suggestions.improvements.map((item, idx) => (
                      <div key={idx} className="text-sm bg-blue-500/5 text-foreground/90 p-2.5 rounded-xl border border-blue-500/10">
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tone Indicator */}
              <div className="flex items-center justify-between pt-2 border-t border-border mt-2">
                <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  <MessageSquare size={12} />
                  Detected Tone
                </div>
                <div className="text-xs font-bold bg-secondary px-2.5 py-1 rounded-full text-foreground border border-border">
                  {suggestions.tone}
                </div>
              </div>
            </div>
          ) : loading ? (
            <div className="flex flex-col items-center justify-center py-8 text-center space-y-3">
              <Loader2 size={24} className="animate-spin text-primary/50" />
              <p className="text-xs text-muted-foreground font-medium">Brewing some smart suggestions for you...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-4 text-center space-y-2">
              <Sparkles size={20} className="text-muted-foreground/30" />
              <p className="text-xs text-muted-foreground font-medium italic">
                {content.trim().split(/\s+/).length < 3 
                  ? "Type a bit more for AI suggestions..." 
                  : "Scanning your text for improvements..."}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
