"use client";

import { useState } from "react";
import ActorModal from "@/components/ActorModal";

export interface CastMember {
  id: number;
  name: string;
  character?: string;
  profile_path?: string | null;
}

export default function CastRow({ cast }: { cast: CastMember[] }) {
  const [selectedActorId, setSelectedActorId] = useState<number | null>(null);

  if (!cast || cast.length === 0) return null;

  return (
    <>
      <section>
        <div className="flex items-center gap-4 mb-6">
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Top Cast
          </h2>
          <div className="h-px bg-white/10 flex-1" />
        </div>

        <div className="flex overflow-x-auto gap-4 pb-3 scrollbar-hide snap-x">
          {cast.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => setSelectedActorId(person.id)}
              className="group shrink-0 w-32 sm:w-36 snap-start rounded-2xl bg-white/[0.03] border border-white/[0.08] hover:border-[#F5C518]/60 hover:bg-white/[0.06] p-2 text-left transition-all duration-200 hover:-translate-y-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
            >
              <div className="w-full aspect-[3/4] rounded-xl overflow-hidden bg-neutral-900 border border-white/10 mb-2.5">
                {person.profile_path ? (
                  <img
                    src={`https://image.tmdb.org/t/p/w342${person.profile_path}`}
                    alt={person.name}
                    className="w-full h-full object-cover object-[50%_18%] group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[11px] font-bold text-neutral-500">
                    No Photo
                  </div>
                )}
              </div>
              <div className="px-1 pb-1">
                <p className="text-xs font-bold text-white group-hover:text-[#F5C518] transition-colors line-clamp-1">
                  {person.name}
                </p>
                <p className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">
                  {person.character || "Cast"}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {selectedActorId !== null && (
        <ActorModal
          personId={selectedActorId}
          onClose={() => setSelectedActorId(null)}
        />
      )}
    </>
  );
}

