"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { motion, useMotionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { useLenis } from "lenis/react";
import { levels, profile } from "@/lib/content";

// The navigation is the flight path: one planet per section, and a ship showing how far you have fallen
const stops = [
  { id: "home", label: "Home", level: 1, color: "#f6efe2" },
  { id: "about", label: "About", level: 2, color: "#8fa6c9" },
  { id: "work", label: "Projects", level: 3, color: "#e8b45a" },
  { id: "experience", label: "Experience", level: 4, color: "#c4744a" },
  { id: "skills", label: "Skills", level: 4, color: "#d9c7a0" },
  { id: "dock", label: "Play", level: 4, color: "#4f86c6" },
  { id: "contact", label: "Contact", level: 5, color: "#0b0b10" },
];
const last = stops.length - 1;

// side rail on wide screens, thumb-reach arc on phones
const query = "(max-width: 767px)";
const subscribe = (changed: () => void) => {
  const m = window.matchMedia(query);
  m.addEventListener("change", changed);
  return () => m.removeEventListener("change", changed);
};

export default function Trajectory({ depth }: { depth: MotionValue<number> }) {
  const phone = useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
  const lenis = useLenis();
  const track = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [active, setActive] = useState(0);
  const [moving, setMoving] = useState(false);
  const [radius, setRadius] = useState("1.00");
  const marks = useRef<number[]>([]); // scroll position at which each section is reached
  const t = useMotionValue(0); // 0 at Home, 1 at Contact
  const { scrollY } = useScroll();

  const at = (p: number) => {
    const bend = Math.sin(Math.PI * p) * 28;
    return phone
      ? { x: 28 + (size.w - 56) * p, y: size.h - 28 - bend }
      : { x: size.w - 24 - bend, y: 8 + (size.h - 16) * p };
  };
  const line = () => Array.from({ length: 61 }, (_, i) => at(i / 60)).map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join("");

  // where the ship is, from where the page is
  const place = (y: number) => {
    const m = marks.current;
    if (m.length !== stops.length) return;
    let i = 0;
    while (i < last && y >= m[i + 1]) i++;
    const part = i < last ? Math.max(0, Math.min(1, (y - m[i]) / (m[i + 1] - m[i] || 1))) : 0;
    t.set((i + part) / last);
    setActive(Math.round(i + part));
  };

  useEffect(() => {
    const measure = () => {
      const end = document.documentElement.scrollHeight - window.innerHeight;
      marks.current = stops.map(({ id }, i) => {
        const el = document.getElementById(id);
        if (!el || i === 0) return 0;
        return i === last ? end : Math.min(end, el.getBoundingClientRect().top + window.scrollY);
      });
      place(window.scrollY);
      if (track.current) setSize({ w: track.current.clientWidth, h: track.current.clientHeight });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    if (track.current) observer.observe(track.current);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- place only reads refs and stable setters
  }, [phone]);

  // names show while you move, then get out of the way
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  useMotionValueEvent(scrollY, "change", (y) => {
    place(y);
    setMoving(true);
    clearTimeout(idle.current);
    idle.current = setTimeout(() => setMoving(false), 1100);
  });
  useEffect(() => () => clearTimeout(idle.current), []);
  useMotionValueEvent(depth, "change", (p) => setRadius(Math.max(0, 1 - p).toFixed(2)));

  // slide along the path to scrub through the site
  const press = useRef<number | null>(null);
  const along = (e: PointerEvent) => {
    const box = track.current!.getBoundingClientRect();
    const p = phone ? (e.clientX - box.left - 28) / (box.width - 56) : (e.clientY - box.top - 8) / (box.height - 16);
    return Math.max(0, Math.min(1, p));
  };
  const scrub = (e: PointerEvent<HTMLDivElement>) => {
    if (press.current === null || !e.buttons) return;
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
      // a small wobble is still a tap on a planet
      if (Math.abs((phone ? e.clientX : e.clientY) - press.current) < 8) return;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const s = along(e) * last;
    const i = Math.min(last - 1, Math.floor(s));
    const y = marks.current[i] + (marks.current[i + 1] - marks.current[i]) * (s - i);
    if (lenis) lenis.scrollTo(y, { immediate: true });
    else window.scrollTo(0, y);
  };

  const x = useTransform(t, (p) => at(p).x);
  const y = useTransform(t, (p) => at(p).y);
  const rotate = useTransform(t, (p) => {
    const a = at(Math.max(0, p - 0.01));
    const b = at(Math.min(1, p + 0.01));
    return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  });
  const stop = stops[active];
  const here = at(active / last);

  return (
    <header>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 h-20 bg-linear-to-b from-bg to-transparent" />
      <a href="#home" aria-label={profile.name} className="fixed left-5 top-5 z-50 font-display text-base font-medium md:left-8">
        Asad<span className="text-accent">.</span>
      </a>
      <a href={profile.resume} target="_blank" rel="noreferrer" className="fixed right-5 top-4 z-50 rounded-full border border-accent bg-bg/80 px-4 py-1.5 text-sm text-accent hover:bg-accent hover:text-bg md:right-8">
        Resume
      </a>

      {/* phones: a solid fade, so page text never runs through the arc */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-36 bg-linear-to-t from-bg from-60% to-transparent md:hidden" />

      <nav aria-label="Sections" className="fixed inset-x-0 bottom-0 z-50 h-24 md:inset-x-auto md:bottom-20 md:right-1 md:top-24 md:h-auto md:w-16">
        <div ref={track} onPointerDown={(e) => (press.current = phone ? e.clientX : e.clientY)} onPointerMove={scrub} onPointerUp={() => (press.current = null)} className="relative size-full touch-none select-none">
          {size.w > 0 && (
            <>
              <svg width={size.w} height={size.h} className="absolute inset-0 overflow-visible" fill="none" aria-hidden="true">
                <path d={line()} stroke="var(--color-ink)" strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="3 6" />
                <motion.path d={line()} stroke="var(--color-accent)" strokeWidth="2.5" style={{ pathLength: t }} />
              </svg>

              <ul>
                {stops.map((s, i) => {
                  const p = at(i / last);
                  return (
                    <li key={s.id}>
                      {/* Journey.tsx scrolls to #links; Flight.tsx turns the playground link into a launch */}
                      <a
                        href={s.id === "dock" ? "/playground" : `#${s.id}`}
                        draggable={false}
                        aria-label={s.label}
                        aria-current={active === i ? "location" : undefined}
                        className="group absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
                        style={{ left: p.x, top: p.y }}
                      >
                        <span
                          className={`block rounded-full transition-transform group-hover:scale-150 ${active === i ? "size-5 ring-4 ring-accent/30" : "size-3"} ${i === last ? "border-[3px] border-accent" : ""}`}
                          style={{ background: s.color }}
                        />
                        {s.id === "experience" && <span className="absolute h-1.5 w-6 -rotate-20 rounded-[50%] border border-ink/70" />}
                        <span className="pointer-events-none absolute hidden whitespace-nowrap rounded-full border border-accent/40 bg-bg px-3 py-1 text-xs md:right-full md:mr-1 md:group-hover:block md:group-focus-visible:block">
                          {s.label}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>

              <motion.svg aria-hidden="true" width="40" height="14" viewBox="-24 -7 40 14" style={{ x, y, rotate }} className="pointer-events-none absolute -left-5 -top-[7px] overflow-visible">
                <path d="M-24 0L-11 -4V4Z" fill="#ff8a2a" />
                <path d="M14 0L3 -6H-11V6H3Z" fill="#f4efe6" />
                <path d="M-6 -6L-12 -11V-4ZM-6 6L-12 11V4Z" fill="#ffad5c" />
              </motion.svg>

              <div
                aria-hidden="true"
                className={`pointer-events-none absolute whitespace-nowrap rounded-full border border-accent/40 bg-bg/95 px-4 py-1.5 text-sm tabular-nums transition-opacity duration-300 ${moving ? "opacity-100" : "opacity-0"}`}
                style={phone ? { left: "50%", bottom: "100%", translate: "-50% 0" } : { right: size.w - here.x + 20, top: here.y, translate: "0 -50%" }}
              >
                <span className="font-display font-medium">{stop.label}</span>
                <span className="ml-2 text-xs text-muted">
                  <span className="text-accent">Level {stop.level}</span> {levels[stop.level - 1]?.name}, r = {radius} rs
                </span>
              </div>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
