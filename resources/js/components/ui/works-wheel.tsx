'use client';

// A portfolio index built as a wheel you turn.
//
// At rest the work sits in a ring around a title, each card tangent to the
// circle. The first notch of scroll blows the ring open into a vertical drum:
// the card at the front lies flat and full size, the ones above and below
// rotate away into hard perspective and run off the top and bottom of the
// frame. Keep turning and the drum carries the next piece round to the front.
//
// The whole thing is one number - `turn` - read by a single rAF pass that writes
// transforms straight to the DOM. 0 is the ring, 1 is the drum with item 0 at
// the front, and every whole number after that is one more item turned past.
import { Link } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import * as React from 'react';

import { cn } from '@/lib/utils';

export interface WorksWheelItem {
  /** Project name. Shown beside the front card and in the index. */
  title: string;
  /** Cover art. Any src an <img> takes. Falls back to editorial cover when omitted. */
  image?: string | null;
  /** Where the card links to. Omit for a wheel that only browses. */
  href?: string;
  /** Optional category eyebrow rendered on typographic fallback covers. */
  category?: string;
  /** Optional tech stack list rendered on typographic fallback covers. */
  stacks?: string[];
}

export interface WorksWheelProps extends Omit<
  React.ComponentPropsWithoutRef<'section'>,
  'children'
> {
  items: WorksWheelItem[];
  /** Sits in the middle of the ring. @default "Works '26" */
  label?: string;
  /** Label on the card's hover affordance. Omit to drop it. @default "View" */
  action?: string;
}

const CARD_H = 0.35;
const CARD_MAX_W = 0.34;
const CARD_RATIO = 1.45;
const STEP = 40;
const DRUM = 2.22;
const LENS = 2.7;
const RING_R = 0.96;
const BOW = 1.82;
const TITLE = 0.124;
const INDEX = 0.04;
const CULL = 1.6;

const WHEEL_UNITS = 900;
const DRAG_UNITS = 420;
const SETTLE = 140;
const EASE = 0.12;

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rad = (deg: number) => (deg * Math.PI) / 180;
const bowAt = (drumDeg: number, bow: number) =>
  -bow * (1 - Math.cos(rad(drumDeg)));

const isExternalUrl = (href: string): boolean =>
  href.startsWith('http://') ||
  href.startsWith('https://') ||
  href.startsWith('mailto:') ||
  href.startsWith('#');

function place(
  ringDeg: number,
  drumDeg: number,
  ringR: number,
  drumR: number,
  bow: number,
  m: number,
) {
  return (
    `translateX(${m * bowAt(drumDeg, bow)}px)` +
    ` rotateZ(${(1 - m) * ringDeg}deg) translateY(${-(1 - m) * ringR}px)` +
    ` rotateX(${m * drumDeg}deg) translateZ(${m * drumR}px)`
  );
}

type Stage = { w: number; h: number };

const FALLBACK_THEMES = [
  { bg: 'bg-ea-paper', text: 'text-ea-ink', muted: 'text-ea-muted' },
  { bg: 'bg-ea-ink', text: 'text-ea-page', muted: 'text-ea-page/70' },
  { bg: 'bg-ea-sheet', text: 'text-ea-ink', muted: 'text-ea-muted' },
] as const;

function WheelCoverContent({
  item,
  index,
  action,
}: {
  item: WorksWheelItem;
  index: number;
  action?: string;
}) {
  const theme = FALLBACK_THEMES[index % FALLBACK_THEMES.length];

  return (
    <span className="bg-muted relative block size-full overflow-hidden rounded-[4px] border border-[rgb(23_20_18/0.22)]">
      {item.image ? (
        <img
          src={item.image}
          alt={item.title}
          draggable={false}
          className="size-full object-cover"
        />
      ) : (
        <span
          className={cn(
            'flex size-full flex-col justify-between p-2.5 text-left sm:p-4 md:p-5',
            theme.bg,
            theme.text,
          )}
        >
          <span className="flex items-center justify-between gap-1.5 font-mono text-[8px] tracking-[0.06em] uppercase sm:gap-2 sm:text-[10px]">
            <span className={cn('truncate opacity-65', theme.muted)}>
              {item.category ?? 'Proyek'}
            </span>
            <span className="text-ea-accent shrink-0">
              {String(index + 1).padStart(2, '0')}
            </span>
          </span>
          <span className="font-sans line-clamp-3 text-xs leading-snug font-semibold tracking-[-0.01em] sm:line-clamp-2 sm:text-base md:text-lg">
            {item.title}
          </span>
          {item.stacks && item.stacks.length > 0 ? (
            <span
              className={cn(
                'truncate font-mono text-[8px] tracking-[0.04em] uppercase opacity-65 sm:text-[10px]',
                theme.muted,
              )}
            >
              {item.stacks.slice(0, 3).join(' · ')}
            </span>
          ) : (
            <span className="h-0.5 w-6 bg-ea-accent sm:w-8" aria-hidden="true" />
          )}
        </span>
      )}

      {action && item.href ? (
        <span className="bg-background text-foreground pointer-events-none absolute right-2.5 bottom-2.5 flex translate-y-1 items-center gap-1 border border-[rgb(23_20_18/0.24)] px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.08em] uppercase opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight className="size-3" strokeWidth={2} aria-hidden="true" />
          {action}
        </span>
      ) : null}
    </span>
  );
}

export function WorksWheel({
  items,
  label = "Works '26",
  action = 'View',
  className,
  ...props
}: WorksWheelProps) {
  const stageRef = React.useRef<HTMLDivElement>(null);
  const wheelRef = React.useRef<HTMLDivElement>(null);
  const cardRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const labelRef = React.useRef<HTMLDivElement>(null);
  const titleRef = React.useRef<HTMLDivElement>(null);

  const turn = React.useRef(0);
  const target = React.useRef(0);
  const [active, setActive] = React.useState(0);
  const [stage, setStage] = React.useState<Stage>({ w: 0, h: 0 });

  const count = items.length;
  const last = Math.max(count - 1, 0);

  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const read = () => setReduced(query.matches);
    read();
    query.addEventListener('change', read);
    return () => query.removeEventListener('change', read);
  }, []);

  React.useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const read = () => setStage({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keep wheel position clamped if filtered item count shrinks
  React.useEffect(() => {
    target.current = clamp(target.current, 0, last + 1);
    turn.current = clamp(turn.current, 0, last + 1);
    setActive((prev) => clamp(prev, 0, last));
  }, [last]);

  const metrics = React.useMemo(() => {
    const { w, h } = stage;
    const cardW = Math.min(h * CARD_H * CARD_RATIO, w * CARD_MAX_W);
    const cardH = cardW / CARD_RATIO;
    const drumR = cardH * DRUM;
    const ringR = cardH * RING_R;
    const fitCap = h
      ? Math.max(
          0.16,
          ((h * 0.47 - ringR) * 2) / (Math.hypot(cardW, cardH) || 1),
        )
      : 1;
    const ringScale = count
      ? clamp(
          (((2 * Math.PI * ringR) / count) * 0.82) / (cardW || 1),
          0.16,
          Math.min(1, fitCap),
        )
      : 1;
    return {
      cardW,
      cardH,
      ringR,
      ringScale,
      drumR,
      bow: cardH * BOW,
      depth: cardH * LENS,
      title: cardH * TITLE,
      index: cardH * INDEX,
    };
  }, [stage, count]);

  React.useEffect(() => {
    if (!stage.h || count === 0) return;
    let frame = 0;
    const { ringR, ringScale, drumR, bow } = metrics;

    const draw = () => {
      frame = requestAnimationFrame(draw);
      const gap = target.current - turn.current;
      if (Math.abs(gap) < 0.0005) turn.current = target.current;
      else turn.current += gap * (reduced ? 1 : EASE);

      const t = turn.current;
      const m = clamp(t, 0, 1);
      const pos = Math.max(0, t - 1);

      if (wheelRef.current) {
        wheelRef.current.style.transform = `translateZ(${-m * drumR}px)`;
      }

      for (let i = 0; i < count; i++) {
        const d = i - pos;
        const drumDeg = d * STEP;
        const card = cardRefs.current[i];
        if (card) {
          card.style.transform = place(
            d * (360 / count),
            drumDeg,
            ringR,
            drumR,
            bow,
            m,
          );
          card.style.opacity = m > 0.5 && Math.abs(d) > CULL ? '0' : '1';
          card.style.zIndex = String(Math.round(100 - Math.abs(d) * 2));
        }
        const face = card?.firstElementChild as HTMLElement | null;
        if (face) face.style.transform = `scale(${lerp(ringScale, 1, m)})`;
      }

      if (labelRef.current) labelRef.current.style.opacity = String(1 - m);
      if (titleRef.current) titleRef.current.style.opacity = String(m);
      const near = clamp(Math.round(pos), 0, last);
      setActive((prev) => (prev === near ? prev : near));
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [metrics, stage.h, count, last, reduced]);

  const to = React.useCallback(
    (next: number) => {
      target.current = clamp(next, 0, last + 1);
    },
    [last],
  );

  const settling = React.useRef(0);
  React.useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      const next = target.current + event.deltaY / WHEEL_UNITS;
      if (next > 0 && next < last + 1) event.preventDefault();
      to(next);
      window.clearTimeout(settling.current);
      settling.current = window.setTimeout(
        () => to(Math.round(target.current)),
        SETTLE,
      );
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      window.clearTimeout(settling.current);
    };
  }, [to, last]);

  const drag = React.useRef<number | null>(null);

  return (
    <section
      aria-label={label}
      className={cn(
        'bg-background text-foreground relative h-full min-h-[24rem] w-full overflow-hidden select-none',
        className,
      )}
      {...props}
    >
      <div
        ref={stageRef}
        data-native-cursor
        data-preserve-cursor
        tabIndex={0}
        role="listbox"
        aria-label={label}
        aria-activedescendant={`works-wheel-${active}`}
        className="focus-visible:outline-ea-accent absolute inset-0 cursor-grab touch-pan-x outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 active:cursor-grabbing"
        style={{ perspective: `${metrics.depth}px` }}
        onPointerDown={(event) => {
          drag.current = event.clientY;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (drag.current === null) return;
          to(target.current + (drag.current - event.clientY) / DRAG_UNITS);
          drag.current = event.clientY;
        }}
        onPointerUp={() => {
          drag.current = null;
          if (target.current > 1) to(Math.round(target.current));
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') to(Math.round(target.current) + 1);
          else if (event.key === 'ArrowUp') to(Math.round(target.current) - 1);
          else return;
          event.preventDefault();
        }}
      >
        <div
          ref={wheelRef}
          className="absolute top-1/2 left-1/2 [transform-style:preserve-3d]"
        >
          {items.map((item, i) => (
            <div
              key={`${item.title}-${i}`}
              id={`works-wheel-${i}`}
              role="option"
              aria-selected={i === active}
              ref={(node) => {
                cardRefs.current[i] = node;
              }}
              className="group absolute [backface-visibility:hidden]"
              style={{
                width: metrics.cardW,
                height: metrics.cardH,
                marginLeft: -metrics.cardW / 2,
                marginTop: -metrics.cardH / 2,
              }}
            >
              {item.href ? (
                isExternalUrl(item.href) ? (
                  <a href={item.href} className="block size-full">
                    <WheelCoverContent
                      item={item}
                      index={i}
                      action={action}
                    />
                  </a>
                ) : (
                  <Link href={item.href} prefetch className="block size-full">
                    <WheelCoverContent
                      item={item}
                      index={i}
                      action={action}
                    />
                  </Link>
                )
              ) : (
                <div className="block size-full">
                  <WheelCoverContent item={item} index={i} action={action} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div
        ref={labelRef}
        className="font-sans pointer-events-none absolute inset-0 grid place-items-center text-center font-semibold tracking-[-0.02em]"
        style={{ fontSize: metrics.title }}
      >
        {label}
      </div>
      <div
        ref={titleRef}
        className="font-sans pointer-events-none absolute top-1/2 left-[6%] max-w-[24%] -translate-y-1/2 leading-[1.1] font-semibold tracking-[-0.02em] text-balance opacity-0"
        style={{ fontSize: metrics.title }}
      >
        {items[active]?.title}
      </div>

      <ol
        className="text-muted-foreground font-mono absolute top-[7.5%] right-[2.5%] text-right leading-[1.85]"
        style={{ fontSize: Math.max(11, metrics.index) }}
      >
        {items.map((item, i) => (
          <li key={`${item.title}-${i}`}>
            <button
              type="button"
              onClick={() => to(i + 1)}
              className={cn(
                'focus-visible:outline-ea-accent cursor-pointer py-0.5 transition-colors outline-none focus-visible:outline-2',
                i === active && 'text-foreground font-medium underline underline-offset-4',
              )}
            >
              {item.title}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default WorksWheel;
