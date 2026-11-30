"use client";

import { useEffect, useState } from "react";

export function Countdown({ to }: { to: string }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return <div className="h-16" />;
  const diff = Math.max(0, target - now);
  if (diff === 0) return <p className="text-3xl font-semibold">We&apos;re live! 🚀</p>;
  const parts = [
    [Math.floor(diff / 86400000), "days"],
    [Math.floor((diff / 3600000) % 24), "hours"],
    [Math.floor((diff / 60000) % 60), "min"],
    [Math.floor((diff / 1000) % 60), "sec"],
  ] as const;
  return (
    <div className="flex gap-5">
      {parts.map(([n, l]) => (
        <div key={l}>
          <p className="text-4xl font-semibold tabular-nums">{String(n).padStart(2, "0")}</p>
          <p className="text-xs uppercase tracking-wider text-white/60">{l}</p>
        </div>
      ))}
    </div>
  );
}
