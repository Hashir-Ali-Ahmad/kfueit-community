"use client";

import { useState, useEffect } from "react";
import { X, Award, ShieldAlert, BookOpen, GraduationCap } from "lucide-react";
import { toast } from "sonner";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (badges: string[]) => Promise<void>;
  onBatchAction?: (action: "ADD" | "REMOVE", badges: string[]) => void;
  currentBadges: string[];
  userName: string;
  isOwner: boolean;
  isLoading: boolean;
  mode?: "single" | "batch";
}

const BADGES = [
  { id: "TEACHING_ASSISTANT", label: "Teaching Assistant", icon: BookOpen, color: "text-blue-600 bg-blue-50" },
  { id: "VISITING_FACULTY", label: "Visiting Faculty", icon: GraduationCap, color: "text-orange-600 bg-orange-50" },
  { id: "LECTURER", label: "Lecturer", icon: GraduationCap, color: "text-indigo-600 bg-indigo-50" },
  { id: "ASSISTANT_PROFESSOR", label: "Assistant Professor", icon: GraduationCap, color: "text-purple-600 bg-purple-50" },
  { id: "PROFESSOR", label: "Professor", icon: GraduationCap, color: "text-pink-600 bg-pink-50" },
  { id: "HOD", label: "Head of Department", icon: Award, color: "text-red-600 bg-red-50" },
  { id: "HARASSMENT_COMMITTEE", label: "Harassment Committee", icon: ShieldAlert, color: "text-slate-800 bg-slate-100", restricted: true },
];

export default function BadgeModal({ 
  isOpen, 
  onClose, 
  onSave, 
  onBatchAction,
  currentBadges, 
  userName, 
  isOwner, 
  isLoading,
  mode = "single"
}: Props) {
  const [selectedBadges, setSelectedBadges] = useState<string[]>(currentBadges);

  useEffect(() => {
    setSelectedBadges(currentBadges);
  }, [currentBadges]);

  if (!isOpen) return null;

  const toggleBadge = (badgeId: string) => {
    setSelectedBadges((prev) => {
      if (prev.includes(badgeId)) {
        return prev.filter((id) => id !== badgeId);
      } else {
        const newSelection = [...prev, badgeId];
        // Enforce max 2 badges
        if (newSelection.length > 2) {
           // If Harassment Committee badge is present, preserve it
           if (newSelection.includes("HARASSMENT_COMMITTEE")) {
              // Remove the first badge that isn't the Harassment Committee badge
              const indexToRemove = newSelection.findIndex(b => b !== "HARASSMENT_COMMITTEE");
              if (indexToRemove !== -1) {
                  return newSelection.filter((_, i) => i !== indexToRemove);
              }
           }
           // Default behavior: remove the first (oldest) selected badge
           return newSelection.slice(1);
        }
        return newSelection;
      }
    });
  };

  const handleSave = () => {
    if (onSave) onSave(selectedBadges);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
          <div className="min-w-0 flex-1 mr-2">
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 truncate">Manage Badges</h3>
            <p className="text-xs sm:text-sm text-slate-500 truncate">
              {mode === "batch" ? `Apply to ${userName}` : `Assign roles & badges to ${userName}`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full cursor-pointer hover:bg-red-100 text-slate-400 hover:text-red-600 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto">
          <div className="grid grid-cols-1 gap-3">
            {BADGES.map((badge) => {
              const Icon = badge.icon;
              const isSelected = selectedBadges.includes(badge.id);
              const isRestricted = badge.restricted && !isOwner;

              return (
                <button
                  key={badge.id}
                  onClick={() => {
                    if (isRestricted) {
                      toast.error("Only the Owner can assign this badge");
                      return;
                    }
                    toggleBadge(badge.id);
                  }}
                  disabled={isRestricted}
                  className={`w-full flex items-center gap-3 p-3 sm:p-4 rounded-xl sm:rounded-2xl border-2 transition-all duration-200 text-left relative ${
                    isSelected
                      ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900/10"
                      : "border-slate-100 hover:border-slate-200 hover:bg-slate-50"
                  } ${isRestricted ? "opacity-50 cursor-not-allowed" : "cursor-pointer group"}`}
                >
                  <div className={`p-2 sm:p-2.5 rounded-lg sm:rounded-xl shrink-0 transition-transform duration-200 ${badge.color} ${isSelected ? "scale-110" : "group-hover:scale-105"}`}>
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className={`block font-bold text-xs sm:text-sm truncate ${isSelected ? "text-slate-900" : "text-slate-700"}`}>
                      {badge.label}
                    </span>
                  </div>
                  {isSelected && (
                    <div className="shrink-0 w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-slate-900 shadow-sm animate-in fade-in zoom-in-50 duration-200" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-4 sm:px-6 sm:py-5 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl font-bold cursor-pointer text-slate-500 hover:bg-slate-100 hover:text-slate-700 border transition-colors order-last sm:order-none text-sm sm:text-base"
          >
            Cancel
          </button>
          
          {mode === "batch" ? (
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <button 
                  onClick={() => onBatchAction?.("REMOVE", selectedBadges)}
                  disabled={selectedBadges.length === 0}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer text-sm sm:text-base"
              >
                  Remove Selected
              </button>
              <button 
                  onClick={() => onBatchAction?.("ADD", selectedBadges)}
                  disabled={selectedBadges.length === 0}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl font-bold text-white bg-black shadow-lg shadow-indigo-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer text-sm sm:text-base"
              >
                  Add Selected
              </button>
            </div>
          ) : (
            <button
              onClick={handleSave}
              disabled={isLoading}
              className="w-full sm:w-auto px-6 py-2.5 cursor-pointer rounded-xl font-bold bg-slate-900 text-white hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base"
            >
              {isLoading && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              Save Changes
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
