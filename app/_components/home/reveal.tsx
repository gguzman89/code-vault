"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Landing section that fades in the first time it enters the viewport.
export function Reveal({
  className = "",
  "aria-hidden": ariaHidden,
  children,
}: {
  className?: string;
  "aria-hidden"?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      className={`${className} reveal${visible ? " in" : ""}`}
      aria-hidden={ariaHidden}
    >
      {children}
    </section>
  );
}
