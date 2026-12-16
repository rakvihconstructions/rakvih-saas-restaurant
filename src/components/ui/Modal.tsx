"use client";

import React from "react";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  maxWidth?: string;
  children: React.ReactNode;
}

export function Modal({ open, onClose, title, maxWidth = "max-w-md", children }: ModalProps) {
  const headingId = React.useId();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-ink-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-labelledby={headingId} className={`bg-white rounded-3xl ${maxWidth} w-full max-h-[90vh] overflow-y-auto p-6 shadow-elevated space-y-4`}>
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
          <h3 id={headingId} className="text-lg font-extrabold text-ink-950">{title}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-gray-500 hover:bg-gray-100 hover:text-ink-950 transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
