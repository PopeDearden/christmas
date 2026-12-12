"use client";

import { useEffect, useState } from "react";
import Game from "@/game/Game";
import Intro from "@/game/Intro";

export default function Home() {
  const [started, setStarted] = useState(false);
  useEffect(() => {
    // dev only: a ?at= / ?floor= link (for checking a room) skips the intro
    if (process.env.NODE_ENV !== "production" && /[?&](at|floor)=/.test(window.location.search)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStarted(true);
    }
  }, []);
  return <main>{started ? <Game /> : <Intro onStart={() => setStarted(true)} />}</main>;
}
