"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { useEffect, useRef, useState, type MouseEvent } from "react";

const SPRING_MOUSE = {
  stiffness: 200,
  damping: 15,
  mass: 0.3,
} as const;

const SPRING_PRESS = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const;

function useHoverCapable() {
  const [canHover, setCanHover] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setCanHover(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  return canHover;
}

export default function MagneticResumeButton({
  strength = 0.25,
  pressScale = 0.97,
}: {
  strength?: number;
  pressScale?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const canHover = useHoverCapable();
  const enabled = !reduce && canHover;

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, SPRING_MOUSE);
  const sy = useSpring(y, SPRING_MOUSE);

  const onMove = (event: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !enabled) return;
    const rect = el.getBoundingClientRect();
    x.set((event.clientX - rect.left - rect.width / 2) * strength);
    y.set((event.clientY - rect.top - rect.height / 2) * strength);
  };

  const onLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      data-scroll-reveal
      style={{ x: sx, y: sy, transitionDelay: "420ms" }}
      className="about-support-reveal mt-7 inline-block"
    >
      <motion.a
        href="/resume.pdf"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open resume PDF in a new tab"
        whileTap={reduce ? undefined : { scale: pressScale }}
        transition={SPRING_PRESS}
        className="
          group
          relative
          inline-flex
          min-h-[58px]
          select-none
          items-center
          gap-5
          rounded-full
          border
          border-black/80
          bg-[#F8DB6A]
          py-2
          pl-6
          pr-2
          transition-colors
          duration-200
          focus-visible:outline
          focus-visible:outline-2
          focus-visible:outline-offset-4
          focus-visible:outline-black
        "
      >
        <span className="flex flex-col items-start leading-none">
          <span className="font-[family-name:var(--font-inter)] text-[16px] font-bold tracking-[-0.3px] text-black">
            Resume
          </span>
          <span className="mt-1.5 font-[family-name:var(--font-inter)] text-[9px] font-semibold uppercase tracking-[0.14em] text-black/65">
            PDF
          </span>
        </span>
        <span className="flex size-10 items-center justify-center rounded-full bg-black text-[#F8DB6A] transition-transform duration-200 group-hover:rotate-45">
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-4"
            fill="none"
          >
            <path
              d="M9 2h5v5M14 2 7 9M12 9v4a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </motion.a>
    </motion.div>
  );
}
