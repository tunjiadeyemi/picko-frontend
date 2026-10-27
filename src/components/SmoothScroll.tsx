"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect } from "react";

/**
 * App-wide Lenis smooth scrolling on desktop.
 * Skips mobile (native scroll) and prefers-reduced-motion.
 */
export function SmoothScroll() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = window.matchMedia("(max-width: 767px)");

    let lenis: Lenis | null = null;
    let rafId = 0;

    const teardown = () => {
      cancelAnimationFrame(rafId);
      rafId = 0;
      lenis?.destroy();
      lenis = null;
    };

    const setup = () => {
      teardown();
      if (reduce.matches || mobile.matches) return;

      lenis = new Lenis({
        duration: 1.15,
        smoothWheel: true,
        touchMultiplier: 1.1,
      });

      const raf = (time: number) => {
        lenis?.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    };

    setup();
    reduce.addEventListener("change", setup);
    mobile.addEventListener("change", setup);

    return () => {
      reduce.removeEventListener("change", setup);
      mobile.removeEventListener("change", setup);
      teardown();
    };
  }, []);

  return null;
}
