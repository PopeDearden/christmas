"use client";

import { useEffect, useState } from "react";
import Game, { type GameMode } from "@/game/Game";
import Intro from "@/game/Intro";
import Login from "@/game/Login";
import { getGift, localLevel5Done, localPeaDone, logout, markPeaDone, setLocalLevel5Done, setLocalPeaDone, type Player } from "@/game/api";

export default function Home() {
  const [mode, setMode] = useState<GameMode | null>(null);
  const [level, setLevel] = useState(1);
  const [restarts, setRestarts] = useState(0); // bumping it restarts the current game (pause menu → Restart)
  const [localDone, setLocalDone] = useState(false); // Pea Hunt finished in this browser (playing without saving)
  const [localL5, setLocalL5] = useState(false); // beat Snack Thief level 5 in this browser: secret level 6
  const [mobile, setMobile] = useState(false);
  // undefined: not logged in yet (login screen); null: playing without saving
  const [player, setPlayer] = useState<Player | null | undefined>(undefined);
  useEffect(() => {
    // phones and tablets: no mouse/keyboard (touch is the main pointer, or a mobile browser)
    const touchOnly = window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(any-pointer: fine)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (touchOnly || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)) setMobile(true);
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setLocalDone(localPeaDone()); setLocalL5(localLevel5Done()); }, []);
  // finished Pea Hunt: fetch their gift link ahead of time so the menu can link straight to it
  const [gift, setGift] = useState<string | null>(null);
  const loggedInDone = !!player?.peaDone;
  useEffect(() => {
    if (!loggedInDone) return;
    let live = true;
    void getGift().then((r) => { if (live) setGift(r.data?.url ?? null); });
    return () => { live = false; };
  }, [loggedInDone]);
  // Snack Thief unlocks once you've finished Pea Hunt
  const snacksUnlocked = player ? player.peaDone : localDone;
  // the secret level 6 (Lights Out) unlocks once you've beaten level 5
  const level6Unlocked = (player ? player.level5Done : false) || localL5;
  const levelWon = (l: number) => {
    if (l !== 5) return;
    setLocalLevel5Done();
    setLocalL5(true);
    if (player && !player.level5Done) setPlayer({ ...player, level5Done: true }); // the server knows from the saved time
  };
  const peaDone = () => {
    setLocalPeaDone();
    setLocalDone(true);
    if (player) {
      void markPeaDone();
      setPlayer({ ...player, peaDone: true });
    }
  };
  useEffect(() => {
    // dev only: a ?at= / ?floor= / ?mode=snacks link (for checking a room) skips the intro (and the login)
    if (process.env.NODE_ENV !== "production" && /[?&](at|floor|mode)=/.test(window.location.search)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMode(new URLSearchParams(window.location.search).get("mode") === "snacks" ? "snacks" : "peas");
      setLevel(Math.max(1, Math.min(6, Number(new URLSearchParams(window.location.search).get("level")) || 1))); // dev: ?level=N
      setPlayer(null);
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
  if (player === undefined && !mode) return <Login onDone={setPlayer} />;
  return <main>
      {mode ? (
        <Game
          key={`${mode}-${level}-${restarts}`} mode={mode} level={level} player={player ?? null}
          onMenu={() => setMode(null)} onNextLevel={() => setLevel((l) => Math.min(6, l + 1))} onLevelWon={levelWon}
          onRestart={() => setRestarts((r) => r + 1)} onPeaDone={peaDone}
        />
      ) : (
        <>
          <Intro snacksLocked={!snacksUnlocked} level6Unlocked={level6Unlocked} onStart={(m, l) => { setMode(m); setLevel(l); }} />
          {loggedInDone && (
            <div
              style={{
                position: "fixed", top: 14, right: 14, padding: "8px 14px", background: "rgba(30, 20, 16, 0.92)",
                border: "3px solid #2a1c1c", boxShadow: "inset 0 0 0 2px #d9b25c", borderRadius: 6, color: "#f6ecd6",
                fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace", fontSize: 14, zIndex: 5,
              }}
            >
              {gift ? (
                <a href={gift} target="_blank" rel="noopener noreferrer" style={{ color: "#ffd23f", fontWeight: "bold", textDecoration: "none" }}>
                  🎁 Open your gift card
                </a>
              ) : (
                <span style={{ opacity: 0.85 }}>🎁 Ask Taylor for your gift link</span>
              )}
            </div>
          )}
          <div
            style={{
              position: "fixed", bottom: 10, right: 14, padding: "4px 10px", background: "rgba(30, 20, 16, 0.8)",
              borderRadius: 4, color: "#f6ecd6", fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace", fontSize: 12,
            }}
          >
            {player ? <>Playing as {player.name} · </> : <>Playing without saving · </>}
            <button
              onClick={() => { if (player) void logout(); setPlayer(undefined); }}
              style={{ background: "none", border: "none", padding: 0, color: "#d9b25c", font: "inherit", cursor: "pointer", textDecoration: "underline" }}
            >
              {player ? "log out" : "log in"}
            </button>
          </div>
        </>
      )}
    </main>;
}
