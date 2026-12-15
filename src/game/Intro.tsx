"use client";

import { useEffect, useState } from "react";
import HouseScene from "./HouseScene";
import { setMusic, unlockAudio } from "./sound";
import { SNACK_LEVELS } from "./snacks";
import type { GameMode } from "./Game";
import { formatTime, getTop, type TopTime } from "./api";

const MODES: { id: GameMode; label: string; blurb: string }[] = [
  { id: "peas", label: "🫛 Pea Hunt", blurb: "Find the pea pods hidden on every floor and get bacon from the family." },
  { id: "snacks", label: "🍪 Snack Thief", blurb: "Sneak the Christmas snacks without the family catching you." },
];

const pixelFont = "ui-monospace, 'SF Mono', Menlo, monospace";
const box = {
  position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "min(640px, 90vw)",
  padding: "24px 30px", background: "rgba(30, 20, 16, 0.94)", border: "4px solid #2a1c1c",
  boxShadow: "inset 0 0 0 3px #6b4a2e", borderRadius: 6, color: "#f6ecd6", fontFamily: pixelFont, lineHeight: 1.5,
} as const;

/** Title screen (front of the house, dogs playing) → game select → instructions → onStart. */
export default function Intro({ onStart, snacksLocked = false, level6Unlocked = false }: {
  onStart: (mode: GameMode, level: number) => void; snacksLocked?: boolean; level6Unlocked?: boolean;
}) {
  const levelCount = level6Unlocked ? 6 : 5; // level 6 is secret until level 5 is beaten
  const [page, setPage] = useState<"title" | "select" | "level" | "help" | "board">("title");
  const [boardLevel, setBoardLevel] = useState(1);
  const [boards, setBoards] = useState<(TopTime[] | null)[] | "offline" | null>(null); // top 5 for levels 1–5
  const [level, setLevel] = useState(1); // Snack Thief level 1–5
  const [nudge, setNudge] = useState(0); // when you last tried to pick the locked game (shakes it)
  const [pick, setPick] = useState(0);
  const BOARD = MODES.length; // the menu item after the games: 🏆 Leaderboard
  const mode = MODES[Math.min(pick, MODES.length - 1)].id;

  useEffect(() => setMusic("main"), []); // back on the menus: the main song

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      unlockAudio();
      if ((e.key === "f" || e.key === "F") && !e.repeat) { // F toggles full screen here too
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen().catch(() => {});
        return;
      }
      if (page === "select" && ["ArrowUp", "ArrowDown", "w", "W", "s", "S"].includes(e.key)) {
        e.preventDefault();
        const up = e.key === "ArrowUp" || e.key === "w" || e.key === "W";
        setPick((p) => (p + (up ? MODES.length : 1)) % (MODES.length + 1)); // the games, then the leaderboard
        return;
      }
      if (page === "level" && ["ArrowUp", "ArrowDown", "w", "W", "s", "S"].includes(e.key)) {
        e.preventDefault();
        const up = e.key === "ArrowUp" || e.key === "w" || e.key === "W";
        setLevel((l) => Math.max(1, Math.min(levelCount, l + (up ? -1 : 1))));
        return;
      }
      if (page === "board" && ["ArrowLeft", "ArrowRight", "a", "A", "d", "D"].includes(e.key)) { // switch level
        e.preventDefault();
        const left = e.key === "ArrowLeft" || e.key === "a" || e.key === "A";
        setBoardLevel((l) => Math.max(1, Math.min(levelCount, l + (left ? -1 : 1))));
        return;
      }
      // Esc / Backspace / Left: back one screen
      if (["Escape", "Backspace", "ArrowLeft"].includes(e.key) && !e.repeat) {
        e.preventDefault();
        if (page === "board") setPage("select");
        else if (page === "help") setPage(mode === "snacks" ? "level" : "select");
        else if (page === "level") setPage("select");
        else if (page === "select") setPage("title");
        return;
      }
      if (e.code !== "Space" || e.repeat) return;
      e.preventDefault();
      if (page === "title") setPage("select");
      else if (page === "board") setPage("select");
      else if (page === "select" && pick === BOARD) {
        setPage("board");
        setBoards(null);
        void Promise.all([1, 2, 3, 4, 5, 6].map((l) => getTop(l))).then((rs) =>
          setBoards(rs.some((r) => r.status === 0) ? "offline" : rs.map((r) => r.data?.top ?? [])));
      }
      else if (page === "select") {
        if (mode === "snacks" && snacksLocked) { setNudge(Date.now()); return; } // finish Pea Hunt first
        setPage(mode === "snacks" ? "level" : "help");
      }
      else if (page === "level") setPage("help");
      else onStart(mode, level);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", unlockAudio);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", unlockAudio);
    };
  }, [page, onStart, mode, level, snacksLocked, pick, BOARD, levelCount]);


  return (
    <div style={{ position: "fixed", inset: 0, background: "#1b2440", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <HouseScene />
      {page === "title" && (
        <div
          style={{
            position: "fixed", bottom: "4%", left: 0, right: 0, textAlign: "center", fontFamily: pixelFont, color: "#fff",
            fontSize: 22, textShadow: "2px 2px 0 #2a1c1c", animation: "blink 1.2s steps(2) infinite",
          }}
        >
          Press SPACE to start
        </div>
      )}
      {page === "title" ? (
        <div style={{ position: "fixed", top: "6%", left: 0, right: 0, textAlign: "center", fontFamily: pixelFont, color: "#fff" }}>
          <div style={{ fontSize: 44, fontWeight: "bold", textShadow: "3px 3px 0 #8e1b1f, 6px 6px 0 #2a1c1c", letterSpacing: 2 }}>
            A Doodle Christmas
          </div>

          <style>{"@keyframes blink { 50% { opacity: 0.2; } }"}</style>
        </div>
      ) : page === "select" ? (
        <div style={box}>
          <div style={{ fontSize: 24, color: "#d9b25c", fontWeight: "bold", marginBottom: 14 }}>Choose a game</div>
          {MODES.map((m, i) => {
            const locked = m.id === "snacks" && snacksLocked;
            return (
              <div
                key={`${m.id}-${locked && i === pick ? nudge : 0}`} // re-key to replay the shake
                style={{
                  position: "relative", padding: "10px 14px", marginBottom: 8, borderRadius: 4,
                  border: `3px ${locked ? "dashed" : "solid"} ${i === pick ? (locked ? "#8a7a6a" : "#d9b25c") : locked ? "#4a3a30" : "transparent"}`,
                  background: locked ? "repeating-linear-gradient(135deg, rgba(0,0,0,0.25) 0 8px, rgba(0,0,0,0.1) 8px 16px)"
                    : i === pick ? "rgba(217, 178, 92, 0.12)" : "transparent",
                  animation: locked && nudge ? "shake 0.35s" : undefined,
                }}
              >
                <div style={{ opacity: locked ? 0.45 : 1, filter: locked ? "grayscale(1)" : undefined }}>
                  <div style={{ fontSize: 20, fontWeight: "bold" }}>{i === pick ? "▶ " : "  "}{m.label}</div>
                  <div style={{ fontSize: 14, opacity: 0.8, marginTop: 4 }}>{m.blurb}</div>
                </div>
                {locked && (
                  <>
                    <div
                      style={{
                        position: "absolute", top: 10, right: 12, padding: "2px 10px", background: "#7a2e24", color: "#fff",
                        border: "2px solid #2a1c1c", borderRadius: 3, fontSize: 14, fontWeight: "bold", letterSpacing: 1,
                      }}
                    >
                      🔒 LOCKED
                    </div>
                    <div style={{ fontSize: 14, color: "#ff8a7a", marginTop: 6, fontWeight: "bold" }}>
                      Beat Pea Hunt to unlock this game!
                    </div>
                  </>
                )}
              </div>
            );
          })}
          <div
            style={{
              padding: "8px 14px", marginBottom: 8, borderRadius: 4, border: `3px solid ${pick === BOARD ? "#d9b25c" : "transparent"}`,
              background: pick === BOARD ? "rgba(217, 178, 92, 0.12)" : "transparent",
            }}
          >
            <div style={{ fontSize: 18, fontWeight: "bold" }}>{pick === BOARD ? "▶ " : "  "}🏆 Leaderboard</div>
            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 2 }}>The fastest Snack Thief times for every level.</div>
          </div>
          <div style={{ marginTop: 10, opacity: 0.85, fontSize: 14 }}>Up / Down to choose · Esc to go back</div>
          <style>{"@keyframes shake { 0%,100% { transform: translateX(0) } 20%,60% { transform: translateX(-8px) } 40%,80% { transform: translateX(8px) } }"}</style>
          <div style={{ marginTop: 10, textAlign: "center", fontSize: 18, animation: "blink 1.2s steps(2) infinite" }}>
            Press SPACE to pick
          </div>
          <style>{"@keyframes blink { 50% { opacity: 0.2; } }"}</style>
        </div>
      ) : page === "board" ? (
        <div style={box}>
          <div style={{ fontSize: 24, color: "#d9b25c", fontWeight: "bold", marginBottom: 12 }}>🏆 Snack Thief leaderboard</div>
          <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
            {SNACK_LEVELS.slice(0, levelCount).map((l, i) => (
              <div
                key={l.name}
                style={{
                  flex: 1, textAlign: "center", padding: "6px 4px", borderRadius: 4, fontSize: 13,
                  border: `3px solid ${i + 1 === boardLevel ? "#d9b25c" : "#4a3a30"}`,
                  background: i + 1 === boardLevel ? "rgba(217, 178, 92, 0.15)" : "transparent",
                }}
              >
                <b>Level {i + 1}</b><div style={{ fontSize: 11, opacity: 0.75 }}>{l.name}</div>
              </div>
            ))}
          </div>
          {boards === null ? <div style={{ opacity: 0.7 }}>Loading…</div>
            : boards === "offline" ? <div style={{ color: "#ff8a7a" }}>Can&apos;t reach the server right now.</div>
            : (boards[boardLevel - 1] ?? []).length === 0 ? <div style={{ opacity: 0.8 }}>No times yet. Be the first! 🍪</div>
            : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 18 }}>
                <tbody>
                  {(boards[boardLevel - 1] ?? []).map((t, i) => (
                    <tr key={t.name}>
                      <td style={{ padding: "4px 8px", width: 40, color: "#d9b25c" }}>{["🥇", "🥈", "🥉", "4.", "5."][i]}</td>
                      <td style={{ padding: "4px 8px" }}>{t.name}</td>
                      <td style={{ padding: "4px 8px", textAlign: "right", fontWeight: "bold" }}>{formatTime(t.ms)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          <div style={{ marginTop: 14, opacity: 0.85, fontSize: 14 }}>Left / Right to change level · Esc to go back</div>
        </div>
      ) : page === "level" ? (
        <div style={box}>
          <div style={{ fontSize: 24, color: "#d9b25c", fontWeight: "bold", marginBottom: 14 }}>🍪 Snack Thief: pick a level</div>
          {SNACK_LEVELS.slice(0, levelCount).map((l, i) => (
            <div
              key={l.name}
              style={{
                padding: "6px 14px", marginBottom: 4, border: `3px solid ${i + 1 === level ? "#d9b25c" : "transparent"}`,
                borderRadius: 4, background: i + 1 === level ? "rgba(217, 178, 92, 0.12)" : "transparent", fontSize: 18,
              }}
            >
              {i + 1 === level ? "▶ " : "  "}<b>Level {i + 1}</b>: {l.name}
              <span style={{ opacity: 0.7, fontSize: 14 }}>{"  "}{"❤️".repeat(l.lives)}</span>
              {l.warn && <div style={{ fontSize: 13, color: "#ff8a7a", marginLeft: 22 }}>⚠️ {l.warn}</div>}
            </div>
          ))}
          {!level6Unlocked && (
            <div style={{ padding: "6px 14px", marginBottom: 4, fontSize: 16, opacity: 0.55, border: "3px dashed #4a3a30", borderRadius: 4 }}>
              {"  "}<b>Level 6</b>: ??? <span style={{ fontSize: 13 }}>🔒 Beat level 5 to find out</span>
            </div>
          )}
          <div style={{ marginTop: 10, opacity: 0.85, fontSize: 14 }}>Up / Down to choose · Esc to go back. The family gets faster and sharper-eyed each level.</div>
          <div style={{ marginTop: 10, textAlign: "center", fontSize: 18, animation: "blink 1.2s steps(2) infinite" }}>
            Press SPACE to pick
          </div>
          <style>{"@keyframes blink { 50% { opacity: 0.2; } }"}</style>
        </div>
      ) : mode === "snacks" ? (
        <div style={box}>
          <div style={{ fontSize: 24, color: "#d9b25c", fontWeight: "bold", marginBottom: 12 }}>How to play</div>
          <p style={{ margin: "0 0 10px" }}>
            🍪 The family is guarding the Christmas snacks! Sneak all <b>12</b> without getting caught. <b>Level {level}</b>, <b>{SNACK_LEVELS[level - 1].lives === 1 ? "only 1 life" : `${SNACK_LEVELS[level - 1].lives} lives`}</b>.
          </p>
          <p style={{ margin: "0 0 14px" }}>
            🐶 Bark to make someone jump.{" "}
            They won&apos;t follow you up or down the stairs.{" "}
            {level >= 3 ? "Furniture isn't safe: they can grab you up there!" : "Hop up on furniture: they can't reach you there."}
          </p>
          <div style={{ fontSize: 16, color: "#d9b25c", marginBottom: 6 }}>Controls</div>
          <table style={{ borderSpacing: "14px 4px", marginLeft: -14 }}>
            <tbody>
              <tr><td><b>Arrows / WASD</b></td><td>Run</td></tr>
              <tr><td><b>Space</b></td><td>Jump &amp; bark (jump onto furniture to reach high snacks)</td></tr>
              <tr><td><b>M</b></td><td>Mute / unmute</td></tr>
              <tr><td><b>F</b></td><td>Full screen</td></tr>
              <tr><td><b>Esc</b></td><td>Pause (restart, sound, quit)</td></tr>
            </tbody>
          </table>
          <div style={{ marginTop: 16, textAlign: "center", fontSize: 18, animation: "blink 1.2s steps(2) infinite" }}>
            Press SPACE to begin · Esc to go back
          </div>
          <style>{"@keyframes blink { 50% { opacity: 0.2; } }"}</style>
        </div>
      ) : (
        <div
          style={{
            position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "min(640px, 90vw)",
            padding: "24px 30px", background: "rgba(30, 20, 16, 0.94)", border: "4px solid #2a1c1c",
            boxShadow: "inset 0 0 0 3px #6b4a2e", borderRadius: 6, color: "#f6ecd6", fontFamily: pixelFont, lineHeight: 1.5,
          }}
        >
          <div style={{ fontSize: 24, color: "#d9b25c", fontWeight: "bold", marginBottom: 12 }}>How to play</div>
          <p style={{ margin: "0 0 10px" }}>
            🫛 Find all <b>12 pea pods</b> hidden around the house: <b>3 on each floor</b> and <b>3 out in the backyard</b>.
          </p>
          <p style={{ margin: "0 0 14px" }}>
            🥓 Visit <b>Mom, Dad, Bubba, Nic and Garit</b>. Walk up to each of them and bark to get a bacon treat.
          </p>
          <div style={{ fontSize: 16, color: "#d9b25c", marginBottom: 6 }}>Controls</div>
          <table style={{ borderSpacing: "14px 4px", marginLeft: -14 }}>
            <tbody>
              <tr><td><b>Arrows / WASD</b></td><td>Run</td></tr>
              <tr><td><b>Space</b></td><td>Jump &amp; bark (jump onto furniture to reach high peas)</td></tr>
              <tr><td><b>M</b></td><td>Mute / unmute</td></tr>
              <tr><td><b>F</b></td><td>Full screen</td></tr>
              <tr><td><b>Esc</b></td><td>Pause (restart, sound, quit)</td></tr>
            </tbody>
          </table>
          <div style={{ marginTop: 14, opacity: 0.85 }}>Use the stairs and doors to explore every floor and the backyard.</div>
          <div style={{ marginTop: 16, textAlign: "center", fontSize: 18, animation: "blink 1.2s steps(2) infinite" }}>
            Press SPACE to begin · Esc to go back
          </div>
          <style>{"@keyframes blink { 50% { opacity: 0.2; } }"}</style>
        </div>
      )}
    </div>
  );
}
