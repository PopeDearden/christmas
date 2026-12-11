import Game from "@/game/Game";

export default function Home() {
  return (
    <main style={{ minHeight: "100vh", background: "#0f2419", color: "#fff" }}>
      <p style={{ textAlign: "center", padding: "16px 0 8px", margin: 0, fontFamily: "sans-serif" }}>
        Use arrow keys or WASD to walk around
      </p>
      <Game />
    </main>
  );
}
