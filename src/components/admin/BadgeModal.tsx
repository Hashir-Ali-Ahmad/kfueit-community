"use client";

import { useState } from "react";
import { X, Award, ShieldAlert, BookOpen, GraduationCap } from "lucide-react";
import { toast } from "sonner";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (badges: string[]) => Promise<void>;
  currentBadges: string[];
  userName: string;
  isOwner: boolean;
  isLoading: boolean;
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

export default function BadgeModal({ isOpen, onClose, onSave, currentBadges, userName, isOwner, isLoading }: Props) {
  const [selectedBadges, setSelectedBadges] = useState<string[]>(currentBadges);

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
    onSave(selectedBadges);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Manage Badges</h3>
            <p className="text-sm text-slate-500">Assign roles & badges to {userName}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full cursor-pointer hover:bg-red-100 text-slate-400 hover:text-red-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          <div className="space-y-3">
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
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all duration-200 text-left relative ${
                    isSelected
                      ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900/10"
                      : "border-slate-100 hover:border-slate-200 hover:bg-slate-50"
                  } ${isRestricted ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                >
                  <div className={`p-2.5 rounded-lg ${badge.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className={`block font-bold text-sm ${isSelected ? "text-slate-900" : "text-slate-700"}`}>
                      {badge.label}
                    </span>
                  </div>
                  {isSelected && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-slate-900 shadow-sm" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-5 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl font-bold cursor-pointer text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isLoading}
            className="px-6 py-2.5 cursor-pointer rounded-xl font-bold bg-slate-900 text-white hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20 disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
