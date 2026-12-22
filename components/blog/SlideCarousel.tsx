"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface Slide {
  src: string;
  alt: string;
  caption?: string;
}

/** Swipeable slides, as in an Instagram carousel post, with a description under each slide. */
export function SlideCarousel({ slides }: { slides: Slide[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const items = [...el.children] as HTMLElement[];
        // At the far end the last slide counts as current, even when it cannot reach the left edge.
        if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) return setAt(items.length - 1);
        const start = items[0].offsetLeft;
        let best = 0;
        items.forEach((it, n) => {
          if (Math.abs(it.offsetLeft - start - el.scrollLeft) < Math.abs(items[best].offsetLeft - start - el.scrollLeft)) best = n;
        });
        setAt(best);
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  const go = (n: number) => {
    const el = track.current;
    if (!el) return;
    const items = [...el.children] as HTMLElement[];
    const to = Math.max(0, Math.min(items.length - 1, n));
    el.scrollTo({ left: items[to].offsetLeft - items[0].offsetLeft, behavior: "smooth" });
  };

  return (
    <section className="md-slides" aria-roledescription="carousel" aria-label={`Carousel, ${slides.length} slides`}>
      <ul ref={track} className="md-slides-track" tabIndex={0}>
        {slides.map((s, n) => (
          <li key={n} aria-label={`Slide ${n + 1} of ${slides.length}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.src} alt={s.alt} width={1080} height={1350} loading="lazy" decoding="async" />
            {s.caption && <p>{s.caption}</p>}
          </li>
        ))}
      </ul>
      <div className="md-slides-bar">
        <span className="md-slides-count" aria-live="polite">
          {at + 1} / {slides.length}
        </span>
        <span className="md-slides-dots" aria-hidden="true">
          {slides.map((_, n) => (
            <i key={n} className={n === at ? "on" : ""} />
          ))}
        </span>
        <span className="md-slides-nav">
          <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous slide">
            <ChevronLeft size={18} />
          </button>
          <button type="button" onClick={() => go(at + 1)} disabled={at === slides.length - 1} aria-label="Next slide">
            <ChevronRight size={18} />
          </button>
        </span>
      </div>
    </section>
  );
}
