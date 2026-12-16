"use client";

import React, { useState, useEffect } from "react";

interface SuggestedQuestionsProps {
  suggestions: string[];
  onSelect: (text: string) => void;
  className?: string;
  limit?: number;
}

const LS_KEY = "oracle_used_suggestions";

export default function SuggestedQuestions({ suggestions, onSelect, className = "", limit = 10 }: SuggestedQuestionsProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSelect = (q: string) => {
    onSelect(q);
  };

  const remaining = suggestions.slice(0, limit);
  if (!mounted || remaining.length === 0) return null;

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {remaining.map((q, i) => (
        <button
          key={i}
          type="button"
          onClick={() => handleSelect(q)}
          className="px-4 py-2.5 min-h-11 bg-surface-container-lowest border border-outline-variant rounded-full text-[1rem] text-on-surface text-left hover:border-primary transition-colors"
        >
          {q}
        </button>
      ))}
    </div>
  );
}
