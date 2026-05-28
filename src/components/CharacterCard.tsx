import { useState } from "react";
import type { Character } from "../characters";

interface Props {
  character: Character;
  onClick: () => void;
  style?: React.CSSProperties;
}

export default function CharacterCard({ character, onClick, style }: Props) {
  const [hovered, setHovered] = useState(false);

  const portrait1 = `/portraits/${character.id}1.jpg`;
  const portrait2 = `/portraits/${character.id}2.jpg`;
  const fallback = character.portraitFallbackUrl || character.portraitUrl;
  const placeholder = `https://placehold.co/300x400/e8d9b8/6b5744?text=${encodeURIComponent(character.name.split(" ")[1] || character.name)}`;

  const imgStyle = (isHover: boolean) => ({
    opacity: hovered === isHover ? 1 : 0,
    transform: hovered === isHover ? "scale(1)" : "scale(1.05)",
    transition: "opacity 0.5s ease, transform 0.5s ease",
  });

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={style}
      className="character-card animate-fade-in-up group relative flex flex-col bg-[#faf6ed] border border-[#b8860b]/30 rounded-sm overflow-hidden cursor-pointer text-left w-full opacity-0"
      aria-label={`Bicara dengan ${character.name}`}
    >
      {/* Corner ornaments */}
      <span className="absolute top-2 left-2 text-[#b8860b]/40 text-xs leading-none pointer-events-none">✦</span>
      <span className="absolute top-2 right-2 text-[#b8860b]/40 text-xs leading-none pointer-events-none">✦</span>

      {/* Portrait */}
      <div className="relative overflow-hidden bg-[#e8d9b8]" style={{ aspectRatio: "3/4", maxHeight: "320px" }}>
        {/* Default photo */}
        <img
          src={portrait1}
          alt={character.name}
          className="portrait-sepia absolute inset-0 w-full h-full object-cover object-top"
          style={imgStyle(false)}
          onError={(e) => { (e.target as HTMLImageElement).src = fallback; (e.target as HTMLImageElement).onerror = () => { (e.target as HTMLImageElement).src = placeholder; }; }}
        />
        {/* Hover photo */}
        <img
          src={portrait2}
          alt=""
          aria-hidden="true"
          className="portrait-sepia absolute inset-0 w-full h-full object-cover object-top"
          style={imgStyle(true)}
          onError={(e) => { (e.target as HTMLImageElement).src = fallback; (e.target as HTMLImageElement).onerror = () => { (e.target as HTMLImageElement).src = placeholder; }; }}
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#3d2f1f]/70 via-transparent to-transparent" />

        {/* Years badge */}
        <div className="absolute top-3 left-0 right-0 flex justify-center">
          <span className="bg-[#3d2f1f]/60 text-[#e8d9b8] text-[11px] font-sans tracking-widest uppercase px-3 py-1 border border-[#b8860b]/30">
            {character.years}
          </span>
        </div>

        {/* Name on portrait bottom */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <h3 className="font-serif text-xl font-semibold text-[#f4ecd8] leading-tight">
            {character.name}
          </h3>
          <p className="text-[#d4a017] text-[11px] font-sans tracking-wider uppercase mt-0.5 leading-snug">
            {character.title}
          </p>
        </div>
      </div>

      {/* Quote section */}
      <div className="flex flex-col flex-1 p-5 pt-4 border-t border-[#b8860b]/20">
        <div className="flex-1">
          <span className="text-[#b8860b] text-2xl font-serif leading-none">"</span>
          <p className="font-display italic text-[#6b5744] text-sm leading-relaxed mt-1">
            {character.tagline.length > 100 ? character.tagline.slice(0, 97) + "…" : character.tagline}
          </p>
        </div>

        {/* CTA */}
        <div className="mt-4 pt-3 border-t border-[#b8860b]/15 flex items-center justify-between">
          <span className="text-[#b8860b] text-xs font-sans tracking-widest uppercase">
            Mulai Percakapan
          </span>
          <span className="text-[#b8860b] text-lg transition-transform duration-300 group-hover:translate-x-1">
            →
          </span>
        </div>
      </div>
    </button>
  );
}
