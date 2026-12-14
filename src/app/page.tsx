"use client";

import { useEffect, useState } from "react";
import Game, { type GameMode } from "@/game/Game";
import Intro from "@/game/Intro";

export default function Home() {
  const [mode, setMode] = useState<GameMode | null>(null);
  const [level, setLevel] = useState(1);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    // phones and tablets: no mouse/keyboard (touch is the main pointer, or a mobile browser)
    const touchOnly = window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(any-pointer: fine)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (touchOnly || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)) setMobile(true);
  }, []);
  useEffect(() => {
    // dev only: a ?at= / ?floor= / ?mode=snacks link (for checking a room) skips the intro
    if (process.env.NODE_ENV !== "production" && /[?&](at|floor|mode)=/.test(window.location.search)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMode(new URLSearchParams(window.location.search).get("mode") === "snacks" ? "snacks" : "peas");
    }
  }, []);
  if (mobile) {
    return (
      <main
        style={{
          position: "fixed", inset: 0, background: "#1b2440", color: "#fff", display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", textAlign: "center", padding: 24,
          fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace",
        }}
      >
        <div style={{ fontSize: 34, fontWeight: "bold", textShadow: "3px 3px 0 #8e1b1f, 5px 5px 0 #2a1c1c", marginBottom: 18 }}>
          A Doodle Christmas
        </div>
        <div style={{ fontSize: 20 }}>🎄 Desktop only 🎄</div>
        <div style={{ fontSize: 15, opacity: 0.8, marginTop: 10 }}>Open this link on a computer with a keyboard to play.</div>
      </main>
    );
  }
  return <main>
      {mode ? (
        <Game
          key={`${mode}-${level}`} mode={mode} level={level}
          onMenu={() => setMode(null)} onNextLevel={() => setLevel((l) => Math.min(5, l + 1))}
        />
      ) : (
        <Intro onStart={(m, l) => { setMode(m); setLevel(l); }} />
      )}
    </main>;
}
