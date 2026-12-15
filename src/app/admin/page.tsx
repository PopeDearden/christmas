"use client";

// /admin — Taylor's management screen: players, codes, gift links, best times.
import { useCallback, useEffect, useState } from "react";

type Player = {
  id: number; name: string; code: string; giftUrl: string | null; isAdmin: boolean; createdAt: string; peaDone: boolean;
  bestTimes: { level: number; ms: number }[];
};
type Me = { name: string; isAdmin: boolean };

const font = "ui-monospace, 'SF Mono', Menlo, monospace";
const gold = "#d9b25c";
const panel = {
  padding: "24px 30px", background: "rgba(30, 20, 16, 0.94)", border: "4px solid #2a1c1c",
  boxShadow: "inset 0 0 0 3px #6b4a2e", borderRadius: 6, color: "#f6ecd6", fontFamily: font, lineHeight: 1.5,
} as const;
const btn = {
  fontFamily: font, fontSize: 13, padding: "4px 10px", background: "#6b4a2e", color: "#f6ecd6",
  border: "2px solid #2a1c1c", borderRadius: 4, cursor: "pointer",
} as const;
const input = {
  fontFamily: font, fontSize: 13, padding: "4px 6px", background: "#1c130f", color: "#f6ecd6",
  border: "2px solid #6b4a2e", borderRadius: 4,
} as const;
const cell = { padding: "6px 8px", borderBottom: "1px solid #4a3324", verticalAlign: "middle" } as const;

const fmt = (ms: number) => {
  const s = ms / 1000, m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(1).padStart(4, "0")}`;
};

async function api<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method, headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
  return data as T;
}

export default function AdminPage() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  useEffect(() => {
    api<Me>("/api/me").then(setMe, () => setMe(null));
  }, []);

  return (
    <main style={{ minHeight: "100vh", background: "#120c09", padding: 30, fontFamily: font, color: "#f6ecd6" }}>
      {me === undefined ? null : me === null ? (
        <Login onLogin={setMe} />
      ) : !me.isAdmin ? (
        <div style={{ ...panel, maxWidth: 420, margin: "15vh auto", textAlign: "center" }}>
          <h2 style={{ color: gold, marginTop: 0 }}>Taylor only 🔒</h2>
          <p>You&apos;re logged in as {me.name}.</p>
          <LogoutButton onDone={() => setMe(null)} />
        </div>
      ) : (
        <Manager me={me} onLogout={() => setMe(null)} />
      )}
    </main>
  );
}

function Login({ onLogin }: { onLogin: (m: Me) => void }) {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try { onLogin(await api<Me>("/api/login", "POST", { code })); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} style={{ ...panel, maxWidth: 420, margin: "15vh auto", textAlign: "center" }}>
      <h2 style={{ color: gold, marginTop: 0 }}>🎄 Admin</h2>
      <p>Enter your code</p>
      <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX" autoFocus
        style={{ ...input, fontSize: 20, width: 180, textAlign: "center", textTransform: "uppercase" }} />
      <div style={{ marginTop: 14 }}><button style={btn} disabled={busy}>{busy ? "…" : "Log in"}</button></div>
      {err && <p style={{ color: "#ff9a8a" }}>{err}</p>}
    </form>
  );
}

function LogoutButton({ onDone }: { onDone: () => void }) {
  return <button style={btn} onClick={async () => { await api("/api/logout", "POST"); onDone(); }}>Log out</button>;
}

function Manager({ me, onLogout }: { me: Me; onLogout: () => void }) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [msg, setMsg] = useState("");
  const load = useCallback(() => {
    api<{ players: Player[] }>("/api/admin/players").then((d) => setPlayers(d.players), (e) => setMsg(e.message));
  }, []);
  useEffect(load, [load]);

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    try { await fn(); if (ok) setMsg(ok); load(); } catch (e) { setMsg((e as Error).message); }
  };

  return (
    <div style={{ ...panel, maxWidth: 1300, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ color: gold, margin: 0 }}>🎄 A Doodle Christmas — Admin</h2>
        <span>{me.name} &nbsp;<LogoutButton onDone={onLogout} /></span>
      </div>
      {msg && <p style={{ color: gold }}>{msg}</p>}
      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 16, fontSize: 13 }}>
        <thead>
          <tr style={{ color: gold, textAlign: "left" }}>
            <th style={cell}>Name</th><th style={cell}>Code</th><th style={cell}>Gift URL</th><th style={cell}>Snack Thief</th>
            {[1, 2, 3, 4, 5, 6].map((l) => <th key={l} style={cell}>L{l}</th>)}
            <th style={cell}></th>
          </tr>
        </thead>
        <tbody>
          {players.map((p) => <Row key={`${p.id}:${p.giftUrl}`} p={p} isMe={p.name === me.name} run={run} setMsg={setMsg} />)}
        </tbody>
      </table>
      <AddPlayer run={run} />
    </div>
  );
}

function Row({ p, isMe, run, setMsg }: {
  p: Player; isMe: boolean; run: (fn: () => Promise<unknown>, ok?: string) => Promise<void>; setMsg: (s: string) => void;
}) {
  const [gift, setGift] = useState(p.giftUrl ?? "");
  const dirty = gift !== (p.giftUrl ?? "");
  return (
    <tr>
      <td style={cell}>{p.name}{p.isAdmin && " 👑"}</td>
      <td style={cell}>
        <span title="Click to copy" style={{ cursor: "pointer", color: gold }}
          onClick={() => navigator.clipboard.writeText(p.code).then(() => setMsg(`Copied ${p.name}'s code`))}>
          {p.code}
        </span>
      </td>
      <td style={cell}>
        <input style={{ ...input, width: 260 }} value={gift} placeholder="https://…" onChange={(e) => setGift(e.target.value)} />
        {" "}
        <button style={{ ...btn, opacity: dirty ? 1 : 0.4 }} disabled={!dirty}
          onClick={() => run(() => api(`/api/admin/players/${p.id}`, "PATCH", { giftUrl: gift }), `Saved ${p.name}'s gift`)}>
          Save
        </button>
      </td>
      <td style={{ ...cell, whiteSpace: "nowrap" }}>
        {p.peaDone ? "🔓 unlocked" : "🔒 locked"}{" "}
        <button style={btn} onClick={() => run(() => api(`/api/admin/players/${p.id}`, "PATCH", { peaDone: !p.peaDone }),
          `${p.peaDone ? "Locked" : "Unlocked"} Snack Thief for ${p.name}`)}>
          {p.peaDone ? "Lock" : "Unlock"}
        </button>
      </td>
      {[1, 2, 3, 4, 5, 6].map((l) => {
        const t = p.bestTimes.find((b) => b.level === l);
        return <td key={l} style={cell}>{t ? fmt(t.ms) : "—"}</td>;
      })}
      <td style={{ ...cell, whiteSpace: "nowrap" }}>
        <button style={btn} onClick={() => confirm(`Give ${p.name} a new code? The old one stops working.`) &&
          run(() => api(`/api/admin/players/${p.id}`, "PATCH", { regenerateCode: true }), `New code for ${p.name}`)}>
          New code
        </button>{" "}
        <button style={btn} disabled={!p.bestTimes.length} onClick={() => confirm(`Clear all of ${p.name}'s times?`) &&
          run(() => api(`/api/admin/times?playerId=${p.id}`, "DELETE"), `Cleared ${p.name}'s times`)}>
          Clear times
        </button>{" "}
        {!isMe && (
          <button style={{ ...btn, background: "#7a2e24" }} onClick={() => confirm(`Delete ${p.name} and all their times?`) &&
            run(() => api(`/api/admin/players/${p.id}`, "DELETE"), `Deleted ${p.name}`)}>
            Delete
          </button>
        )}
      </td>
    </tr>
  );
}

function AddPlayer({ run }: { run: (fn: () => Promise<unknown>, ok?: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const [gift, setGift] = useState("");
  return (
    <form style={{ marginTop: 20 }} onSubmit={(e) => {
      e.preventDefault();
      run(async () => { await api("/api/admin/players", "POST", { name, giftUrl: gift }); setName(""); setGift(""); }, `Added ${name}`);
    }}>
      <h3 style={{ color: gold, margin: "0 0 8px" }}>Add player</h3>
      <input style={input} value={name} maxLength={40} placeholder="Name" onChange={(e) => setName(e.target.value)} />{" "}
      <input style={{ ...input, width: 300 }} value={gift} placeholder="Gift URL (optional)" onChange={(e) => setGift(e.target.value)} />{" "}
      <button style={btn} disabled={!name.trim()}>Add</button>
    </form>
  );
}
