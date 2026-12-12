import { PEAS_PER_POOP } from "./peas";

export type HudState = {
  /** Peas in the tummy since the last poop. */
  bar: number;
  /** Countdown once the bar is full; null otherwise. */
  secondsLeft: number | null;
  eaten: number;
  total: number;
  /** Bacon collected from characters so far. */
  bacon: number;
  baconTotal: number;
};

const pixelFont = "ui-monospace, 'SF Mono', Menlo, monospace";

export default function PeaHud({ bar, secondsLeft, eaten, total, bacon, baconTotal }: HudState) {
  const full = secondsLeft !== null;
  return (
    <div
      style={{
        position: "fixed", top: 16, left: 16, padding: "10px 14px",
        background: "rgba(30, 20, 16, 0.82)", border: "3px solid #2a1c1c",
        boxShadow: "inset 0 0 0 2px #6b4a2e", borderRadius: 4,
        color: "#f6ecd6", fontFamily: pixelFont, fontSize: 14, userSelect: "none",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <span>🫛 Pea tummy</span>
        <span style={{ opacity: 0.7, fontSize: 12 }}>{eaten}/{total} found</span>
      </div>
      <div style={{ display: "flex", gap: 3 }}>
        {Array.from({ length: PEAS_PER_POOP }, (_, i) => (
          <div
            key={i}
            style={{
              width: 26, height: 14, border: "2px solid #2a1c1c",
              background: i < bar ? (full ? "#c9a33a" : "#6cc24a") : "#3d2e26",
              boxShadow: i < bar ? "inset 0 3px 0 rgba(255,255,255,0.35)" : "none",
              animation: full ? "peaPulse 0.5s ease-in-out infinite alternate" : undefined,
            }}
          />
        ))}
      </div>
      <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
        <span>🥓 Bacon</span>
        <span style={{ opacity: 0.85 }}>{bacon}/{baconTotal}</span>
      </div>
      <style>{`@keyframes peaPulse { from { filter: brightness(1); } to { filter: brightness(1.5); } }`}</style>
    </div>
  );
}
