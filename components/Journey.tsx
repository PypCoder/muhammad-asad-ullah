"use client";

import { useCallback, useEffect, useState } from "react";
import { useLenis } from "lenis/react";
import { useMotionValue, useScroll } from "motion/react";
import BlackHole from "./BlackHole";
import Fall from "./Fall";
import Trajectory from "./Trajectory";

export default function Journey({ children }: { children: React.ReactNode }) {
  const [crossed, setCrossed] = useState(false);
  const fall = useMotionValue(0);
  const { scrollYProgress: depth } = useScroll();
  const lenis = useLenis();

  // Removing the outside world is what makes the horizon one-way
  const cross = useCallback(() => {
    setCrossed(true);
    requestAnimationFrame(() => {
      lenis?.resize();
      lenis?.scrollTo(0, { immediate: true, force: true });
      window.scrollTo(0, 0);
    });
  }, [lenis]);

  useEffect(() => {
    history.scrollRestoration = "manual";
    // arriving from the ship, or from an old /#section link, goes straight inside
    const t = setTimeout(() => {
      const id = sessionStorage.getItem("jump") ?? window.location.hash.slice(1);
      sessionStorage.removeItem("jump");
      if (!id) return;
      history.replaceState(history.state, "", window.location.pathname);
      setCrossed(true);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    });
    return () => clearTimeout(t);
  }, []);

  // in-page links scroll without writing #section into the address bar
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.('a[href^="#"]');
      const target = link && document.getElementById(link.getAttribute("href")!.slice(1));
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target);
      else target.scrollIntoView({ behavior: "smooth" });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [lenis]);

  return (
    <>
      <BlackHole fall={fall} depth={depth} inside={crossed} />
      {/* faded out while the loading screen reveals the black hole */}
      <div className="page">
        {crossed ? <Trajectory depth={depth} /> : <Fall fall={fall} onCross={cross} />}
        {/* room for the flight path: below on phones, to the right on mid-size screens */}
        <main className={crossed ? "max-md:pb-24 md:max-xl:pr-14" : undefined}>{children}</main>
      </div>
    </>
  );
}
