"use client";

import { useEffect, useRef, useState } from "react";
import HouseScene from "./HouseScene";
import { getMe, login, type Player } from "./api";

const pixelFont = "ui-monospace, 'SF Mono', Menlo, monospace";
const box = {
  position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "min(520px, 90vw)",
  padding: "26px 30px", background: "rgba(30, 20, 16, 0.94)", border: "4px solid #2a1c1c",
  boxShadow: "inset 0 0 0 3px #6b4a2e", borderRadius: 6, color: "#f6ecd6", fontFamily: pixelFont, lineHeight: 1.5,
  textAlign: "center",
} as const;
const button = {
  marginTop: 14, padding: "8px 16px", background: "#6b4a2e", color: "#f6ecd6", border: "3px solid #2a1c1c",
  borderRadius: 4, fontFamily: pixelFont, fontSize: 15, cursor: "pointer",
} as const;

/** "abcdef23" → "ABCD-EF23": uppercase letters/digits, hyphen after the first 4. */
const shapeCode = (s: string) => {
  const c = s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  return c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
};

/** Login before the title. Calls onDone with the player, or null to play without saving. */
export default function Login({ onDone }: { onDone: (p: Player | null) => void }) {
  const [state, setState] = useState<"checking" | "form" | "sending" | "welcome" | "offline">("checking");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; }, [onDone]);

  useEffect(() => {
    let live = true;
    void getMe().then((r) => {
      if (!live) return;
      if (r.data) done.current(r.data); // already logged in: straight to the title
      else setState(r.status === 401 ? "form" : "offline");
    });
    return () => { live = false; };
  }, []);
  useEffect(() => { if (state === "form") input.current?.focus(); }, [state]);

  const submit = async () => {
    if (state !== "form" || !code) return;
    setState("sending");
    setError("");
    const r = await login(code);
    if (r.data) {
      const player = r.data;
      setName(player.name);
      setState("welcome");
      setTimeout(() => done.current(player), 1400);
    } else if (r.status === 401 || r.status === 400) {
      setError("Hmm, that code didn't work. Try again!");
      setState("form");
    } else {
      setState("offline");
    }
  };

  // keyboard on the offline screen: Enter plays without saving
  useEffect(() => {
    if (state !== "offline") return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Enter") done.current(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state]);

  return (
    <main style={{ position: "fixed", inset: 0, background: "#1b2440", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <HouseScene />
      <div style={box}>
        <div style={{ fontSize: 30, fontWeight: "bold", textShadow: "3px 3px 0 #8e1b1f, 5px 5px 0 #2a1c1c", marginBottom: 16 }}>
          A Doodle Christmas
        </div>
        {state === "checking" && <div style={{ opacity: 0.7 }}>Loading…</div>}
        {(state === "form" || state === "sending") && (
          <>
            <div style={{ fontSize: 18, color: "#d9b25c", fontWeight: "bold", marginBottom: 10 }}>Enter your code</div>
            <input
              ref={input} value={code} disabled={state === "sending"} placeholder="ABCD-EF23" spellCheck={false}
              autoComplete="off" aria-label="Login code"
              onChange={(e) => { setCode(shapeCode(e.target.value)); setError(""); }}
              onKeyDown={(e) => { if (e.key === "Enter") void submit(); }}
              style={{
                width: 220, padding: "8px 10px", fontSize: 24, letterSpacing: 3, textAlign: "center", fontFamily: pixelFont,
                background: "#f6ecd6", color: "#2a1c1c", border: "3px solid #6b4a2e", borderRadius: 4, outline: "none",
              }}
            />
            <div style={{ minHeight: 24, marginTop: 8, fontSize: 14, color: "#ff8a7a" }}>{error}</div>
            <div style={{ fontSize: 13, opacity: 0.7 }}>{state === "sending" ? "Checking…" : "Press Enter"}</div>
          </>
        )}
        {state === "welcome" && <div style={{ fontSize: 22, color: "#d9b25c" }}>Welcome, {name}! 🎄</div>}
        {state === "offline" && (
          <>
            <div style={{ fontSize: 16, color: "#ff8a7a" }}>Can&apos;t reach the server right now.</div>
            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 6 }}>You can still play, but your times won&apos;t be saved.</div>
            <button style={button} onClick={() => done.current(null)}>Play without saving (Enter)</button>
          </>
        )}
      </div>
    </main>
  );
}
