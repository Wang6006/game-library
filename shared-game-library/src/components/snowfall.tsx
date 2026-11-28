"use client";

import * as React from "react";

type Flake = {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  drift: number;
  glyph: string;
};

const GLYPHS = ["❄", "❅", "❆", "✻"];

/** Gentle decorative snowfall. Generated after mount to avoid hydration mismatches. */
export function Snowfall({ count = 36 }: { count?: number }) {
  const [flakes, setFlakes] = React.useState<Flake[]>([]);

  React.useEffect(() => {
    setFlakes(
      Array.from({ length: count }).map((_, id) => ({
        id,
        left: Math.random() * 100,
        size: 10 + Math.random() * 16,
        duration: 12 + Math.random() * 14,
        delay: -Math.random() * 26,
        opacity: 0.35 + Math.random() * 0.5,
        drift: (Math.random() - 0.5) * 80,
        glyph: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
      })),
    );
  }, [count]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="snowflake"
          style={
            {
              left: `${flake.left}%`,
              fontSize: `${flake.size}px`,
              opacity: flake.opacity,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
              "--drift": `${flake.drift}px`,
            } as React.CSSProperties
          }
        >
          {flake.glyph}
        </span>
      ))}
    </div>
  );
}
