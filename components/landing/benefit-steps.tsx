"use client";

import { useEffect, useState } from "react";

const LABELS = ["Visit", "Shop", "Order"] as const;

export function BenefitSteps() {
  const [active, setActive] = useState(1);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;
    const timer = window.setInterval(() => {
      setActive((value) => (value + 1) % LABELS.length);
    }, 1600);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="land-benefit-steps" aria-hidden="true">
      {LABELS.map((label, index) => (
        <span key={label} className={index === active ? "is-on" : ""}>
          {label}
        </span>
      ))}
    </div>
  );
}
