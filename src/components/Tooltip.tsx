"use client";

import React, { ReactNode } from "react";

interface TooltipProps {
  content: string | ReactNode;
  children: ReactNode;
  position?: "top" | "bottom" | "left" | "right";
  className?: string;
}

export default function Tooltip({ 
  content, 
  children, 
  position = "top",
  className = "" 
}: TooltipProps) {
  if (!content) return <>{children}</>;

  return (
    <div className={`relative group/tooltip ${className}`}>
      {children}
      
      {/* Tooltip */}
      <div className={`absolute mb-2 hidden group-hover/tooltip:block w-max max-w-[200px] bg-slate-900 text-white text-[10px] p-2.5 rounded-xl shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-200 ${
        position === "top" ? "bottom-full left-1/2 -translate-x-1/2 mb-2" :
        position === "bottom" ? "top-full left-1/2 -translate-x-1/2 mt-2" :
        position === "left" ? "right-full top-1/2 -translate-y-1/2 mr-2" :
        "left-full top-1/2 -translate-y-1/2 ml-2"
      }`}>
        {/* Arrow */}
        <div className={`absolute w-2.5 h-2.5 bg-slate-900 rotate-45 ${
          position === "top" ? "-bottom-1 left-1/2 -translate-x-1/2" :
          position === "bottom" ? "-top-1 left-1/2 -translate-x-1/2" :
          position === "left" ? "-right-1 top-1/2 -translate-y-1/2" :
          "-left-1 top-1/2 -translate-y-1/2"
        }`}></div>
        
        {/* Content */}
        <div className="relative z-10 font-medium leading-relaxed text-center">
          {content}
        </div>
      </div>
    </div>
  );
}
