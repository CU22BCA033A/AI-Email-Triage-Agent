"use client";

import { useEffect, useRef } from "react";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";

export function AnimatedCounter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(0);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) {
      if (ref.current) ref.current.textContent = value.toLocaleString();
      return;
    }

    const controls = animate(motionValue, value, {
      duration: 0.6,
      ease: "easeOut",
      onUpdate(latest) {
        if (ref.current) {
          ref.current.textContent = Math.round(latest).toLocaleString();
        }
      },
    });
    return () => controls.stop();
  }, [value, motionValue, shouldReduceMotion]);

  return <span ref={ref}>0</span>;
}
