"use client";

import { useState } from "react";
import VariableProximity from "./VariableProximity";

// Heading letters grow heavier and warmer as the pointer pulls near.
// Phones have no pointer to follow, so there a slow wave passes through instead.
export default function Gravity({ text }: { text: string }) {
  const [touch] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  return (
    <VariableProximity
      label={text}
      fromFontVariationSettings="'wght' 400"
      toFontVariationSettings="'wght' 700"
      toColor="var(--color-accent)"
      radius={150}
      falloff="gaussian"
      lift={0.06}
      scale={1.08}
      idleWave={touch}
    />
  );
}
