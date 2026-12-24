"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import type { DownloadModalMedia } from "@/types/download";
import DownloadModal from "./DownloadModal";

interface DownloadButtonProps {
  media: DownloadModalMedia;
  variant?: "glass" | "gold" | "compact" | "bar";
  label?: string;
  className?: string;
  onOpenChange?: (open: boolean) => void;
}

export default function DownloadButton({
  media,
  variant = "glass",
  label = "Download",
  className = "",
  onOpenChange,
}: DownloadButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleOpen = () => {
    setIsOpen(true);
    onOpenChange?.(true);
  };

  const handleClose = () => {
    setIsOpen(false);
    onOpenChange?.(false);
  };

  const variantClasses: Record<NonNullable<DownloadButtonProps["variant"]>, string> = {
    gold: "bg-gradient-to-r from-[#F5C518] via-amber-400 to-yellow-500 hover:from-yellow-300 hover:to-amber-400 text-black font-black py-3 px-6 rounded-xl shadow-[0_8px_24px_rgba(245,197,24,0.28)] text-sm",
    glass:
      "bg-white/[0.08] hover:bg-[#F5C518] hover:text-black text-white font-bold py-3.5 px-5 rounded-xl backdrop-blur-md border border-white/15 hover:border-[#F5C518] shadow-lg text-sm",
    compact:
      "bg-white/10 hover:bg-[#F5C518] hover:text-black text-white font-bold px-4 py-2 rounded-xl backdrop-blur-md border border-white/15 hover:border-[#F5C518] text-xs",
    bar: "w-full justify-between px-5 py-4 rounded-2xl bg-gradient-to-r from-[#F5C518]/12 via-neutral-950/90 to-black hover:from-[#F5C518]/20 border border-[#F5C518]/30 hover:border-[#F5C518]/60 text-white shadow-xl",
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-label={`Download ${media.title}`}
        className={`inline-flex items-center justify-center gap-2 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer whitespace-nowrap ${variantClasses[variant]} ${className}`}
      >
        {variant === "bar" ? (
          <>
            <div className="flex items-center gap-3 text-left min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#F5C518]/15 border border-[#F5C518]/30 flex items-center justify-center text-[#F5C518] shrink-0">
                <Download className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="block text-sm sm:text-base font-black text-white tracking-tight truncate">
                  Download {media.type === "tv" ? "Episodes" : "Movie"}
                </span>
                <span className="block text-[11px] sm:text-xs text-neutral-400 truncate">
                  Multi-language options • 480p / 720p / 1080p
                </span>
              </div>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5C518] text-black text-xs font-black shadow-md">
              <Download className="w-3.5 h-3.5" />
              <span>{label}</span>
            </span>
          </>
        ) : (
          <>
            <Download className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </>
        )}
      </button>

      {isOpen && (
        <DownloadModal isOpen={isOpen} media={media} onClose={handleClose} />
      )}
    </>
  );
}

