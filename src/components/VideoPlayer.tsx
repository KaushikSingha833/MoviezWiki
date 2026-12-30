"use client";

import { useState, useEffect } from "react";
import { Server, Settings2, Lightbulb, X, Zap, Globe, Info } from "lucide-react";

type ServerOption = {
  name: string;
  tag: string;
  badgeColor: string;
  url: (id: string, type: "movie" | "tv", season: number, episode: number) => string;
  description: string;
};

const servers: ServerOption[] = [
  {
    name: "Server 1 (OllyEmbed)",
    tag: "Hindi Dub",
    badgeColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    description: "Dedicated Hindi & dual-audio mirror with multi-server fallback.",
    url: (id, type, season, episode) =>
      type === "movie"
        ? `https://ollyembed.pages.dev/movie/${id}?server=hindi`
        : `https://ollyembed.pages.dev/tv/${id}/${season}/${episode}?server=hindi`,
  },
  {
    name: "Server 2 (AutoEmbed)",
    tag: "Dual Audio ⚙️",
    badgeColor: "bg-[#F5C518]/10 text-amber-300 border-[#F5C518]/30",
    description: "Standard dual audio support. Look for the player settings gear icon.",
    url: (id, type, season, episode) =>
      type === "movie"
        ? `https://autoembed.co/movie/tmdb/${id}`
        : `https://autoembed.co/tv/tmdb/${id}-${season}-${episode}`,
  },
  {
    name: "Server 3 (VidLink)",
    tag: "High Quality",
    badgeColor: "bg-blue-500/10 text-blue-400 border-blue-500/30",
    description: "Crisp 1080p stream with customizable subtitle options.",
    url: (id, type, season, episode) =>
      type === "movie"
        ? `https://vidlink.pro/movie/${id}`
        : `https://vidlink.pro/tv/${id}/${season}/${episode}`,
  },
  {
    name: "Server 4 (VidSrc.me)",
    tag: "Ultra Fast",
    badgeColor: "bg-purple-500/10 text-purple-400 border-purple-500/30",
    description: "Instant high-speed CDN buffer. Best for original language audio.",
    url: (id, type, season, episode) =>
      type === "movie"
        ? `https://vidsrc.me/embed/movie?tmdb=${id}`
        : `https://vidsrc.me/embed/tv?tmdb=${id}&season=${season}&episode=${episode}`,
  },
  {
    name: "Server 5 (VidSrc.to)",
    tag: "Backup Mirror",
    badgeColor: "bg-rose-500/10 text-rose-400 border-rose-500/30",
    description: "Reliable fallback mirror if other servers are under load.",
    url: (id, type, season, episode) =>
      type === "movie"
        ? `https://vidsrc.to/embed/movie/${id}`
        : `https://vidsrc.to/embed/tv/${id}/${season}/${episode}`,
  }
];

export default function VideoPlayer({
  tmdbId,
  type,
  season = 1,
  episode = 1,
}: {
  tmdbId: string;
  type: "movie" | "tv";
  season?: number;
  episode?: number;
}) {
  const [activeServer, setActiveServer] = useState<number>(0);
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [showServerTip, setShowServerTip] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowServerTip(false);
    }, 7000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      {/* Theater Mode Dark Overlay */}
      {isTheaterMode && (
        <div 
          className="fixed inset-0 bg-black/95 z-[9000] backdrop-blur-xl transition-all duration-700" 
          onClick={() => setIsTheaterMode(false)}
        />
      )}

      <div className={`w-full flex flex-col gap-6 transition-all duration-700 ${isTheaterMode ? 'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[96vw] max-w-7xl z-[9010]' : 'relative'}`}>
        
        {/* Top Control Bar */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-black/70 backdrop-blur-md text-[#F5C518] border border-white/15 shadow-md">
              <span
                className="w-2 h-2 rounded-full animate-pulse"
                style={{
                  backgroundColor: "var(--cinema-accent, #34d399)",
                  boxShadow: "0 0 10px rgba(var(--cinema-accent-rgb, 52, 211, 153), 0.9)",
                }}
              />
              IMAX Player Live
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/5 border border-white/10 text-neutral-300">
              <Zap className="w-3 h-3 text-[#F5C518]" /> 1080p HD • Adaptive Bitrate
            </span>
            {type === "tv" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#F5C518]/15 border border-[#F5C518]/35 text-[#F5C518]">
                S{String(season).padStart(2, "0")} • E{String(episode).padStart(2, "0")}
              </span>
            )}
          </div>

          <button 
            type="button"
            onClick={() => setIsTheaterMode(!isTheaterMode)}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all border cursor-pointer select-none active:scale-95 ${
              isTheaterMode 
                ? 'bg-rose-500/15 text-rose-300 border-rose-500/40 hover:bg-rose-500 hover:text-white shadow-[0_0_20px_rgba(244,63,94,0.3)]' 
                : 'bg-black/65 text-[#F5C518] border-[#F5C518]/35 hover:bg-[#F5C518] hover:text-black backdrop-blur-md shadow-md'
            }`}
          >
            {isTheaterMode ? (
              <><X className="w-4 h-4" /> Exit Theater Mode</>
            ) : (
              <><Lightbulb className="w-4 h-4" /> Lights Out</>
            )}
          </button>
        </div>

        {/* Video Player Display with Dynamic Movie-Color Ambilight Glow */}
        <div className="relative group">
          {/* Dynamic Ambient Halo */}
          <div
            className="absolute -inset-3 rounded-[2rem] opacity-75 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none -z-10"
            style={{
              background:
                "radial-gradient(ellipse 80% 70% at 50% 50%, rgba(var(--cinema-accent-rgb, 245, 197, 24), 0.32) 0%, rgba(var(--cinema-accent-rgb, 245, 197, 24), 0.1) 50%, transparent 78%)",
            }}
          />

          <div
            className={`w-full aspect-video bg-black rounded-2xl sm:rounded-3xl overflow-hidden border relative transition-all duration-700 ${
              isTheaterMode
                ? "border-white/25 ring-1 ring-white/20"
                : "border-white/15"
            }`}
            style={{
              boxShadow: isTheaterMode
                ? "0 0 150px -10px rgba(var(--cinema-accent-rgb, 245, 197, 24), 0.45), 0 30px 90px rgba(0,0,0,0.95)"
                : "0 25px 80px rgba(0,0,0,0.9), 0 0 60px -20px rgba(var(--cinema-accent-rgb, 245, 197, 24), 0.35)",
            }}
          >
            {/* Subtle top accent gleam */}
            <div
              className="absolute top-0 inset-x-10 h-[1px] z-10 pointer-events-none opacity-80"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(var(--cinema-accent-rgb, 245, 197, 24), 0.9), transparent)",
              }}
            />
            <iframe
              key={`player-${tmdbId}-${type}-${season}-${episode}-${activeServer}`}
              src={servers[activeServer].url(tmdbId, type, season, episode)}
              className="w-full h-full border-0 absolute inset-0"
              allowFullScreen
              referrerPolicy="origin"
            ></iframe>
          </div>
        </div>

        {/* Server Selection Controls */}
        <div className="bg-[#0b0b11]/85 border border-white/10 rounded-3xl p-5 md:p-6 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.75)]">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#F5C518]/12 border border-[#F5C518]/25 flex items-center justify-center text-[#F5C518]">
                <Settings2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-white font-black text-sm sm:text-base tracking-tight">
                  High-Speed Streaming Servers
                </h3>
                <p className="text-[11px] text-neutral-400">Switch server if you experience buffering or require different language dubs</p>
              </div>
            </div>
            <span className="hidden md:inline-flex text-[10px] font-black uppercase tracking-wider text-[#F5C518] bg-[#F5C518]/10 px-3 py-1 rounded-full border border-[#F5C518]/25">
              {servers.length} Active Mirrors
            </span>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {servers.map((server, index) => {
              const isActive = activeServer === index;
              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => setActiveServer(index)}
                  className={`flex flex-col items-start p-3.5 rounded-2xl border transition-all duration-200 text-left cursor-pointer ${
                    isActive
                      ? "bg-gradient-to-b from-[#F5C518]/18 via-[#F5C518]/6 to-transparent border-[#F5C518] shadow-[0_0_25px_rgba(245,197,24,0.18)]"
                      : "bg-white/[0.03] border-white/[0.07] hover:border-white/20 hover:bg-white/[0.07]"
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <Server className={`w-3.5 h-3.5 ${isActive ? "text-[#F5C518]" : "text-neutral-400"}`} />
                      <span className={`font-bold text-xs ${isActive ? "text-white" : "text-neutral-300"}`}>
                        Server {index + 1}
                      </span>
                    </div>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border ${server.badgeColor}`}>
                      {server.tag}
                    </span>
                  </div>
                  <span className={`text-[11px] line-clamp-2 leading-tight ${isActive ? "text-neutral-200" : "text-neutral-400"}`}>
                    {server.description}
                  </span>
                </button>
              );
            })}
          </div>
          
          {/* Audio Dub Tip */}
          <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center gap-2 text-xs text-neutral-400">
            <Globe className="w-4 h-4 text-[#F5C518] shrink-0" />
            <p>
              <strong className="text-white">Multi-Language Tip:</strong> For Hindi &amp; dual-audio dubs, start with <strong>Server 1</strong> (OllyEmbed). If Hindi isn&apos;t available for a title, switch to another server or tap the player&apos;s settings icon inside the embed to pick a different track.
            </p>
          </div>
        </div>
      </div>
      {/* 7-Second Auto-Dismiss Server Switch Tip Toast */}
      {showServerTip && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[9500] w-[calc(100%-2rem)] max-w-md rounded-2xl bg-[#0e0e16]/95 border border-[#F5C518]/40 shadow-[0_20px_60px_rgba(0,0,0,0.9),0_0_25px_rgba(245,197,24,0.18)] backdrop-blur-xl overflow-hidden"
        >
          <div className="px-4 py-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#F5C518]/15 border border-[#F5C518]/30 flex items-center justify-center text-[#F5C518] shrink-0">
              <Info className="w-4 h-4" />
            </div>
            <p className="text-xs sm:text-[13px] font-semibold text-neutral-100 leading-snug flex-1">
              Not playing or buffering?{" "}
              <span className="text-[#F5C518] font-bold">
                Change the server below
              </span>{" "}
              if the current server isn&apos;t working.
            </p>
            <button
              type="button"
              onClick={() => setShowServerTip(false)}
              aria-label="Dismiss tip"
              className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="h-[2px] w-full bg-white/10">
            <div className="h-full w-full bg-[#F5C518] animate-server-tip" />
          </div>
        </div>
      )}
    </>
  );
}
