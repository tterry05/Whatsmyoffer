export interface RankTheme {
  badge: string;
  glow: string;
  icon: string;
  rankText: string;
  fill: string;
  stroke: string;
  text: string;
}

export function getRankTheme(rankIndex: number): RankTheme {
  if (rankIndex === 0)
    return {
      badge: "border-brand-teal/25 bg-brand-teal/10 text-brand-teal",
      glow: "text-brand-teal",
      rankText: "#1 best adjusted value",
      icon: "text-brand-teal",
      fill: "#14b8a6",
      stroke: "#0d9488",
      text: "#ffffff",
    };
  if (rankIndex === 1)
    return {
      badge: "border-brand-gold/25 bg-brand-gold/10 text-brand-gold",
      glow: "text-brand-gold",
      rankText: "#2 strong contender",
      icon: "text-brand-gold",
      fill: "#d9af4d",
      stroke: "#b8942e",
      text: "#0a0a1e",
    };
  if (rankIndex === 2)
    return {
      badge: "border-white/12 bg-white/6 text-white/72",
      glow: "text-white/70",
      rankText: "#3 competitive option",
      icon: "text-brand-text",
      fill: "#64748b",
      stroke: "#475569",
      text: "#ffffff",
    };
  return {
    badge: "border-brand-rose/25 bg-brand-rose/10 text-brand-rose",
    glow: "text-brand-rose",
    rankText: `#${rankIndex + 1} trailing option`,
    icon: "text-brand-rose",
    fill: "#f43f5e",
    stroke: "#e11d48",
    text: "#ffffff",
  };
}
