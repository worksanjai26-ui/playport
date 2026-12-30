"use client";

import { useEffect, useState } from "react";
import { homeHeadline } from "@/lib/home-headline";

/** Home's headline, with a clock that keeps time while you look at it. */
export function LiveHeadline({ initial }: { initial: string }) {
  const [text, setText] = useState(initial);
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      setText(homeHeadline());
      // Again just after the minute changes.
      timer = window.setTimeout(tick, 60_050 - (Date.now() % 60_000));
    };
    timer = window.setTimeout(tick, 0);
    const back = () => {
      if (document.visibilityState !== "visible") return;
      window.clearTimeout(timer);
      tick();
    };
    document.addEventListener("visibilitychange", back);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, []);
  return <>{text}</>;
}
