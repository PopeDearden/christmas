"use client";

import { useState } from "react";
import Game from "@/game/Game";
import Intro from "@/game/Intro";

export default function Home() {
  const [started, setStarted] = useState(false);
  return <main>{started ? <Game /> : <Intro onStart={() => setStarted(true)} />}</main>;
}
