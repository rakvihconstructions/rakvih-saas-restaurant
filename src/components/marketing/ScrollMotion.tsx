"use client";

import React, { useEffect, useRef, useState } from "react";

/**
 * Top hairline scroll progress bar in DinePulse Leaf-Green -> Warm-Gold gradient
 */
export function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      setProgress(pct);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-50 h-[3.5px] bg-transparent pointer-events-none"
    >
      <div
        className="h-full bg-gradient-to-r from-[#2E9240] via-[#43B856] to-[#F5B025] shadow-[0_0_16px_rgba(46,146,64,0.65)] transition-[width] duration-75 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

/**
 * Spring-eased ScrollReveal with blur-to-sharp + directional glide
 */
interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  direction?: "up" | "down" | "left" | "right" | "scale";
  delay?: number;
  distance?: number;
  once?: boolean;
}

export function ScrollReveal({
  children,
  className = "",
  direction = "up",
  delay = 0,
  distance = 44,
  once = true,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          if (once) observer.unobserve(el);
        } else if (!once) {
          setVisible(false);
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [once]);

  const hiddenTransform = (() => {
    switch (direction) {
      case "up":
        return `translate3d(0, ${distance}px, 0) scale(0.96)`;
      case "down":
        return `translate3d(0, -${distance}px, 0) scale(0.96)`;
      case "left":
        return `translate3d(${distance}px, 0, 0) scale(0.96)`;
      case "right":
        return `translate3d(-${distance}px, 0, 0) scale(0.96)`;
      case "scale":
        return "translate3d(0, 24px, 0) scale(0.88)";
    }
  })();

  return (
    <div
      ref={ref}
      className={`motion-reduce:!opacity-100 motion-reduce:!transform-none motion-reduce:!filter-none motion-reduce:!transition-none ${className}`}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translate3d(0, 0, 0) scale(1)" : hiddenTransform,
        filter: visible ? "blur(0px)" : "blur(8px)",
        transition: `opacity 0.85s cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms, transform 0.95s cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms, filter 0.78s cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`,
        willChange: "transform, opacity, filter",
      }}
    >
      {children}
    </div>
  );
}

/**
 * Scroll-linked 3D perspective showcase — tilts cleanly into crisp focus as it scrolls into center
 */
interface ScrollTiltShowcaseProps {
  children: React.ReactNode;
  className?: string;
}

export function ScrollTiltShowcase({ children, className = "" }: ScrollTiltShowcaseProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [style, setStyle] = useState({ rotateX: 12, scale: 0.91, translateY: 28 });

  useEffect(() => {
    let rafId = 0;

    const compute = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const raw = (vh - rect.top) / (vh * 0.68);
      const t = Math.min(1, Math.max(0, raw));
      const eased = 1 - Math.pow(1 - t, 3);
      setStyle({
        rotateX: Number(((1 - eased) * 14).toFixed(2)),
        scale: Number((0.9 + eased * 0.1).toFixed(4)),
        translateY: Number(((1 - eased) * 34).toFixed(1)),
      });
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(compute);
    };

    compute();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={ref} className={className} style={{ perspective: "1300px" }}>
      <div
        style={{
          transform: `translate3d(0, ${style.translateY}px, 0) rotateX(${style.rotateX}deg) scale(${style.scale})`,
          transformOrigin: "center top",
          willChange: "transform",
          transition: "transform 90ms linear",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Interactive 3D Mouse-Tracking + Scroll-Driven Perspective Stage
 */
interface MouseTiltStageProps {
  children: (tilt: { rx: number; ry: number; scrollProgress: number }) => React.ReactNode;
  className?: string;
  intensity?: number;
}

export function MouseTiltStage({
  children,
  className = "",
  intensity = 8,
}: MouseTiltStageProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [scrollProgress, setScrollProgress] = useState(0.5);

  useEffect(() => {
    let rafId = 0;
    const updateScroll = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const raw = (vh - rect.top) / (vh + rect.height);
      setScrollProgress(Math.min(1, Math.max(0, raw)));
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * intensity).toFixed(2)),
      ry: Number((nx * intensity).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={className}
      style={{ perspective: "1500px" }}
    >
      {children({ rx: tilt.rx, ry: tilt.ry, scrollProgress })}
    </div>
  );
}

/**
 * Interactive cursor-following pastel spotlight card
 */
interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
}

export function SpotlightCard({ children, className = "" }: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState({ x: 50, y: 50, active: false });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${pos.x}% ${pos.y}%, rgba(67, 184, 86, 0.14), rgba(245, 176, 37, 0.05) 45%, transparent 72%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/**
 * Scroll-driven opposing horizontal motion track
 */
interface ScrollParallaxTrackProps {
  items: string[];
  direction?: 1 | -1;
  className?: string;
  dark?: boolean;
}

export function ScrollParallaxTrack({
  items,
  direction = 1,
  className = "",
  dark = false,
}: ScrollParallaxTrackProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shift, setShift] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerOffset = rect.top - window.innerHeight * 0.5;
      setShift(Number((centerOffset * 0.12 * direction).toFixed(1)));
    };
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [direction]);

  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      <div
        className="flex items-center gap-3 w-max will-change-transform"
        style={{ transform: `translate3d(${shift}px, 0, 0)` }}
      >
        {[...items, ...items, ...items].map((label, idx) => (
          <span
            key={`${label}-${idx}`}
            className={
              dark
                ? "inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.06] border border-emerald-300/20 text-xs font-bold text-emerald-50/95 backdrop-blur-sm whitespace-nowrap"
                : "px-4 py-2 rounded-full bg-white border border-[#DCECC9] text-xs font-extrabold text-[#1F4A2E] shadow-sm whitespace-nowrap"
            }
          >
            {dark && <span className="w-1.5 h-1.5 rounded-full bg-[#F8C146] shrink-0" />}
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Subtle continuous scroll-driven vertical parallax layer
 */
interface ParallaxLayerProps {
  children: React.ReactNode;
  speed?: number;
  className?: string;
}

export function ParallaxLayer({ children, speed = 0.16, className = "" }: ParallaxLayerProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerDiff = rect.top + rect.height / 2 - window.innerHeight / 2;
      const clamped = Math.max(-60, Math.min(60, centerDiff * speed));
      setOffset(Number(clamped.toFixed(1)));
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [speed]);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        transform: `translate3d(0, ${offset}px, 0)`,
        willChange: "transform",
      }}
    >
      {children}
    </div>
  );
}

/**
 * Animated count-up metric triggered on scroll into view
 */
interface AnimatedCounterProps {
  end: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
}

export function AnimatedCounter({
  end,
  decimals = 0,
  prefix = "",
  suffix = "",
  durationMs = 1300,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [value, setValue] = useState(0);
  const startedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !startedRef.current) {
          startedRef.current = true;
          const start = performance.now();
          const tick = (now: number) => {
            const elapsed = now - start;
            const t = Math.min(1, elapsed / durationMs);
            const eased = 1 - Math.pow(1 - t, 3);
            setValue(end * eased);
            if (t < 1) requestAnimationFrame(tick);
            else setValue(end);
          };
          requestAnimationFrame(tick);
          observer.unobserve(el);
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [end, durationMs]);

  const formatted =
    decimals > 0 ? value.toFixed(decimals) : Math.round(value).toLocaleString("en-IN");

  return (
    <span ref={ref}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Editorial Image Reveal Frame with scroll-triggered mask glide + subtle parallax depth
 */
interface ImageRevealFrameProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  delay?: number;
  parallax?: boolean;
  children?: React.ReactNode;
}

export function ImageRevealFrame({
  src,
  alt,
  className = "",
  imgClassName = "",
  delay = 0,
  parallax = true,
  children,
}: ImageRevealFrameProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [parallaxY, setParallaxY] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!parallax) return;
    let rafId = 0;

    const compute = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerDiff = rect.top + rect.height / 2 - window.innerHeight / 2;
      const clamped = Math.max(-24, Math.min(24, centerDiff * 0.05));
      setParallaxY(Number(clamped.toFixed(1)));
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(compute);
    };

    compute();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [parallax]);

  return (
    <div
      ref={ref}
      className={`relative overflow-hidden ${className}`}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translate3d(0, 0, 0) scale(1)" : "translate3d(0, 24px, 0) scale(0.97)",
        transition: `opacity 0.75s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
      }}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={`w-full h-full ${
          imgClassName.includes("object-") ? "" : "object-cover"
        } transition-transform duration-700 ease-out ${imgClassName}`}
        style={
          parallax
            ? {
                transform: `translate3d(0, ${parallaxY}px, 0) scale(1.09)`,
              }
            : undefined
        }
      />
      {children}
    </div>
  );
}
