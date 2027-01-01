"use client";

import { useRef, useState } from "react";

export function SwipeToDelete({ children, onDelete }: { children: React.ReactNode; onDelete: () => void }) {
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef({ x: 0, y: 0, base: 0, axis: "" as "" | "x" | "y" });
  const reveal = 88;

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    start.current = { x: event.clientX, y: event.clientY, base: x, axis: "" };
    setDragging(true);
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;
    if (!start.current.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      start.current.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (start.current.axis === "x") {
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* A real pointer can be captured. A synthetic one cannot. */
        }
      }
    }
    if (start.current.axis !== "x") return;
    setX(Math.min(0, Math.max(-168, start.current.base + dx)));
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    setDragging(false);
    if (start.current.axis !== "x") return;
    const next = Math.min(0, Math.max(-168, start.current.base + (event.clientX - start.current.x)));
    if (next <= -120) {
      onDelete();
      return;
    }
    setX(next <= -36 ? -reveal : 0);
  }

  return (
    <div className="sf-swipe">
      <button type="button" className="sf-swipe-delete" tabIndex={x < 0 ? 0 : -1} aria-hidden={x >= 0} onClick={onDelete}>
        Delete
      </button>
      <div
        className={`sf-swipe-card${dragging ? " is-dragging" : ""}`}
        style={{ transform: `translateX(${x}px)` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(event) => {
          if (start.current.axis === "x") {
            event.preventDefault();
            event.stopPropagation();
            start.current.axis = "";
            return;
          }
          const target = event.target;
          if (target instanceof Element && target.closest("button, a, input")) return;
          if (x < 0) {
            event.preventDefault();
            event.stopPropagation();
            setX(0);
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
