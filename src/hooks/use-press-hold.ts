"use client";

import { useRef, useState } from "react";

/**
 * Long press (touch) / right click (mouse) / context-menu key (keyboard).
 * Returns props for the pressable element and whether it is being held.
 * A tap that turned into a hold does not also fire the click.
 */
export function usePressHold(onHold: () => void, delay = 480) {
  const timer = useRef<number | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  const [holding, setHolding] = useState(false);

  function clear() {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    start.current = null;
    setHolding(false);
  }

  function fire() {
    fired.current = true;
    clear();
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(12);
    onHold();
  }

  return {
    holding,
    bind: {
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button !== 0) return;
        fired.current = false;
        start.current = { x: e.clientX, y: e.clientY };
        setHolding(true);
        timer.current = window.setTimeout(fire, delay);
      },
      onPointerMove: (e: React.PointerEvent) => {
        if (!start.current) return;
        if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 8) clear();
      },
      onPointerUp: clear,
      onPointerLeave: clear,
      onPointerCancel: clear,
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault();
        if (!fired.current) fire();
      },
      onClickCapture: (e: React.MouseEvent) => {
        if (fired.current) {
          e.preventDefault();
          e.stopPropagation();
          fired.current = false;
        }
      },
    },
  };
}
