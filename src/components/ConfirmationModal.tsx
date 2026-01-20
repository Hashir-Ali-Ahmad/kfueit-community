"use client";

import { X } from "lucide-react";

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDangerous?: boolean;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmationModal({
  isOpen,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  isDangerous = false,
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmationModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
      {/* Modal backdrop */}
      <div
        className="absolute inset-0"
        onClick={onCancel}
      />

      {/* Modal content */}
      <div className="relative bg-card rounded-xl shadow-xl max-w-sm w-full mx-4 p-6 z-50 border border-border">
        {/* Close button */}
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 cursor-pointer p-1 hover:bg-secondary rounded-lg transition"
        >
          <X size={20} className="text-muted-foreground" />
        </button>

        {/* Title */}
        <h2 className="text-xl font-bold text-foreground mb-2">{title}</h2>

        {/* Message */}
        <p className="text-muted-foreground mb-6 text-sm">{message}</p>

        {/* Buttons */}
        <div className="flex gap-3 justify-end text-sm">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="px-4 py-2 cursor-pointer rounded-lg border border-border text-muted-foreground font-medium hover:bg-secondary transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2 cursor-pointer rounded-lg font-bold text-primary-foreground transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
              isDangerous
                ? "bg-destructive hover:opacity-90"
                : "bg-primary hover:opacity-90 shadow-lg shadow-black/10"
            }`}
          >
            {isLoading ? "Loading..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
