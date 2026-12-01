'use client';

/**
 * Elias: editorial author & studio hero adapted for Inertia.js + Wayfinder + strict TypeScript.
 *
 * Content lives in props (see EliasProps); all text, navigation links, project slides,
 * and client letter copy are passed from the host page.
 *
 * Dependencies: motion (motion/react), lucide-react, @inertiajs/react
 */

import { Link } from '@inertiajs/react';
import {
    ArrowDownIcon,
    ArrowRightIcon,
    ArrowUpRightIcon,
} from 'lucide-react';
import {
    AnimatePresence,
    LazyMotion,
    animate,
    domAnimation,
    m,
    useMotionTemplate,
    useMotionValue,
    useReducedMotion,
    useSpring,
    useTransform,
} from 'motion/react';
import type { MotionStyle, Transition } from 'motion/react';
import {
    Fragment,
    createContext,
    useCallback,
    useContext,
    useEffect,
    useId,
    useRef,
    useState,
    useSyncExternalStore,
} from 'react';
import type {
    CSSProperties,
    PointerEvent as ReactPointerEvent,
    SVGProps,
} from 'react';

const cn = (...classes: Array<string | false | null | undefined>) =>
    classes.filter(Boolean).join(' ');

const isExternalHref = (href: string): boolean =>
    href.startsWith('http://') ||
    href.startsWith('https://') ||
    href.startsWith('mailto:') ||
    href.startsWith('#');

/* ------------------------------ Props ------------------------------ */

export interface EliasNavItem {
    /** Visible label of the link */
    label: string;
    /** Link target */
    href: string;
    /** Marks the current page (renders aria-current="page" and the accent colour) */
    active?: boolean;
}

export interface EliasBook {
    /** Small label under the card, e.g. kategori atau label proyek */
    label: string;
    /** Project/book title, printed on the spine and used for the accessible name */
    title: string;
    /** The cover title, broken into short lines */
    coverLines: string[];
    /** Topics listed next to the label (e.g. tech stack) */
    topics: string[];
    /** Optional built-in pastel cover illustration when thumbnailUrl is absent */
    art?: 'sunrise' | 'lamp' | 'path' | 'days';
    /** Optional project thumbnail image URL */
    thumbnailUrl?: string | null;
    /** Cover paper, cover type and spine colours (flat CSS colour) */
    colors: { cover: string; type: string; spine: string };
    /** Eyebrow of the inside cover page */
    chapter: string;
    /** Title inside the cover */
    chapterTitle: string;
    /** Opening description shown on the inside page when opened */
    text: string;
    /** Optional per-item detail URL (overrides bookCard.href) */
    href?: string;
}

export interface EliasLetter {
    /** Small heading on the sheet and accessible name of the letter */
    eyebrow: string;
    /** Greeting line */
    greeting: string;
    /** Label of the stamp that presses when a letter is finished */
    stamp: string;
    /** Word printed in the postmark, above the date */
    postmark: string;
    /** The monogram pressed into the wax seal */
    seal: string;
    /** Caption shown with the sealed envelope */
    sealing: string;
    /** Promises typed out one after another */
    messages: string[];
    /** Word before the letter counter */
    counter: string;
    /** Locale used for formatting the envelope postmark date */
    dateLocale?: string;
    /** Optional action CTA shown after sealing (e.g. link ke /services) */
    action?: { label: string; href: string };
}

export interface EliasSocialLink {
    /** Visible label */
    label: string;
    /** Link target, opens in a new tab */
    href: string;
}

export interface EliasMotion {
    delays: {
        nav: number;
        first: number;
        last: number;
        portrait: number;
        book: number;
        pad: number;
        intro: number;
        socials: number;
    };
    letterStagger: number;
    depth: { portrait: number; first: number; last: number };
    letter: {
        perCharacter: number;
        pauseAfterPunctuation: number;
        beforeSeal: number;
        press: number;
        sealHold: number;
    };
    bookTilt: number;
    bookOpen: number;
    bookCycle: number;
    spotlight: { radius: number; readyAfter: number };
    cursor: { dot: number; ring: number; disc: number; readLabel: string };
}

export interface EliasSplash {
    drawAt: number;
    drawDuration: number;
    floodAt: number;
    floodDuration: number;
    openAt: number;
    openDuration: number;
    fontTimeout: number;
}

type Overrides<T> = {
    [K in keyof T]?: T[K] extends object ? Partial<T[K]> : T[K];
};

export interface EliasProps {
    /** Wordmark in the navbar and where it links */
    brand?: { name: string; href: string };
    /** Navbar links left and right of wordmark */
    navLinks?: { left: EliasNavItem[]; right: EliasNavItem[] };
    /** Navbar call-to-action button */
    navCta?: { label: string; href: string };
    /** Status note at navbar left edge */
    navStatus?: { label: string; detail: string };
    /** Giant name lines */
    name?: { first: string; last: string };
    /** Animate giant name rows as a seamless left-to-right marquee */
    marquee?: boolean;
    /** Characters in last name styled as stroke outline while scrolling */
    outlineLastLetters?: string[];
    /** Roles, headline lines, and short description */
    intro?: { roles: string[]; headline: string[]; description: string };
    /** Cut-out waist-up portrait image */
    portrait?: { src: string; alt: string; width: number; height: number };
    /** Featured projects / books shown in carousel */
    books?: EliasBook[];
    /** Shared link and accessible labels for the card */
    bookCard?: {
        href: string;
        open: string;
        close: string;
        folio: string;
        readPrefix?: string;
    };
    /** Self-writing client letter */
    letter?: EliasLetter;
    /** Bottom social links */
    socialLinks?: EliasSocialLink[];
    /** Overrides for motion timings */
    motion?: Overrides<EliasMotion>;
    /** Overrides for splash timings */
    splash?: Partial<EliasSplash>;
    /** Forces reduced motion on or off */
    reducedMotion?: boolean;
    /** sessionStorage key so the splash plays at most once per browser session */
    splashKey?: string;
    /** Whether Elias should render its internal hero-only cursor (set false if global cursor is mounted) */
    showCursor?: boolean;
    /** Hide secondary hero blocks (intro, social, card, letter) until initial scroll past threshold */
    deferDetailsOnScroll?: boolean;
    /** Whether scrolled past threshold to reveal deferred hero blocks */
    detailsRevealed?: boolean;
    /** Label for the bottom-center hero scroll cue */
    scrollCueLabel?: string;
    /** Extra classes for the outer wrapper */
    className?: string;
}

/* ----------------------------- Defaults ----------------------------- */

const EASE = [0.16, 1, 0.3, 1] as const;

const DEFAULT_MOTION: EliasMotion = {
    delays: {
        nav: 0,
        first: 0.1,
        last: 0.25,
        portrait: 0.4,
        book: 0.6,
        pad: 0.7,
        intro: 0.8,
        socials: 1.15,
    },
    letterStagger: 0.055,
    depth: { portrait: 14, first: 6, last: 9 },
    letter: {
        perCharacter: 0.075,
        pauseAfterPunctuation: 0.36,
        beforeSeal: 1.4,
        press: 0.8,
        sealHold: 4.8,
    },
    bookTilt: 14,
    bookOpen: 34,
    bookCycle: 3.5,
    spotlight: { radius: 145, readyAfter: 2.1 },
    cursor: { dot: 10, ring: 44, disc: 72, readLabel: 'Lihat' },
};

const DEFAULT_SPLASH: EliasSplash = {
    drawAt: 0.1,
    drawDuration: 0.75,
    floodAt: 0.7,
    floodDuration: 0.65,
    openAt: 1.4,
    openDuration: 0.85,
    fontTimeout: 1.2,
};

const MEDIA = {
    finePointer: '(hover: hover) and (pointer: fine)',
    composition: '(min-width: 1024px) and (min-aspect-ratio: 5/4)',
    reducedMotion: '(prefers-reduced-motion: reduce)',
};

interface EliasContextValue {
    BRAND: { name: string; href: string };
    NAV_LINKS: { left: EliasNavItem[]; right: EliasNavItem[] };
    NAV_CTA: { label: string; href: string } | undefined;
    NAV_STATUS: { label: string; detail: string };
    NAME: { first: string; last: string };
    MARQUEE: boolean;
    OUTLINE_LAST_LETTERS: string[];
    INTRO: { roles: string[]; headline: string[]; description: string };
    IMAGES: {
        portrait:
            | { src: string; alt: string; width: number; height: number }
            | undefined;
    };
    BOOKS: EliasBook[];
    BOOK_CARD: {
        href: string;
        open: string;
        close: string;
        folio: string;
        readPrefix?: string;
    };
    LETTER: EliasLetter;
    SOCIAL_LINKS: EliasSocialLink[];
    MOTION: EliasMotion;
    SPLASH: EliasSplash;
    REDUCED: boolean | undefined;
    SPLASH_KEY: string | undefined;
    SHOW_CURSOR: boolean;
    DEFER_DETAILS_ON_SCROLL: boolean;
    DETAILS_REVEALED: boolean;
    SCROLL_CUE_LABEL: string;
}

const EMPTY_LETTER: EliasLetter = {
    eyebrow: '',
    greeting: '',
    stamp: '',
    postmark: '',
    seal: '',
    sealing: '',
    messages: [],
    counter: '',
};

const EliasContext = createContext<EliasContextValue | null>(null);

const useElias = () => {
    const value = useContext(EliasContext);

    if (!value) throw new Error('Elias parts must render inside <Elias>');

    return value;
};

const useReduce = () => {
    const { REDUCED } = useElias();
    const system = useReducedMotion();

    return REDUCED ?? system;
};

const IntroContext = createContext(true);
const useIntroStarted = () => useContext(IntroContext);

const OnScreenContext = createContext(true);
const useHeroOnScreen = () => useContext(OnScreenContext);

const DetailsContext = createContext({ defer: false, shown: true });
const useHeroDetails = () => useContext(DetailsContext);

const useMediaQuery = (query: string) => {
    const subscribe = useCallback(
        (onChange: () => void) => {
            if (typeof window === 'undefined') return () => undefined;
            const list = window.matchMedia(query);
            list.addEventListener('change', onChange);

            return () => list.removeEventListener('change', onChange);
        },
        [query],
    );

    return useSyncExternalStore(
        subscribe,
        () =>
            typeof window !== 'undefined'
                ? window.matchMedia(query).matches
                : false,
        () => false,
    );
};

const hasSeenSplashSession = (key?: string): boolean => {
    if (!key || typeof window === 'undefined') return false;
    try {
        return window.sessionStorage.getItem(key) === '1';
    } catch {
        return false;
    }
};

const markSplashSeenSession = (key?: string): void => {
    if (!key || typeof window === 'undefined') return;
    try {
        window.sessionStorage.setItem(key, '1');
    } catch {
        // Ignore sessionStorage restrictions in private/embedded contexts
    }
};

const reveal = (
    reduceMotion: boolean | null,
    delay: number,
    duration = 1,
): Transition => {
    return reduceMotion ? { duration: 0 } : { delay, duration, ease: EASE };
};

const AuthorInkFilters = (props: SVGProps<SVGSVGElement>) => {
    return (
        <svg
            width="0"
            height="0"
            aria-hidden
            focusable="false"
            className="pointer-events-none absolute h-0 w-0"
            {...props}
        >
            <filter id="ea-ink-duotone" colorInterpolationFilters="sRGB">
                <feColorMatrix
                    type="matrix"
                    values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0"
                />
                <feComponentTransfer>
                    <feFuncR type="table" tableValues="0.04 0.16 0.56 0.98" />
                    <feFuncG type="table" tableValues="0.04 0.16 0.56 0.98" />
                    <feFuncB type="table" tableValues="0.04 0.16 0.56 0.98" />
                </feComponentTransfer>
            </filter>

            <filter id="ea-ink-outline">
                <feMorphology
                    in="SourceAlpha"
                    operator="erode"
                    radius="2"
                    result="inside"
                />
                <feComposite in="SourceGraphic" in2="inside" operator="out" />
            </filter>
        </svg>
    );
};

const AuthorCoverDays = (props: SVGProps<SVGSVGElement>) => {
    const days = Array.from({ length: 20 }, (_, index) => ({
        x: 20 + (index % 5) * 15,
        y: 84 + Math.floor(index / 5) * 11,
        marked: index === 12,
    }));

    return (
        <svg
            viewBox="0 0 100 139"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden
            {...props}
        >
            <rect width="100" height="139" fill="var(--color-ea-ink)" />
            {days.map((day) => (
                <circle
                    key={`${day.x}-${day.y}`}
                    cx={day.x}
                    cy={day.y}
                    r={day.marked ? 5 : 3.4}
                    fill="var(--color-ea-accent)"
                />
            ))}
        </svg>
    );
};

const AuthorCoverLamp = (props: SVGProps<SVGSVGElement>) => {
    return (
        <svg
            viewBox="0 0 100 139"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden
            {...props}
        >
            <rect width="100" height="139" fill="var(--color-ea-paper)" />
            <circle cx="70" cy="86" r="28" fill="var(--color-ea-page)" />
            <rect
                x="12"
                y="112"
                width="56"
                height="10"
                rx="1.5"
                fill="var(--color-ea-ink)"
            />
            <rect
                x="18"
                y="102"
                width="46"
                height="10"
                rx="1.5"
                fill="var(--color-ea-muted)"
            />
            <rect
                x="14"
                y="92"
                width="40"
                height="10"
                rx="1.5"
                fill="var(--color-ea-muted)"
            />
            <rect x="0" y="122" width="100" height="17" fill="var(--color-ea-page)" />
        </svg>
    );
};

const AuthorCoverPath = (props: SVGProps<SVGSVGElement>) => {
    return (
        <svg
            viewBox="0 0 100 139"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden
            {...props}
        >
            <rect width="100" height="139" fill="var(--color-ea-page)" />
            <path
                d="M92 139c-10-14-34-14-30-28s24-12 14-26-46-6-50-18"
                fill="none"
                stroke="var(--color-ea-ink)"
                strokeWidth="6"
                strokeLinecap="round"
            />
            <g fill="var(--color-ea-page)">
                <circle cx="79" cy="128" r="1.6" />
                <circle cx="65" cy="116" r="1.6" />
                <circle cx="73" cy="100" r="1.6" />
                <circle cx="60" cy="88" r="1.6" />
                <circle cx="42" cy="82" r="1.6" />
            </g>
        </svg>
    );
};

const AuthorCoverSunrise = (props: SVGProps<SVGSVGElement>) => {
    return (
        <svg
            viewBox="0 0 100 139"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden
            {...props}
        >
            <rect width="100" height="139" fill="var(--color-ea-page)" />
            <circle cx="50" cy="96" r="36" fill="var(--color-ea-page)" />
            <rect y="96" width="100" height="43" fill="var(--color-ea-page)" />
            <rect
                x="14"
                y="104"
                width="72"
                height="2.4"
                rx="1.2"
                fill="var(--color-ea-ink)"
            />
            <rect
                x="24"
                y="112"
                width="52"
                height="2.4"
                rx="1.2"
                fill="var(--color-ea-muted)"
            />
            <rect
                x="34"
                y="120"
                width="32"
                height="2.4"
                rx="1.2"
                fill="var(--color-ea-muted)"
            />
        </svg>
    );
};

export type InkButtonProps = {
    label: string;
    icon?: 'right' | 'up-right';
    href?: string;
    disabled?: boolean;
    onClick?: () => void;
    className?: string;
    prefetch?: boolean;
};

export const InkButton = ({
    label,
    icon = 'right',
    href,
    disabled = false,
    onClick,
    className,
    prefetch = true,
}: InkButtonProps) => {
    const Arrow = icon === 'up-right' ? ArrowUpRightIcon : ArrowRightIcon;
    const classes = cn(
        'ea-cta',
        icon === 'up-right' && 'ea-cta-diagonal',
        className,
    );

    const content = (
        <>
            <span className="ea-cta-label">{label}</span>
            <span aria-hidden className="ea-cta-mark">
                <Arrow
                    className="ea-cta-arrow ea-cta-arrow-out"
                    strokeWidth={2}
                />
                <Arrow
                    className="ea-cta-arrow ea-cta-arrow-in"
                    strokeWidth={2}
                />
            </span>
        </>
    );

    if (href) {
        if (isExternalHref(href)) {
            return (
                <a
                    href={href}
                    className={classes}
                    target={href.startsWith('http') ? '_blank' : undefined}
                    rel={
                        href.startsWith('http')
                            ? 'noopener noreferrer'
                            : undefined
                    }
                >
                    {content}
                </a>
            );
        }

        return (
            <Link href={href} prefetch={prefetch} className={classes}>
                {content}
            </Link>
        );
    }

    return (
        <button
            type="button"
            className={classes}
            disabled={disabled}
            onClick={onClick}
        >
            {content}
        </button>
    );
};

type MaskedWordProps = {
    text: string;
    delay: number;
    from: 'below' | 'above';
    reverse?: boolean;
};

const measureKerning = (element: HTMLElement, text: string): number[] => {
    const context = document.createElement('canvas').getContext('2d');

    if (!context) return [];

    const style = getComputedStyle(element);
    const shown =
        style.textTransform === 'uppercase' ? text.toUpperCase() : text;

    context.font = `${style.fontWeight} 100px ${style.fontFamily}`;

    const width = (value: string) => context.measureText(value).width;

    return [...shown].map((letter, index) => {
        const next = shown[index + 1];

        return next
            ? (width(letter + next) - width(letter) - width(next)) / 100
            : 0;
    });
};

type MarqueeNameRowProps = {
    text: string;
    outlineLetters?: string[];
    isSpotlight?: boolean;
};

const MARQUEE_COPIES = [0, 1, 2, 3] as const;

const MarqueeNameRow = ({
    text,
    outlineLetters = [],
    isSpotlight = false,
}: MarqueeNameRowProps) => {
    const outlineSet = new Set(
        outlineLetters.map((char) => char.toUpperCase()),
    );
    const chars = [...text];

    return (
        <span className="ea-marquee-track">
            {MARQUEE_COPIES.map((copyIndex) => (
                <span
                    key={copyIndex}
                    aria-hidden={
                        isSpotlight || copyIndex > 0 ? 'true' : undefined
                    }
                    className="inline-block shrink-0 pr-[0.35em] whitespace-nowrap"
                >
                    {copyIndex === 0 && !isSpotlight && (
                        <span className="sr-only">{text}</span>
                    )}
                    <span aria-hidden="true">
                        {chars.map((char, charIndex) => (
                            <span
                                key={`${char}-${charIndex}`}
                                className={
                                    outlineSet.has(char.toUpperCase())
                                        ? 'ea-marquee-outline-char'
                                        : undefined
                                }
                            >
                                {char}
                            </span>
                        ))}
                    </span>
                </span>
            ))}
        </span>
    );
};

const MaskedWord = ({
    text,
    delay,
    from,
    reverse = false,
}: MaskedWordProps) => {
    const { MOTION } = useElias();
    const [kerning, setKerning] = useState<number[]>([]);
    const wordRef = useRef<HTMLSpanElement>(null);
    const reduceMotion = useReduce();
    const started = useIntroStarted();

    const letters = [...text];
    const offset = from === 'below' ? '105%' : '-105%';

    useEffect(() => {
        let active = true;

        void document.fonts.ready.then(() => {
            if (active && wordRef.current) {
                setKerning(measureKerning(wordRef.current, text));
            }
        });

        return () => {
            active = false;
        };
    }, [text]);

    return (
        <span
            ref={wordRef}
            aria-hidden
            className="inline-block whitespace-nowrap"
        >
            {letters.map((letter, index) => {
                const order = reverse ? letters.length - 1 - index : index;

                return (
                    <span
                        key={`${letter}-${index}`}
                        className="ea-letter-mask inline-block"
                        style={
                            kerning[index]
                                ? { marginRight: `${kerning[index]}em` }
                                : undefined
                        }
                    >
                        <m.span
                            className="inline-block"
                            initial={{ transform: `translateY(${offset})` }}
                            animate={
                                started
                                    ? { transform: 'translateY(0%)' }
                                    : undefined
                            }
                            transition={reveal(
                                reduceMotion,
                                delay + order * MOTION.letterStagger,
                                1.05,
                            )}
                        >
                            {letter}
                        </m.span>
                    </span>
                );
            })}
        </span>
    );
};

type CursorMode = 'dot' | 'link' | 'read';

const TRAIL_SPRING = { stiffness: 420, damping: 34, mass: 0.5 };

const modeFor = (target: EventTarget | null): CursorMode => {
    if (!(target instanceof Element)) return 'dot';
    if (target.closest('.ea-book-frame, [data-cursor="read"]')) return 'read';
    if (target.closest('a, button')) return 'link';

    return 'dot';
};

const HeroInkCursor = () => {
    const [mode, setMode] = useState<CursorMode>('dot');
    const rootRef = useRef<HTMLDivElement>(null);
    const modeRef = useRef<CursorMode>('dot');

    const x = useMotionValue(-100);
    const y = useMotionValue(-100);
    const visible = useMotionValue(0);
    const trailX = useSpring(x, TRAIL_SPRING);
    const trailY = useSpring(y, TRAIL_SPRING);

    const { MOTION } = useElias();
    const { dot, ring, disc, readLabel } = MOTION.cursor;

    useEffect(() => {
        const hero = rootRef.current?.parentElement;

        if (!hero) return;

        const handleMove = (event: PointerEvent) => {
            const rect = hero.getBoundingClientRect();
            const next = modeFor(event.target);

            x.set(event.clientX - rect.left);
            y.set(event.clientY - rect.top);
            visible.set(1);

            if (next !== modeRef.current) {
                modeRef.current = next;
                setMode(next);
            }
        };

        const handleLeave = () => visible.set(0);

        hero.addEventListener('pointermove', handleMove, { passive: true });
        hero.addEventListener('pointerleave', handleLeave);

        return () => {
            hero.removeEventListener('pointermove', handleMove);
            hero.removeEventListener('pointerleave', handleLeave);
        };
    }, [x, y, visible]);

    return (
        <div
            ref={rootRef}
            aria-hidden
            className="pointer-events-none absolute inset-0 z-[60] overflow-hidden"
        >
            <m.div
                className="absolute top-0 left-0"
                style={{ x: trailX, y: trailY, opacity: visible }}
            >
                <m.div
                    className="border-ea-accent absolute rounded-full border-[1.5px]"
                    style={{
                        width: ring,
                        height: ring,
                        left: -ring / 2,
                        top: -ring / 2,
                    }}
                    initial={{ transform: 'scale(0.2)', opacity: 0 }}
                    animate={
                        mode === 'link'
                            ? { transform: 'scale(1)', opacity: 1 }
                            : { transform: 'scale(0.2)', opacity: 0 }
                    }
                    transition={{ duration: 0.35, ease: EASE }}
                />
                <m.div
                    className="bg-ea-accent text-ea-page absolute grid place-items-center rounded-full text-[11px] font-medium tracking-[0.18em] uppercase"
                    style={{
                        width: disc,
                        height: disc,
                        left: -disc / 2,
                        top: -disc / 2,
                    }}
                    initial={{ transform: 'scale(0)', opacity: 0 }}
                    animate={
                        mode === 'read'
                            ? { transform: 'scale(1)', opacity: 1 }
                            : { transform: 'scale(0)', opacity: 0 }
                    }
                    transition={{ duration: 0.4, ease: EASE }}
                >
                    {readLabel}
                </m.div>
            </m.div>

            <m.div
                className="absolute top-0 left-0"
                style={{ x, y, opacity: visible }}
            >
                <m.div
                    className="bg-ea-accent ring-ea-page absolute rounded-full ring-2"
                    style={{
                        width: dot,
                        height: dot,
                        left: -dot / 2,
                        top: -dot / 2,
                    }}
                    animate={{
                        transform:
                            mode === 'dot'
                                ? 'scale(1)'
                                : mode === 'link'
                                  ? 'scale(0.5)'
                                  : 'scale(0)',
                    }}
                    transition={{ duration: 0.3, ease: EASE }}
                />
            </m.div>
        </div>
    );
};

const SWEEP_EASE = [0.76, 0, 0.24, 1] as const;
const FLOOD = { fromRadius: 70, toRadius: 760 };

type InkSplashProps = { onOpen: () => void };

const InkSplash = ({ onOpen }: InkSplashProps) => {
    const { INTRO, NAME, SPLASH } = useElias();

    const [tracing, setTracing] = useState(false);
    const [done, setDone] = useState(false);
    const openedRef = useRef(false);

    const clipId = useId();
    const wipeId = useId();
    const hole = useMotionValue(0);
    const holeEdge = useTransform(hole, (value) => value - 1);
    const maskImage = useMotionTemplate`radial-gradient(circle ${hole}px at 50% 50%, transparent ${holeEdge}px, #000 ${hole}px)`;

    const open = useCallback(() => {
        if (openedRef.current) return;

        openedRef.current = true;
        onOpen();

        const radius =
            Math.hypot(window.innerWidth, window.innerHeight) / 2 + 24;

        void animate(hole, radius, {
            duration: SPLASH.openDuration,
            ease: SWEEP_EASE,
        }).then(() => setDone(true));
    }, [hole, onOpen, SPLASH.openDuration]);

    useEffect(() => {
        let active = true;
        const timeout = new Promise((resolve) =>
            window.setTimeout(resolve, SPLASH.fontTimeout * 1000),
        );

        void Promise.race([document.fonts.ready, timeout]).then(() => {
            if (active) setTracing(true);
        });

        return () => {
            active = false;
        };
    }, [SPLASH.fontTimeout]);

    useEffect(() => {
        if (!tracing) return;

        const timer = window.setTimeout(open, SPLASH.openAt * 1000);

        return () => window.clearTimeout(timer);
    }, [tracing, open, SPLASH.openAt]);

    useEffect(() => {
        if (done) return;

        const root = document.documentElement;
        const previous = root.style.overflow;

        root.style.overflow = 'hidden';
        window.addEventListener('keydown', open);

        return () => {
            root.style.overflow = previous;
            window.removeEventListener('keydown', open);
        };
    }, [done, open]);

    if (done) return null;

    return (
        <m.div
            aria-hidden
            className="ea-splash bg-ea-ink fixed top-0 left-0 z-50 flex h-svh w-full flex-col"
            style={{ maskImage, WebkitMaskImage: maskImage }}
            onPointerDown={open}
        >
            <div className="ea-wrap flex h-19 shrink-0 items-center">
                <m.p
                    className="text-ea-page/70 flex gap-[0.6em] text-[11px] font-medium tracking-[0.2em] uppercase"
                    initial={{ opacity: 0 }}
                    animate={tracing ? { opacity: 1 } : undefined}
                    transition={{ delay: 0.2, duration: 0.8 }}
                >
                    {INTRO.roles.map((role, index) => (
                        <Fragment key={role}>
                            {index > 0 && (
                                <span className="text-ea-accent">/</span>
                            )}
                            <span>{role}</span>
                        </Fragment>
                    ))}
                </m.p>
            </div>

            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <svg
                    viewBox="0 23 1000 414"
                    className="ea-splash-name font-ea-display font-black"
                >
                    <defs>
                        <clipPath id={wipeId}>
                            <m.rect
                                x={0}
                                y={0}
                                width={1000}
                                height={440}
                                style={{ originX: 0 }}
                                initial={{ scaleX: 0 }}
                                animate={tracing ? { scaleX: 1 } : undefined}
                                transition={{
                                    delay: SPLASH.drawAt,
                                    duration: SPLASH.drawDuration,
                                    ease: EASE,
                                }}
                            />
                        </clipPath>
                        <clipPath id={clipId}>
                            <m.circle
                                cx={0}
                                cy={230}
                                r={FLOOD.fromRadius}
                                initial={{ x: -260, scale: 1 }}
                                animate={
                                    tracing
                                        ? {
                                              x: 500,
                                              scale:
                                                  FLOOD.toRadius /
                                                  FLOOD.fromRadius,
                                          }
                                        : undefined
                                }
                                transition={{
                                    delay: SPLASH.floodAt,
                                    duration: SPLASH.floodDuration,
                                    ease: SWEEP_EASE,
                                }}
                            />
                        </clipPath>
                    </defs>

                    <g
                        clipPath={`url(#${wipeId})`}
                        filter="url(#ea-ink-outline)"
                        textAnchor="middle"
                    >
                        <text
                            x={500}
                            y={255}
                            fontSize={300}
                            letterSpacing="0.02em"
                            fill="var(--color-ea-accent)"
                        >
                            {NAME.first.toUpperCase()}
                        </text>
                        <text
                            x={500}
                            y={424}
                            fontSize={196}
                            letterSpacing="0.02em"
                            fill="var(--color-ea-page)"
                        >
                            {NAME.last.toUpperCase()}
                        </text>
                    </g>

                    <g clipPath={`url(#${clipId})`} textAnchor="middle">
                        <text
                            x={500}
                            y={255}
                            fontSize={300}
                            letterSpacing="0.02em"
                            fill="var(--color-ea-accent)"
                        >
                            {NAME.first.toUpperCase()}
                        </text>
                        <text
                            x={500}
                            y={424}
                            fontSize={196}
                            letterSpacing="0.02em"
                            fill="var(--color-ea-page)"
                        >
                            {NAME.last.toUpperCase()}
                        </text>
                    </g>
                </svg>
            </div>
        </m.div>
    );
};

type NavLinkProps = {
    label: string;
    href: string;
    active?: boolean;
    step: number;
};

const NavLink = ({ label, href, active = false, step }: NavLinkProps) => {
    const { MOTION } = useElias();
    const reduceMotion = useReduce();
    const started = useIntroStarted();

    const linkClass = cn(
        'ea-nav-link inline-flex min-h-[44px] items-center gap-2 font-medium uppercase',
        active ? 'text-ea-accent' : 'text-ea-ink',
    );

    const inner = (
        <span className="ea-roll">
            <span>{label}</span>
            <span aria-hidden>{label}</span>
        </span>
    );

    return (
        <m.li
            initial={{ opacity: 0, transform: 'translateY(8px)' }}
            animate={
                started
                    ? { opacity: 1, transform: 'translateY(0px)' }
                    : undefined
            }
            transition={reveal(
                reduceMotion,
                MOTION.delays.nav + 0.15 + step * 0.08,
                0.8,
            )}
        >
            {isExternalHref(href) ? (
                <a
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={linkClass}
                >
                    {inner}
                </a>
            ) : (
                <Link
                    href={href}
                    prefetch
                    aria-current={active ? 'page' : undefined}
                    className={linkClass}
                >
                    {inner}
                </Link>
            )}
        </m.li>
    );
};

export const HeroNavbar = () => {
    const { BRAND, MOTION, NAV_CTA, NAV_LINKS, NAV_STATUS } = useElias();
    const reduceMotion = useReduce();
    const started = useIntroStarted();

    const { left, right } = NAV_LINKS;

    return (
        <header className="ea-wrap relative z-30">
            <nav aria-label="Utama" className="ea-nav">
                <Link
                    href={BRAND.href}
                    prefetch
                    className="ea-nav-logo font-ea-display text-ea-accent inline-flex min-h-[44px] items-center overflow-y-clip leading-none font-black tracking-[-0.045em] uppercase"
                >
                    <m.span
                        className="block"
                        initial={{ transform: 'translateY(105%)' }}
                        animate={
                            started
                                ? { transform: 'translateY(0%)' }
                                : undefined
                        }
                        transition={reveal(reduceMotion, MOTION.delays.nav, 0.9)}
                    >
                        {BRAND.name}
                    </m.span>
                </Link>

                <m.p
                    className="ea-nav-status"
                    initial={{ opacity: 0 }}
                    animate={started ? { opacity: 1 } : undefined}
                    transition={reveal(
                        reduceMotion,
                        MOTION.delays.nav + 0.5,
                        0.8,
                    )}
                >
                    <span aria-hidden className="ea-nav-status-dot" />
                    {NAV_STATUS.label}
                    {NAV_STATUS.detail && (
                        <>
                            <span aria-hidden className="text-ea-accent">
                                ·
                            </span>
                            <span className="text-ea-ink">
                                {NAV_STATUS.detail}
                            </span>
                        </>
                    )}
                </m.p>

                <ul className="ea-nav-left">
                    {left.map((link, index) => (
                        <NavLink
                            key={link.label}
                            {...link}
                            step={left.length - 1 - index}
                        />
                    ))}
                </ul>

                <ul className="ea-nav-right">
                    {right.map((link, index) => (
                        <NavLink key={link.label} {...link} step={index} />
                    ))}
                </ul>

                <m.div
                    className="ea-nav-cta"
                    initial={{ opacity: 0, transform: 'translateY(8px)' }}
                    animate={
                        started
                            ? { opacity: 1, transform: 'translateY(0px)' }
                            : undefined
                    }
                    transition={reveal(
                        reduceMotion,
                        MOTION.delays.nav + 0.15 + right.length * 0.08,
                        0.8,
                    )}
                >
                    {NAV_CTA && (
                        <InkButton
                            label={NAV_CTA.label}
                            href={NAV_CTA.href}
                            icon="up-right"
                        />
                    )}
                </m.div>
            </nav>
        </header>
    );
};

const WRITTEN = {
    hidden: {
        opacity: 0,
        transform: 'translateY(0.45em)',
        clipPath: 'inset(0% 0% 100% 0%)',
    },
    shown: {
        opacity: 1,
        transform: 'translateY(0em)',
        clipPath: 'inset(-20% -5% -35% -5%)',
    },
};

const AuthorIntro = () => {
    const { INTRO, MOTION } = useElias();
    const reduceMotion = useReduce();
    const started = useIntroStarted();
    const { defer, shown } = useHeroDetails();

    const start = MOTION.delays.intro;

    return (
        <div className="ea-intro">
            <div
                className={cn(defer && 'reveal', defer && shown && 'is-visible')}
                style={defer ? ({ '--reveal-delay': '0ms' } as CSSProperties) : undefined}
            >
                <m.p
                    className="ea-intro-roles text-ea-ink font-medium uppercase"
                    initial={defer ? false : WRITTEN.hidden}
                    animate={defer ? undefined : started ? WRITTEN.shown : undefined}
                    transition={defer ? undefined : reveal(reduceMotion, start, 0.9)}
                >
                    {INTRO.roles.map((role, index) => (
                        <Fragment key={role}>
                            {index > 0 && (
                                <span aria-hidden className="text-ea-accent">
                                    /
                                </span>
                            )}
                            <span>{role}</span>
                        </Fragment>
                    ))}
                </m.p>

                <p className="ea-intro-headline text-ea-ink font-medium">
                    {INTRO.headline.map((line, index) => (
                        <m.span
                            key={line}
                            className="block"
                            initial={defer ? false : WRITTEN.hidden}
                            animate={
                                defer
                                    ? undefined
                                    : started
                                      ? WRITTEN.shown
                                      : undefined
                            }
                            transition={
                                defer
                                    ? undefined
                                    : reveal(
                                          reduceMotion,
                                          start + 0.1 + index * 0.09,
                                          1,
                                      )
                            }
                        >
                            {line}
                        </m.span>
                    ))}
                </p>
            </div>

            <div
                className={cn(defer && 'reveal', defer && shown && 'is-visible')}
                style={
                    defer ? ({ '--reveal-delay': '100ms' } as CSSProperties) : undefined
                }
            >
                <m.hr
                    className="ea-intro-rule bg-ea-accent origin-left border-0"
                    initial={defer ? false : { transform: 'scaleX(0)' }}
                    animate={
                        defer
                            ? undefined
                            : started
                              ? { transform: 'scaleX(1)' }
                              : undefined
                    }
                    transition={
                        defer ? undefined : reveal(reduceMotion, start + 0.45, 0.9)
                    }
                />

                <m.p
                    className="ea-intro-description text-ea-muted font-normal"
                    initial={
                        defer
                            ? false
                            : { opacity: 0, transform: 'translateY(10px)' }
                    }
                    animate={
                        defer
                            ? undefined
                            : started
                              ? { opacity: 1, transform: 'translateY(0px)' }
                              : undefined
                    }
                    transition={
                        defer ? undefined : reveal(reduceMotion, start + 0.55, 0.9)
                    }
                >
                    {INTRO.description}
                </m.p>
            </div>
        </div>
    );
};

const SocialLinks = () => {
    const { MOTION, SOCIAL_LINKS } = useElias();
    const reduceMotion = useReduce();
    const started = useIntroStarted();
    const { defer, shown } = useHeroDetails();

    const enter = (step: number) =>
        reveal(reduceMotion, MOTION.delays.socials + step * 0.07, 0.8);

    return (
        <ul
            aria-label="Tautan sosial"
            className={cn(
                'ea-socials text-ea-ink flex items-center gap-2.5 text-[14px] lg:gap-2 lg:text-[13px]',
                defer && 'reveal',
                defer && shown && 'is-visible',
            )}
            style={
                defer ? ({ '--reveal-delay': '200ms' } as CSSProperties) : undefined
            }
        >
            {SOCIAL_LINKS.map((link, index) => (
                <Fragment key={link.label}>
                    {index > 0 && (
                        <m.li
                            aria-hidden
                            className="text-ea-accent"
                            initial={defer ? false : { opacity: 0 }}
                            animate={
                                defer
                                    ? undefined
                                    : started
                                      ? { opacity: 1 }
                                      : undefined
                            }
                            transition={defer ? undefined : enter(index * 2 - 1)}
                        >
                            /
                        </m.li>
                    )}
                    <m.li
                        initial={
                            defer
                                ? false
                                : { opacity: 0, transform: 'translateY(8px)' }
                        }
                        animate={
                            defer
                                ? undefined
                                : started
                                  ? { opacity: 1, transform: 'translateY(0px)' }
                                  : undefined
                        }
                        transition={defer ? undefined : enter(index * 2)}
                    >
                        <a
                            href={link.href}
                            target="_blank"
                            rel="noreferrer"
                            className="ea-link inline-flex min-h-[44px] items-center"
                        >
                            {link.label}
                        </a>
                    </m.li>
                </Fragment>
            ))}
        </ul>
    );
};

type Stage = 'typing' | 'pressing' | 'sealing';

const formatPostmarkDate = (locale = 'id-ID'): string => {
    const date = new Date();
    date.setDate(date.getDate() + 1);

    return date.toLocaleDateString(locale, {
        month: 'short',
        day: 'numeric',
    });
};

const pad = (value: number) => String(value).padStart(2, '0');

type EnvelopeProps = { date: string };

const Envelope = ({ date }: EnvelopeProps) => {
    const { LETTER } = useElias();
    const reduceMotion = useReduce();

    const timing = (delay: number, duration: number) =>
        reduceMotion ? { duration: 0 } : { delay, duration, ease: EASE };

    return (
        <span aria-hidden className="ea-envelope">
            <m.span
                className="ea-envelope-letter"
                initial={{ transform: 'translateY(-78%)' }}
                animate={{ transform: 'translateY(6%)' }}
                transition={timing(0.2, 1.05)}
            />
            <span className="ea-envelope-side ea-envelope-left" />
            <span className="ea-envelope-side ea-envelope-right" />
            <span className="ea-envelope-bottom" />
            <m.span
                className="ea-envelope-flap"
                initial={{ transform: 'rotateX(180deg)', opacity: 0 }}
                animate={{ transform: 'rotateX(0deg)', opacity: 1 }}
                transition={timing(1.2, 0.95)}
            >
                <span className="ea-envelope-flap-shape" />
            </m.span>
            <m.span
                className="ea-wax-seal font-ea-display"
                initial={{ transform: 'scale(2.2)', opacity: 0 }}
                animate={{ transform: 'scale(1)', opacity: 1 }}
                transition={timing(2.25, 0.55)}
            >
                {LETTER.seal}
            </m.span>
            <m.span
                className="ea-postmark"
                initial={{ transform: 'scale(1.7) rotate(-34deg)', opacity: 0 }}
                animate={{ transform: 'scale(1) rotate(-12deg)', opacity: 1 }}
                transition={timing(2.75, 0.55)}
            >
                <span>{LETTER.postmark}</span>
                <span className="ea-postmark-date">{date}</span>
            </m.span>
        </span>
    );
};

const TomorrowLetter = () => {
    const { LETTER, MOTION } = useElias();

    const [index, setIndex] = useState(0);
    const [typed, setTyped] = useState(0);
    const [stage, setStage] = useState<Stage>('typing');
    const waitedRef = useRef({ step: '', ms: 0 });

    const reduceMotion = useReduce();
    const started = useIntroStarted();
    const onScreen = useHeroOnScreen();
    const { defer, shown: detailsVisible } = useHeroDetails();
    const detailsStarted = started && detailsVisible;

    const timing = MOTION.letter;
    const message = LETTER.messages[index] ?? '';
    const shown = reduceMotion ? message : message.slice(0, typed);
    const finished = shown.length === message.length;
    const swap = reduceMotion
        ? { duration: 0 }
        : { duration: 0.75, ease: EASE };
    const dateLabel = formatPostmarkDate(LETTER.dateLocale);

    useEffect(() => {
        if (
            !detailsStarted ||
            reduceMotion ||
            !onScreen ||
            LETTER.messages.length === 0
        )
            return;

        let delay: number;
        let step: () => void;

        if (stage === 'typing' && typed < message.length) {
            const previous = message[typed - 1] ?? '';

            delay =
                timing.perCharacter +
                (/[,.]/.test(previous) ? timing.pauseAfterPunctuation : 0);
            step = () => setTyped((count) => count + 1);
        } else if (stage === 'typing') {
            delay = timing.beforeSeal;
            step = () => setStage('pressing');
        } else if (stage === 'pressing') {
            delay = timing.press;
            step = () => setStage('sealing');
        } else {
            delay = timing.sealHold;
            step = () => {
                setIndex((current) => (current + 1) % LETTER.messages.length);
                setTyped(0);
                setStage('typing');
            };
        }

        const key = `${index}:${stage}:${typed}`;
        const waited = waitedRef.current.step === key ? waitedRef.current.ms : 0;
        const begun = performance.now() - waited;
        const timer = window.setTimeout(step, Math.max(0, delay * 1000 - waited));

        return () => {
            waitedRef.current = { step: key, ms: performance.now() - begun };
            window.clearTimeout(timer);
        };
    }, [
        detailsStarted,
        reduceMotion,
        onScreen,
        index,
        stage,
        typed,
        message,
        timing,
        LETTER.messages.length,
    ]);

    return (
        <m.section
            aria-label={LETTER.eyebrow}
            className={cn(
                'ea-pad',
                defer && 'reveal',
                defer && detailsVisible && 'is-visible',
            )}
            style={
                defer ? ({ '--reveal-delay': '400ms' } as CSSProperties) : undefined
            }
            initial={defer ? false : { opacity: 0, transform: 'translateX(24px)' }}
            animate={
                defer
                    ? undefined
                    : started
                      ? { opacity: 1, transform: 'translateX(0px)' }
                      : undefined
            }
            transition={defer ? undefined : reveal(reduceMotion, MOTION.delays.pad, 0.9)}
        >
            <p className="sr-only">{`${LETTER.greeting} ${LETTER.messages.join(' ')}`}</p>

            <div className="ea-pad-inner">
                <AnimatePresence mode="wait" initial={false}>
                    {stage !== 'sealing' ? (
                        <m.div
                            key={`sheet-${index}`}
                            className="ea-letter-sheet"
                            initial={{
                                opacity: 0,
                                transform: 'translateY(28px) rotate(-1.4deg)',
                            }}
                            animate={{
                                opacity: 1,
                                transform: 'translateY(0px) rotate(-1.4deg)',
                            }}
                            exit={{
                                opacity: 0,
                                transform:
                                    'translateY(40px) scale(0.94) rotate(-1.4deg)',
                            }}
                            transition={swap}
                        >
                            <p className="ea-letter-eyebrow">
                                {LETTER.eyebrow}
                            </p>
                            <button
                                type="button"
                                aria-label={LETTER.stamp}
                                onClick={() => setStage('sealing')}
                                className={cn(
                                    'ea-letter-stamp',
                                    finished && 'is-ready',
                                    stage === 'pressing' && 'is-pressed',
                                )}
                            >
                                {LETTER.stamp}
                            </button>
                            <p className="ea-letter-greeting">
                                {LETTER.greeting}
                            </p>
                            <p className="ea-letter-field ea-letter-read">
                                {shown}
                                {stage === 'typing' && !reduceMotion && (
                                    <span className="ea-letter-caret" />
                                )}
                            </p>
                            <div className="ea-letter-row">
                                <p className="ea-letter-meta">
                                    {LETTER.counter} {pad(index + 1)} /{' '}
                                    {pad(LETTER.messages.length)}
                                </p>
                                {reduceMotion && LETTER.action && (
                                    <InkButton
                                        label={LETTER.action.label}
                                        href={LETTER.action.href}
                                        icon="up-right"
                                    />
                                )}
                            </div>
                        </m.div>
                    ) : (
                        <m.div
                            key={`envelope-${index}`}
                            className="ea-letter-envelope-view"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0, x: '70%', rotate: 8 }}
                            transition={
                                reduceMotion
                                    ? { duration: 0 }
                                    : { duration: 0.9, ease: [0.6, 0, 0.35, 1] }
                            }
                        >
                            <p className="ea-letter-eyebrow">
                                {LETTER.sealing} · {dateLabel}
                            </p>
                            <Envelope date={dateLabel} />
                            {LETTER.action && (
                                <InkButton
                                    label={LETTER.action.label}
                                    href={LETTER.action.href}
                                    icon="up-right"
                                    className="mt-1"
                                />
                            )}
                        </m.div>
                    )}
                </AnimatePresence>
            </div>
        </m.section>
    );
};

const COVER_ART = {
    sunrise: AuthorCoverSunrise,
    lamp: AuthorCoverLamp,
    path: AuthorCoverPath,
    days: AuthorCoverDays,
};

const TURN_SPRING = { stiffness: 160, damping: 20, mass: 0.7 };
const OPEN_SPRING = { stiffness: 90, damping: 17, mass: 0.9 };
const REST = { rotateY: -24, rotateX: 6 };

const FeaturedBook = () => {
    const { BOOK_CARD, BOOKS, MOTION, NAME } = useElias();

    const [index, setIndex] = useState(0);
    const [open, setOpen] = useState(false);
    const [cycled, setCycled] = useState(false);
    const [hovered, setHovered] = useState(false);

    const swapRef = useRef<number | null>(null);
    const shownRef = useRef<{ index: number; ms: number } | null>(null);

    const reduceMotion = useReduce();
    const started = useIntroStarted();
    const onScreen = useHeroOnScreen();
    const { defer, shown: detailsVisible } = useHeroDetails();
    const detailsStarted = started && detailsVisible;
    const finePointer = useMediaQuery(MEDIA.finePointer);
    const pointerX = useMotionValue(0);
    const pointerY = useMotionValue(0);
    const peek = useMotionValue(0);
    const openness = useMotionValue(0);
    const springX = useSpring(pointerX, TURN_SPRING);
    const springY = useSpring(pointerY, TURN_SPRING);
    const springPeek = useSpring(peek, TURN_SPRING);
    const springOpen = useSpring(openness, OPEN_SPRING);

    const rotateY = useTransform(
        [springX, springOpen],
        ([x, o]: number[]) =>
            (REST.rotateY + x * MOTION.bookTilt) * (1 - o) + x * 3 * o,
    );

    const rotateX = useTransform(
        [springY, springOpen],
        ([y, o]: number[]) =>
            (REST.rotateX - y * MOTION.bookTilt * 0.5) * (1 - o) - y * 2 * o,
    );

    const shiftX = useTransform(springOpen, (value) => `${value * 50}%`);
    const scale = useTransform(springOpen, (value) => 1 + value * 0.2);
    const shadowScale = useTransform(springOpen, (value) => 1 + value * 1.1);

    const coverRotate = useTransform(
        [springPeek, springOpen],
        ([p, o]: number[]) => -Math.max(p * MOTION.bookOpen, o * 178),
    );

    const turnActive = finePointer && !reduceMotion;
    const { delays } = MOTION;
    const safeIndex = index % BOOKS.length;
    const book = BOOKS[safeIndex];
    const CoverArt = book.art ? COVER_ART[book.art] : undefined;
    const detailHref = book.href ?? BOOK_CARD.href;

    const coverStyle = {
        rotateY,
        rotateX,
        x: shiftX,
        scale,
        '--ea-cover': book.colors.cover,
        '--ea-cover-type': book.colors.type,
        '--ea-spine': book.colors.spine,
    } as MotionStyle;

    const closeBook = useCallback(() => {
        setOpen(false);
        openness.set(0);
    }, [openness]);

    useEffect(() => {
        if (!open) return;

        const handleKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') closeBook();
        };

        window.addEventListener('keydown', handleKey);

        return () => window.removeEventListener('keydown', handleKey);
    }, [open, closeBook]);

    useEffect(() => {
        return () => {
            if (swapRef.current) window.clearTimeout(swapRef.current);
        };
    }, []);

    const handleClick = () => {
        peek.set(0);

        if (!open) {
            setOpen(true);

            if (reduceMotion) springOpen.jump(1);

            openness.set(1);

            return;
        }

        closeBook();

        if (reduceMotion) springOpen.jump(0);

        if (BOOKS.length > 1) {
            swapRef.current = window.setTimeout(
                () => {
                    setCycled(true);
                    setIndex((current) => (current + 1) % BOOKS.length);
                },
                reduceMotion ? 0 : 650,
            );
        }
    };

    useEffect(() => {
        if (
            !detailsStarted ||
            hovered ||
            open ||
            reduceMotion ||
            !onScreen ||
            BOOKS.length <= 1
        )
            return;

        const shown =
            shownRef.current?.index === safeIndex ? shownRef.current.ms : 0;
        const begun = performance.now() - shown;

        const timer = window.setTimeout(
            () => {
                setCycled(true);
                setIndex((current) => (current + 1) % BOOKS.length);
            },
            Math.max(0, MOTION.bookCycle * 1000 - shown),
        );

        return () => {
            shownRef.current = { index: safeIndex, ms: performance.now() - begun };
            window.clearTimeout(timer);
        };
    }, [
        detailsStarted,
        hovered,
        open,
        reduceMotion,
        onScreen,
        safeIndex,
        BOOKS.length,
        MOTION.bookCycle,
    ]);

    useEffect(() => {
        shownRef.current = null;
    }, [hovered, open]);

    const handlePointerEnter = () => {
        setHovered(true);

        if (turnActive && !open) peek.set(1);
    };

    const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
        if (!turnActive) return;

        const rect = event.currentTarget.getBoundingClientRect();

        pointerX.set(((event.clientX - rect.left) / rect.width) * 2 - 1);
        pointerY.set(((event.clientY - rect.top) / rect.height) * 2 - 1);
    };

    const handlePointerLeave = () => {
        setHovered(false);
        pointerX.set(0);
        pointerY.set(0);
        peek.set(0);
    };

    const arrowLabel = `${BOOK_CARD.readPrefix ?? 'Buka'} ${book.title}`;

    return (
        <figure
            className={cn(
                'ea-book',
                defer && 'reveal',
                defer && detailsVisible && 'is-visible',
            )}
            style={
                defer ? ({ '--reveal-delay': '300ms' } as CSSProperties) : undefined
            }
        >
            <m.button
                type="button"
                data-cursor="read"
                aria-expanded={open}
                aria-label={`${open ? BOOK_CARD.close : BOOK_CARD.open} ${book.title}`}
                className="ea-book-frame block w-full overflow-hidden"
                initial={defer ? false : { clipPath: 'inset(0% 0% 100% 0%)' }}
                animate={
                    defer
                        ? undefined
                        : started
                          ? { clipPath: 'inset(0% 0% 0% 0%)' }
                          : undefined
                }
                transition={defer ? undefined : reveal(reduceMotion, delays.book, 1.05)}
                onPointerEnter={handlePointerEnter}
                onPointerMove={handlePointerMove}
                onPointerLeave={handlePointerLeave}
                onClick={handleClick}
            >
                <span aria-hidden className="ea-book-stage">
                    <m.span
                        className="ea-book-shadow"
                        style={{ scaleX: shadowScale }}
                    />

                    <AnimatePresence initial={false}>
                        <m.span
                            key={safeIndex}
                            className="ea-book-slot"
                            initial={{ transform: 'translateX(100%)' }}
                            animate={{ transform: 'translateX(0%)' }}
                            exit={{ transform: 'translateX(-100%)' }}
                            transition={
                                reduceMotion
                                    ? { duration: 0 }
                                    : { duration: 0.9, ease: [0.65, 0, 0.35, 1] }
                            }
                        >
                            <m.span
                                className="ea-book-3d"
                                style={coverStyle}
                                initial={
                                    defer || cycled
                                        ? false
                                        : { y: '18%', opacity: 0 }
                                }
                                animate={
                                    defer
                                        ? undefined
                                        : started
                                          ? { y: '0%', opacity: 1 }
                                          : undefined
                                }
                                transition={
                                    defer
                                        ? undefined
                                        : reveal(
                                              reduceMotion,
                                              delays.book + 0.35,
                                              1.1,
                                          )
                                }
                            >
                                <span className="ea-book-back" />
                                <span className="ea-book-edge" />
                                <span className="ea-book-spine">
                                    <span>{book.title}</span>
                                </span>
                                <span className="ea-book-page">
                                    <span className="ea-book-page-text">
                                        {book.text}
                                    </span>
                                    <span className="ea-book-folio">
                                        {BOOK_CARD.folio}
                                    </span>
                                </span>
                                <span className="ea-book-hinge">
                                    <m.span
                                        className="ea-book-cover"
                                        style={{ rotateY: coverRotate }}
                                    >
                                        <span className="ea-book-cover-front">
                                            {book.thumbnailUrl ? (
                                                <>
                                                    <img
                                                        src={book.thumbnailUrl}
                                                        alt=""
                                                        className="ea-book-art object-cover"
                                                    />
                                                    <span className="ea-book-thumb-scrim" />
                                                </>
                                            ) : (
                                                CoverArt && (
                                                    <CoverArt className="ea-book-art" />
                                                )
                                            )}
                                            <span className="ea-book-title font-ea-display">
                                                {book.coverLines.map(
                                                    (line, lineIndex) => (
                                                        <span
                                                            key={`${line}-${lineIndex}`}
                                                            className="block"
                                                        >
                                                            {line}
                                                        </span>
                                                    ),
                                                )}
                                            </span>
                                            <span className="ea-book-byline">
                                                <span>
                                                    {`${NAME.first} ${NAME.last}`.trim()}
                                                </span>
                                            </span>
                                        </span>
                                        <span className="ea-book-cover-inside">
                                            <span className="ea-book-page-chapter">
                                                {book.chapter}
                                            </span>
                                            <span className="ea-book-inside-title font-ea-display">
                                                {book.chapterTitle}
                                            </span>
                                        </span>
                                    </m.span>
                                </span>
                            </m.span>
                        </m.span>
                    </AnimatePresence>
                </span>
            </m.button>
            <p className="sr-only" aria-live="polite">
                {open
                    ? `${book.title}. ${book.chapter}: ${book.chapterTitle}. ${book.text}`
                    : ''}
            </p>

            <figcaption className="ea-book-caption flex items-center gap-3">
                <m.span
                    className="ea-book-label text-ea-ink mr-auto shrink-0 text-[15px] font-medium whitespace-nowrap"
                    initial={
                        defer ? false : { opacity: 0, transform: 'translateX(-12px)' }
                    }
                    animate={
                        defer
                            ? undefined
                            : started
                              ? { opacity: 1, transform: 'translateX(0px)' }
                              : undefined
                    }
                    transition={
                        defer ? undefined : reveal(reduceMotion, delays.book + 0.45, 0.8)
                    }
                >
                    <m.span
                        key={safeIndex}
                        className="block truncate"
                        initial={{ opacity: 0, transform: 'translateY(6px)' }}
                        animate={{ opacity: 1, transform: 'translateY(0px)' }}
                    >
                        {book.label}
                    </m.span>
                </m.span>
                <m.span
                    className="ea-book-topics text-ea-muted font-ea-mono min-w-0 shrink text-[12px] whitespace-nowrap"
                    initial={defer ? false : { opacity: 0 }}
                    animate={defer ? undefined : started ? { opacity: 1 } : undefined}
                    transition={
                        defer ? undefined : reveal(reduceMotion, delays.book + 0.6, 0.8)
                    }
                >
                    <m.span
                        key={safeIndex}
                        className="block truncate"
                        initial={{ opacity: 0, transform: 'translateY(6px)' }}
                        animate={{ opacity: 1, transform: 'translateY(0px)' }}
                    >
                        {book.topics.map((topic, position) => (
                            <Fragment key={`${topic}-${position}`}>
                                {position > 0 && (
                                    <span aria-hidden className="text-ea-accent">
                                        {' / '}
                                    </span>
                                )}
                                {topic}
                            </Fragment>
                        ))}
                    </m.span>
                </m.span>
                <Link
                    href={detailHref}
                    prefetch
                    aria-label={arrowLabel}
                    className="ea-book-arrow relative inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full"
                >
                    <m.span
                        className="ea-cta-mark ea-cta-diagonal"
                        initial={
                            defer ? false : { transform: 'scale(0) rotate(-90deg)' }
                        }
                        animate={
                            defer
                                ? undefined
                                : started
                                  ? { transform: 'scale(1) rotate(0deg)' }
                                  : undefined
                        }
                        transition={
                            defer
                                ? undefined
                                : reveal(
                                      reduceMotion,
                                      delays.book + 0.7,
                                      0.7,
                                  )
                        }
                    >
                        <ArrowUpRightIcon
                            aria-hidden
                            className="ea-cta-arrow ea-cta-arrow-out"
                            strokeWidth={2}
                        />
                        <ArrowUpRightIcon
                            aria-hidden
                            className="ea-cta-arrow ea-cta-arrow-in"
                            strokeWidth={2}
                        />
                    </m.span>
                </Link>
            </figcaption>
        </figure>
    );
};

const DEPTH_SPRING = { stiffness: 50, damping: 18, mass: 0.9 };
const SPOT_SPRING = { stiffness: 380, damping: 36, mass: 0.6 };

const HeroSection = () => {
    const {
        BOOKS,
        IMAGES,
        LETTER: letter,
        MARQUEE,
        MOTION,
        NAME,
        OUTLINE_LAST_LETTERS,
        REDUCED,
        SPLASH_KEY,
        SHOW_CURSOR,
        DEFER_DETAILS_ON_SCROLL,
        DETAILS_REVEALED,
        SCROLL_CUE_LABEL,
    } = useElias();

    const [splashAlreadySeen] = useState(() =>
        hasSeenSplashSession(SPLASH_KEY),
    );
    const [opened, setOpened] = useState(() => splashAlreadySeen);
    const [spotReady, setSpotReady] = useState(false);
    const [onScreen, setOnScreen] = useState(true);

    const sectionRef = useRef<HTMLElement>(null);
    const canvasRef = useRef<HTMLDivElement>(null);
    const spotOpenRef = useRef(false);

    const reduceMotion = useReduce();
    const finePointer = useMediaQuery(MEDIA.finePointer);
    const composition = useMediaQuery(MEDIA.composition);
    const mediaReduced = useMediaQuery(MEDIA.reducedMotion);
    const prefersReduced = REDUCED ?? mediaReduced;
    const pointerX = useMotionValue(0);
    const pointerY = useMotionValue(0);
    const depthX = useSpring(pointerX, DEPTH_SPRING);
    const depthY = useSpring(pointerY, DEPTH_SPRING);
    const firstX = useTransform(depthX, (value) => value * -MOTION.depth.first);
    const firstY = useTransform(
        depthY,
        (value) => value * -MOTION.depth.first * 0.4,
    );
    const lastX = useTransform(depthX, (value) => value * -MOTION.depth.last);
    const lastY = useTransform(
        depthY,
        (value) => value * -MOTION.depth.last * 0.3,
    );
    const portraitX = useTransform(
        depthX,
        (value) => value * MOTION.depth.portrait,
    );

    const spotX = useMotionValue(0);
    const spotY = useMotionValue(0);
    const spotRadius = useMotionValue(0);
    const spotCentreX = useSpring(spotX, SPOT_SPRING);
    const spotCentreY = useSpring(spotY, SPOT_SPRING);
    const spotXVar = useMotionTemplate`${spotCentreX}px`;
    const spotYVar = useMotionTemplate`${spotCentreY}px`;
    const spotRadiusVar = useMotionTemplate`${spotRadius}px`;

    const { delays, spotlight } = MOTION;
    const depthActive = finePointer && !reduceMotion;
    const spotActive = depthActive && composition && spotReady;
    const started = opened || prefersReduced;
    const cursorActive = finePointer && !prefersReduced && SHOW_CURSOR;
    const showSplash = !prefersReduced && !splashAlreadySeen;

    const spotStyle = {
        '--ea-spot-x': spotXVar,
        '--ea-spot-y': spotYVar,
        '--ea-spot-r': spotRadiusVar,
    } as MotionStyle;

    useEffect(() => {
        if (!started) return;

        const timer = window.setTimeout(
            () => setSpotReady(true),
            spotlight.readyAfter * 1000,
        );

        return () => window.clearTimeout(timer);
    }, [started, spotlight.readyAfter]);

    useEffect(() => {
        const section = sectionRef.current;

        if (!section) return;

        let visible = true;

        const update = () => setOnScreen(visible && !document.hidden);

        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            update();
        });

        observer.observe(section);
        document.addEventListener('visibilitychange', update);

        return () => {
            observer.disconnect();
            document.removeEventListener('visibilitychange', update);
        };
    }, []);

    const handleSplashOpen = useCallback(() => {
        markSplashSeenSession(SPLASH_KEY);
        setOpened(true);
    }, [SPLASH_KEY]);

    const handleScrollCueClick = useCallback(() => {
        window.scrollTo({
            top: Math.max(96, Math.round(window.innerHeight * 0.25)),
            behavior: prefersReduced ? 'auto' : 'smooth',
        });
    }, [prefersReduced]);

    const deferDetails = DEFER_DETAILS_ON_SCROLL && !prefersReduced;
    const detailsShown = !deferDetails || DETAILS_REVEALED;

    const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
        if (!depthActive) return;

        pointerX.set((event.clientX / window.innerWidth) * 2 - 1);
        pointerY.set((event.clientY / window.innerHeight) * 2 - 1);

        if (!spotActive || !canvasRef.current) return;

        const rect = canvasRef.current.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        if (!spotOpenRef.current) {
            spotOpenRef.current = true;

            if (spotRadius.get() < 1) {
                spotCentreX.jump(x);
                spotCentreY.jump(y);
            }

            void animate(spotRadius, spotlight.radius, {
                duration: 0.6,
                ease: EASE,
            });
        }

        spotX.set(x);
        spotY.set(y);
    };

    const handlePointerLeave = () => {
        pointerX.set(0);
        pointerY.set(0);
        spotOpenRef.current = false;
        void animate(spotRadius, 0, { duration: 0.45, ease: EASE });
    };

    return (
        <section
            ref={sectionRef}
            id="top"
            aria-label={`${NAME.first} ${NAME.last}`}
            className={cn(
                'ea-hero bg-ea-page text-ea-ink font-ea-sans relative w-full overflow-x-clip',
                MARQUEE && 'ea-hero--marquee',
                cursorActive && 'ea-has-cursor',
            )}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
        >
            <AuthorInkFilters />
            {cursorActive && <HeroInkCursor />}
            {showSplash && <InkSplash onOpen={handleSplashOpen} />}

            <IntroContext.Provider value={started}>
                <HeroNavbar />

                <div className={cn(MARQUEE ? 'w-full' : 'ea-wrap', 'ea-stage')}>
                    <m.div
                        ref={canvasRef}
                        className="ea-canvas"
                        style={spotStyle}
                    >
                        <div className="ea-figure">
                            <div className="ea-layer ea-layer-name ea-layer-base">
                                <h1 className="ea-name font-ea-display font-black uppercase">
                                    {!MARQUEE && (
                                        <span className="sr-only">{`${NAME.first} ${NAME.last}`}</span>
                                    )}

                                    {MARQUEE ? (
                                        <>
                                            <span className="ea-name-first ea-name-first--marquee overflow-hidden text-ea-accent">
                                                <m.span
                                                    className="block"
                                                    style={{ y: firstY }}
                                                >
                                                    <MarqueeNameRow
                                                        text={NAME.first}
                                                    />
                                                </m.span>
                                            </span>
                                            <span className="ea-name-last ea-name-last--marquee text-ea-ink overflow-hidden">
                                                <m.span
                                                    className="block"
                                                    style={{ y: lastY }}
                                                >
                                                    <MarqueeNameRow
                                                        text={NAME.last}
                                                        outlineLetters={
                                                            OUTLINE_LAST_LETTERS
                                                        }
                                                    />
                                                </m.span>
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <m.span
                                                className="ea-name-first text-ea-accent"
                                                style={{ x: firstX, y: firstY }}
                                            >
                                                <MaskedWord
                                                    text={NAME.first}
                                                    delay={delays.first}
                                                    from="below"
                                                />
                                            </m.span>
                                            <m.span
                                                className="ea-name-last text-ea-ink"
                                                style={{ x: lastX, y: lastY }}
                                            >
                                                <MaskedWord
                                                    text={NAME.last}
                                                    delay={delays.last}
                                                    from="above"
                                                    reverse
                                                />
                                            </m.span>
                                        </>
                                    )}
                                </h1>
                            </div>

                            {MARQUEE ? (
                                <div
                                    aria-hidden="true"
                                    className="ea-layer ea-layer-name ea-layer-ink"
                                    style={{
                                        visibility: spotActive
                                            ? 'visible'
                                            : 'hidden',
                                    }}
                                >
                                    <div className="ea-name font-ea-display font-black uppercase">
                                        <span className="ea-name-first ea-name-first--marquee ea-ink-first overflow-hidden">
                                            <m.span
                                                className="block"
                                                style={{ y: firstY }}
                                            >
                                                <MarqueeNameRow
                                                    text={NAME.first}
                                                    isSpotlight
                                                />
                                            </m.span>
                                        </span>
                                        <span className="ea-name-last ea-name-last--marquee ea-ink-last overflow-hidden">
                                            <m.span
                                                className="block"
                                                style={{ y: lastY }}
                                            >
                                                <MarqueeNameRow
                                                    text={NAME.last}
                                                    outlineLetters={
                                                        OUTLINE_LAST_LETTERS
                                                    }
                                                    isSpotlight
                                                />
                                            </m.span>
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                spotActive && (
                                    <div
                                        aria-hidden
                                        className="ea-layer ea-layer-name ea-layer-ink"
                                    >
                                        <div className="ea-name font-ea-display font-black uppercase">
                                            <m.span
                                                className="ea-name-first ea-ink-first"
                                                style={{ x: firstX, y: firstY }}
                                            >
                                                {NAME.first}
                                            </m.span>
                                            <m.span
                                                className="ea-name-last ea-ink-last"
                                                style={{ x: lastX, y: lastY }}
                                            >
                                                {NAME.last}
                                            </m.span>
                                        </div>
                                    </div>
                                )
                            )}

                            <div className="ea-layer ea-layer-portrait ea-layer-base">
                                {IMAGES.portrait &&
                                    (MARQUEE ? (
                                        <div className="ea-portrait-slot pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2">
                                            <m.img
                                                src={IMAGES.portrait.src}
                                                alt={IMAGES.portrait.alt}
                                                width={IMAGES.portrait.width}
                                                height={IMAGES.portrait.height}
                                                fetchPriority="high"
                                                decoding="async"
                                                className="h-full w-auto max-w-none origin-bottom object-contain object-bottom"
                                                initial={{
                                                    clipPath:
                                                        'inset(100% 0% 0% 0%)',
                                                    scale: 1.06,
                                                }}
                                                animate={
                                                    started
                                                        ? {
                                                              clipPath:
                                                                  'inset(0% 0% 0% 0%)',
                                                              scale: 1,
                                                          }
                                                        : undefined
                                                }
                                                transition={reveal(
                                                    reduceMotion,
                                                    delays.portrait,
                                                    1.3,
                                                )}
                                            />
                                        </div>
                                    ) : (
                                        <m.img
                                            src={IMAGES.portrait.src}
                                            alt={IMAGES.portrait.alt}
                                            width={IMAGES.portrait.width}
                                            height={IMAGES.portrait.height}
                                            fetchPriority="high"
                                            decoding="async"
                                            className="ea-portrait origin-bottom"
                                            style={{ x: portraitX }}
                                            initial={{
                                                clipPath:
                                                    'inset(100% 0% 0% 0%)',
                                                scale: 1.06,
                                            }}
                                            animate={
                                                started
                                                    ? {
                                                          clipPath:
                                                              'inset(0% 0% 0% 0%)',
                                                          scale: 1,
                                                      }
                                                    : undefined
                                            }
                                            transition={reveal(
                                                reduceMotion,
                                                delays.portrait,
                                                1.3,
                                            )}
                                        />
                                    ))}
                            </div>

                            {spotActive && IMAGES.portrait && (
                                <div
                                    aria-hidden
                                    className="ea-layer ea-layer-portrait ea-layer-ink"
                                >
                                    {MARQUEE ? (
                                        <div className="ea-portrait-slot pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2">
                                            <m.img
                                                src={IMAGES.portrait.src}
                                                alt=""
                                                width={IMAGES.portrait.width}
                                                height={IMAGES.portrait.height}
                                                decoding="async"
                                                className="ea-ink-portrait h-full w-auto max-w-none object-contain object-bottom"
                                            />
                                        </div>
                                    ) : (
                                        <m.img
                                            src={IMAGES.portrait.src}
                                            alt=""
                                            width={IMAGES.portrait.width}
                                            height={IMAGES.portrait.height}
                                            decoding="async"
                                            className="ea-portrait ea-ink-portrait"
                                            style={{ x: portraitX }}
                                        />
                                    )}
                                </div>
                            )}
                        </div>

                        <DetailsContext.Provider
                            value={{ defer: deferDetails, shown: detailsShown }}
                        >
                            <AuthorIntro />
                            <OnScreenContext.Provider value={onScreen}>
                                {letter.messages.length > 0 && <TomorrowLetter />}
                                {BOOKS.length > 0 && <FeaturedBook />}
                            </OnScreenContext.Provider>
                            <SocialLinks />
                        </DetailsContext.Provider>
                    </m.div>
                </div>

                {deferDetails && (
                    <button
                        type="button"
                        aria-label="Gulir ke bawah untuk melihat konten"
                        aria-hidden={detailsShown}
                        tabIndex={detailsShown ? -1 : 0}
                        onClick={handleScrollCueClick}
                        className={cn(
                            'ea-scroll-cue',
                            detailsShown && 'is-hidden',
                        )}
                    >
                        <span>{SCROLL_CUE_LABEL}</span>
                        <ArrowDownIcon
                            aria-hidden
                            className="ea-scroll-cue-arrow h-3.5 w-3.5"
                            strokeWidth={2}
                        />
                    </button>
                )}
            </IntroContext.Provider>
        </section>
    );
};

/* ----------------------------- Root ----------------------------- */

const FILL = { width: '100%' } as const;

export const BLOCK_CSS = `
[data-slot='elias'],
.ea-hero {
  --color-ea-page: var(--bg);
  --color-ea-accent: var(--primary, #ff4a2b);
  --color-ea-ink: var(--text);
  --color-ea-muted: var(--text-muted);
  --color-ea-sheet: var(--surface);
  --color-ea-paper: var(--surface-2);

  --font-ea-display: 'Inter', ui-sans-serif, system-ui, sans-serif;
  --font-ea-sans: 'Figtree', ui-sans-serif, system-ui, sans-serif;
  --font-ea-mono: 'IBM Plex Mono', ui-monospace, 'Courier New', monospace;
}

.ea-hero {
  --ea-gutter: 16px;
  --ea-nav-h: 84px;
  --ea-w: min(100cqw - 2 * var(--ea-gutter), 1440px);
  container-type: inline-size;
  min-height: 100svh;
  overflow: clip;
}

@media (min-width: 640px) {
  .ea-hero {
    --ea-gutter: 24px;
  }
}

@media (min-width: 1024px) {
  .ea-hero {
    --ea-gutter: 40px;
  }
}

.ea-nav {
  container-type: inline-size;
  display: grid;
  grid-template-columns: repeat(4, auto);
  justify-content: space-between;
  align-items: center;
  row-gap: 6px;
  padding-block: 14px 6px;
}

.ea-nav-logo {
  grid-row: 1;
  grid-column: 1 / -1;
  justify-self: center;
}

.ea-nav-cta {
  grid-row: 1;
  grid-column: 1 / -1;
  justify-self: end;
}

.ea-nav-left,
.ea-nav-right {
  display: contents;
  white-space: nowrap;
}

.ea-nav-left > li,
.ea-nav-right > li {
  grid-row: 2;
}

@media (max-width: 1023px) {
  .ea-nav-cta .ea-cta {
    gap: 0;
    padding: 4px;
  }

  .ea-nav-cta .ea-cta-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

.ea-nav-status {
  display: none;
}

.ea-roll {
  position: relative;
  display: inline-block;
  overflow: hidden;
  line-height: 1.25;
}

.ea-roll > span {
  display: block;
  transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

.ea-roll > span + span {
  position: absolute;
  inset: 0;
  transform: translateY(100%);
}

@media (hover: hover) {
  .ea-nav-link:hover .ea-roll > span:first-child {
    transform: translateY(-100%);
  }

  .ea-nav-link:hover .ea-roll > span + span {
    transform: translateY(0);
  }
}

.ea-nav-link {
  font-size: clamp(12px, 3.4vw, 13px);
  letter-spacing: 0.06em;
}

.ea-nav-link[aria-current='page']::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.ea-nav-logo {
  font-size: 28px;
}

@media (min-width: 640px) {
  .ea-nav {
    --ea-nav-u: calc(100cqw / 1280);
    --ea-nav-gap: clamp(16px, 2.6vw, 28px);
    grid-template-columns: 1fr auto 1fr;
    grid-template-areas: 'left logo right';
    justify-content: normal;
    height: var(--ea-nav-h);
    padding-block: 0;
  }

  .ea-nav-logo {
    grid-area: logo;
  }

  .ea-nav-left,
  .ea-nav-right {
    display: flex;
  }

  .ea-nav-left {
    grid-area: left;
    justify-self: end;
    gap: var(--ea-nav-gap);
    margin-right: var(--ea-nav-gap);
  }

  .ea-nav-right {
    grid-area: right;
    justify-self: start;
    gap: var(--ea-nav-gap);
    margin-left: var(--ea-nav-gap);
  }

  .ea-nav-cta {
    grid-area: right;
  }

  .ea-nav-link {
    font-size: clamp(13px, 14 * var(--ea-nav-u), 15px);
  }

  .ea-nav-logo {
    font-size: clamp(26px, 29 * var(--ea-nav-u), 32px);
  }
}

@media (min-width: 1024px) {
  .ea-nav {
    --ea-nav-gap: clamp(32px, 54 * var(--ea-nav-u), 72px);
  }
}

@media (min-width: 1280px) {
  .ea-nav-status {
    grid-area: left;
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--color-ea-muted);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .ea-nav-status-dot {
    position: relative;
    width: 7px;
    height: 7px;
    margin-right: 2px;
    border-radius: 50%;
    background: var(--color-ea-accent);
  }

  .ea-nav-status-dot::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: var(--color-ea-accent);
    animation: ea-breathe 2.4s cubic-bezier(0.16, 1, 0.3, 1) infinite;
  }
}

.ea-cta {
  --ea-cta-mark: 34px;
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  gap: 14px;
  min-height: 44px;
  padding-inline: 20px 5px;
  overflow: hidden;
  border: 1px solid rgb(23 20 18 / 0.4);
  border-radius: 999px;
  color: var(--color-ea-ink);
  background: transparent;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
  transition:
    color 0.4s cubic-bezier(0.16, 1, 0.3, 1),
    border-color 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.ea-cta::before {
  content: '';
  position: absolute;
  z-index: -1;
  top: 50%;
  right: calc(5px + var(--ea-cta-mark) / 2);
  width: var(--ea-cta-mark);
  height: var(--ea-cta-mark);
  margin: calc(var(--ea-cta-mark) / -2) calc(var(--ea-cta-mark) / -2) 0 0;
  border-radius: 50%;
  background: var(--color-ea-ink);
  transform: scale(0);
  transition: transform 0.65s cubic-bezier(0.16, 1, 0.3, 1);
}

.ea-cta-mark {
  position: relative;
  display: grid;
  place-items: center;
  width: var(--ea-cta-mark);
  height: var(--ea-cta-mark);
  overflow: hidden;
  border-radius: 50%;
  background: var(--color-ea-accent);
  color: var(--color-ea-page);
  transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.ea-cta-arrow {
  position: absolute;
  width: 44%;
  height: 44%;
  transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

.ea-cta-arrow-in {
  transform: translateX(-160%);
}

.ea-cta-diagonal .ea-cta-arrow-in {
  transform: translate(-160%, 160%);
}

.ea-cta:disabled {
  opacity: 0.4;
}

@media (hover: hover) {
  .ea-cta:not(:disabled):hover {
    border-color: var(--color-ea-ink);
    color: var(--color-ea-page);
  }

  .ea-cta:not(:disabled):hover::before {
    transform: scale(14);
  }

  .ea-cta:not(:disabled):hover .ea-cta-mark {
    transform: scale(1.06);
  }

  .ea-cta:not(:disabled):hover .ea-cta-arrow-out {
    transform: translateX(160%);
  }

  .ea-cta-diagonal:not(:disabled):hover .ea-cta-arrow-out {
    transform: translate(160%, -160%);
  }

  .ea-cta:not(:disabled):hover .ea-cta-arrow-in {
    transform: translate(0, 0);
  }
}

.ea-cta:focus-visible {
  border-color: var(--color-ea-ink);
  color: var(--color-ea-page);
  outline: 2px solid var(--color-ea-accent);
  outline-offset: 3px;
}

.ea-cta:focus-visible::before {
  transform: scale(14);
}

.ea-stage {
  padding-block: 12px 40px;
}

.ea-canvas {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas:
    'figure'
    'intro'
    'pad'
    'book'
    'socials';
  row-gap: 40px;
}

.ea-figure {
  grid-area: figure;
  position: relative;
  container-type: inline-size;
}

.ea-layer {
  display: contents;
}

.ea-ink-first,
.ea-ink-last {
  color: var(--color-ea-accent);
  filter: url(#ea-ink-outline);
}

.ea-ink-last {
  color: var(--color-ea-ink);
}

.ea-ink-portrait {
  filter: url(#ea-ink-duotone);
}

.ea-name {
  position: relative;
  z-index: 0;
  display: flex;
  flex-direction: column;
  line-height: 0.8;
  --ea-mask-top: 0.015em;
  --ea-mask-bottom: 0.015em;
}

.ea-name-first,
.ea-name-last {
  letter-spacing: 0.02em;
}

.ea-name-first--marquee,
.ea-name-last--marquee {
  width: 100%;
  margin-left: 0;
  margin-right: 0;
  padding-block: 0.14em;
  margin-block: -0.14em;
}

.ea-marquee-track {
  display: flex;
  width: max-content;
  will-change: transform;
  animation: ea-marquee-rtl 22s linear infinite;
}

@keyframes ea-marquee-rtl {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(-25%, 0, 0);
  }
}

.ea-name-last--marquee {
  align-self: stretch;
}

.ea-letter-mask {
  clip-path: inset(var(--ea-mask-top) -0.25em var(--ea-mask-bottom) -0.25em);
}

.ea-name-first {
  font-size: 25.5cqw;
  margin-left: -0.039em;
}

.ea-name-last {
  align-self: flex-end;
  font-size: 16.5cqw;
  margin-right: -0.04em;
}

.ea-figure::after {
  content: '';
  display: block;
  width: 64cqw;
  height: 60cqw;
  margin: 3cqw 0 0 auto;
  border-radius: 10px 10px 0 0;
  background: var(--color-ea-paper);
}

.ea-portrait {
  position: absolute;
  z-index: 1;
  top: 12cqw;
  left: -3cqw;
  height: calc(100% - 12cqw);
  width: auto;
  max-width: none;
}

.ea-intro {
  grid-area: intro;
}

.ea-intro-roles {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75em;
  font-size: 11px;
  letter-spacing: 0.2em;
  margin-bottom: 14px;
}

.ea-intro-headline {
  font-size: 24px;
  line-height: 1.14;
  letter-spacing: -0.01em;
  margin-bottom: 22px;
}

.ea-intro-rule {
  width: 52px;
  height: 2px;
  margin-bottom: 22px;
}

.ea-intro-description {
  max-width: 280px;
  font-size: 16px;
  line-height: 1.6;
}

.ea-book {
  grid-area: book;
}

.ea-book-frame {
  position: relative;
  aspect-ratio: 324 / 207;
  border: 1px solid rgb(23 20 18 / 0.14);
  border-radius: 10px;
  background: var(--color-ea-paper);
  container-type: size;
}

.ea-book-caption {
  margin-top: 12px;
}

.ea-socials {
  grid-area: socials;
}

@media (min-width: 640px) {
  .ea-canvas {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-areas:
      'figure figure'
      'intro book'
      'pad pad'
      'socials socials';
    column-gap: 32px;
  }

  .ea-figure::after {
    height: 48cqw;
  }
}

.ea-pad {
  grid-area: pad;
  position: relative;
}

.ea-pad-inner {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 380px;
}

.ea-letter-sheet,
.ea-letter-envelope-view {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
}

.ea-letter-sheet {
  padding: 24px 22px 18px;
  border: 1px solid rgb(23 20 18 / 0.18);
  border-radius: 4px;
  background: var(--surface);
}

.ea-letter-eyebrow {
  padding-right: 76px;
  color: var(--color-ea-muted);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}

.ea-letter-stamp {
  position: absolute;
  top: 14px;
  right: 14px;
  display: grid;
  place-items: center;
  width: 72px;
  height: 72px;
  padding: 0 0 0 0.16em;
  border: 2px solid var(--color-ea-accent);
  border-radius: 50%;
  background: transparent;
  color: var(--color-ea-accent);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1.3;
  text-align: center;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  transform: rotate(12deg);
  opacity: 0.45;
  transition:
    transform 0.45s cubic-bezier(0.16, 1, 0.3, 1),
    background-color 0.3s,
    color 0.3s,
    opacity 0.4s;
}

.ea-letter-stamp.is-ready {
  opacity: 1;
}

.ea-letter-stamp.is-pressed {
  background: var(--color-ea-accent);
  color: var(--color-ea-page);
  transform: rotate(0deg) scale(0.86);
}

.ea-letter-greeting {
  display: block;
  margin-top: 18px;
  color: var(--color-ea-ink);
  font-family: var(--font-ea-mono);
  font-size: 16px;
}

.ea-letter-field {
  flex: 1;
  width: 100%;
  min-height: 84px;
  margin-top: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-ea-ink);
  font-family: var(--font-ea-mono);
  font-size: 16px;
  line-height: 1.65;
}

.ea-letter-read {
  white-space: pre-wrap;
}

.ea-letter-caret {
  display: inline-block;
  width: 0.55em;
  height: 1.1em;
  margin-left: 2px;
  background: var(--color-ea-accent);
  vertical-align: -0.2em;
  animation: ea-caret 1s steps(2, jump-none) infinite;
}

@keyframes ea-caret {
  50% {
    opacity: 0;
  }
}

.ea-letter-meta {
  margin-top: auto;
  color: var(--color-ea-muted);
  font-family: var(--font-ea-mono);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.ea-letter-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  margin-top: auto;
}

.ea-letter-row .ea-letter-meta {
  margin-top: 0;
}

.ea-letter-envelope-view {
  align-items: center;
  justify-content: center;
  gap: 16px;
  text-align: center;
}

.ea-letter-envelope-view .ea-letter-eyebrow {
  padding-right: 0;
}

.ea-envelope {
  position: relative;
  display: block;
  width: min(100%, 300px);
  aspect-ratio: 1.62;
  border: 1px solid rgb(23 20 18 / 0.22);
  border-radius: 6px;
  background: var(--surface);
  container-type: inline-size;
  perspective: 900px;
}

.ea-envelope > span {
  position: absolute;
}

.ea-envelope-letter {
  inset: 6% 7% auto;
  height: 86%;
  border: 1px solid rgb(23 20 18 / 0.14);
  border-radius: 3px;
  background: var(--color-ea-page);
}

.ea-envelope-side {
  inset: 0;
  border-radius: 6px;
  background: var(--surface);
}

.ea-envelope-left {
  clip-path: polygon(0 0, 52% 56%, 0 100%);
}

.ea-envelope-right {
  clip-path: polygon(100% 0, 48% 56%, 100% 100%);
}

.ea-envelope-bottom {
  inset: 0;
  border-radius: 6px;
  background: var(--surface);
  clip-path: polygon(0 100%, 50% 47%, 100% 100%);
}

.ea-envelope-flap {
  inset: 0 0 auto;
  height: 60%;
  transform-origin: top center;
}

.ea-envelope-flap-shape {
  position: absolute;
  inset: 0;
  border-radius: 6px 6px 0 0;
  background: var(--surface-2);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}

.ea-wax-seal {
  top: 60%;
  left: 50%;
  display: grid;
  place-items: center;
  width: 17cqw;
  aspect-ratio: 1;
  margin: -8.5cqw 0 0 -8.5cqw;
  border-radius: 50%;
  background: var(--color-ea-accent);
  border: 1.5px solid var(--color-ea-ink);
  color: var(--color-ea-page);
  font-size: 7.5cqw;
  font-weight: 900;
  line-height: 1;
}

.ea-postmark {
  right: 7%;
  bottom: 9%;
  display: grid;
  place-items: center;
  align-content: center;
  width: 23cqw;
  aspect-ratio: 1;
  border: 0.5cqw solid var(--color-ea-accent);
  border-radius: 50%;
  color: var(--color-ea-accent);
  font-size: 2.6cqw;
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  opacity: 0.9;
}

.ea-postmark::before {
  content: '';
  position: absolute;
  inset: 7%;
  border: 0.25cqw solid currentColor;
  border-radius: 50%;
}

.ea-postmark-date {
  font-family: var(--font-ea-mono);
  font-weight: 400;
  letter-spacing: 0.04em;
}

@media (min-width: 1024px) and (min-aspect-ratio: 5/4) {
  .ea-hero {
    display: grid;
    grid-template-rows: auto 1fr;
  }

  .ea-stage {
    position: relative;
    min-height: calc(var(--ea-w) * 621 / 1600 + 40px);
    padding: 0;
  }

  .ea-canvas {
    --ea-u: max(min(100cqw / 1280, (100cqh - 40px) / 621), 100cqw / 1600);
    --ea-slack: max(0px, 100cqh - 685 * var(--ea-u));
    --ea-head: calc(108 * var(--ea-u));
    --ea-portrait-zoom: 1.07;
    --ea-portrait-max: max(750 * var(--ea-u), 640px);
    --ea-portrait-left: max(100cqw - 1100 * var(--ea-u), 205px);
    --ea-top: max(10 * var(--ea-u) + var(--ea-slack) * 0.15, 100cqh - var(--ea-portrait-max) - var(--ea-head));
    --ea-portrait-h: min(100cqh - var(--ea-top) - var(--ea-head), var(--ea-portrait-max));
    --ea-last-top: calc(var(--ea-top) + 242 * var(--ea-u));
    --ea-last-base: calc(var(--ea-top) + 406 * var(--ea-u));
    position: absolute;
    inset: 0;
    display: block;
    container-type: size;
  }

  .ea-figure {
    display: contents;
  }

  .ea-layer {
    position: absolute;
    inset: 0;
    display: block;
    pointer-events: none;
  }

  .ea-layer-name {
    z-index: 0;
  }

  .ea-layer-portrait {
    z-index: 2;
  }

  .ea-layer-base {
    --ea-spot: radial-gradient(
      circle var(--ea-spot-r, 0px) at var(--ea-spot-x, 0px) var(--ea-spot-y, 0px),
      transparent calc(var(--ea-spot-r, 0px) - 1px),
      #000 calc(var(--ea-spot-r, 0px) + 1px)
    );
    mask-image: var(--ea-spot);
    -webkit-mask-image: var(--ea-spot);
  }

  .ea-layer-ink {
    --ea-spot: radial-gradient(
      circle var(--ea-spot-r, 0px) at var(--ea-spot-x, 0px) var(--ea-spot-y, 0px),
      #000 calc(var(--ea-spot-r, 0px) + 1px),
      transparent calc(var(--ea-spot-r, 0px) + 2px)
    );
    mask-image: var(--ea-spot);
    -webkit-mask-image: var(--ea-spot);
  }

  .ea-name {
    --ea-mask-top: 0.115em;
    --ea-mask-bottom: 0.115em;
    position: static;
    display: block;
    line-height: 1;
  }

  .ea-name-first,
  .ea-name-last {
    position: absolute;
    white-space: nowrap;
  }

  .ea-name-first {
    top: calc(var(--ea-top) - 0.136em);
    left: -0.039em;
    margin: 0;
    font-size: calc(280 * var(--ea-u));
  }

  .ea-name-last {
    top: calc(var(--ea-last-top) - 0.136em);
    right: -0.04em;
    margin: 0;
    font-size: calc(182 * var(--ea-u));
  }

  .ea-name-first--marquee,
  .ea-name-last--marquee {
    left: 0;
    right: 0;
    width: 100%;
    padding-block: 0.06em;
    margin-block: -0.06em;
  }

  .ea-figure::after {
    display: none;
  }

  .ea-pad {
    position: absolute;
    z-index: 1;
    top: calc(var(--ea-last-base) + 16 * var(--ea-u));
    left: calc(620 * var(--ea-u));
    width: calc(100% - 620 * var(--ea-u));
    height: calc(100% - var(--ea-last-base) - 16 * var(--ea-u));
  }

  .ea-pad-inner {
    min-height: 0;
    padding: calc(14 * var(--ea-u)) calc(18 * var(--ea-u)) 0
      max(
        120 * var(--ea-u),
        var(--ea-portrait-left) + var(--ea-portrait-h) * var(--ea-portrait-zoom) * 997 / 1336 - 620 * var(--ea-u) + 14px + 24 * var(--ea-u)
      );
  }

  .ea-letter-sheet {
    padding: calc(22 * var(--ea-u)) calc(24 * var(--ea-u)) calc(18 * var(--ea-u));
    border-radius: 4px 4px 0 0;
  }

  .ea-letter-eyebrow,
  .ea-letter-meta {
    font-size: max(10px, 11 * var(--ea-u));
  }

  .ea-letter-stamp {
    top: calc(16 * var(--ea-u));
    right: calc(18 * var(--ea-u));
    width: max(60px, 72 * var(--ea-u));
    height: max(60px, 72 * var(--ea-u));
    font-size: max(9px, 10.5 * var(--ea-u));
  }

  .ea-letter-greeting {
    margin-top: calc(18 * var(--ea-u));
    font-size: max(14px, 16 * var(--ea-u));
  }

  .ea-letter-field {
    min-height: 0;
    font-size: max(14px, 16 * var(--ea-u));
  }

  .ea-envelope {
    width: min(100%, 300 * var(--ea-u));
  }

  .ea-portrait {
    z-index: 2;
    top: calc(100% - var(--ea-portrait-h));
    left: var(--ea-portrait-left);
    height: calc(var(--ea-portrait-h) * var(--ea-portrait-zoom));
  }

  .ea-intro {
    position: absolute;
    z-index: 3;
    top: calc(var(--ea-last-top) + 44 * var(--ea-u));
    left: 0;
    width: calc(265 * var(--ea-u));
  }

  .ea-intro-roles {
    gap: 0.4em 0.55em;
    font-size: max(10px, 11 * var(--ea-u));
    letter-spacing: 0.15em;
    margin-bottom: calc(16 * var(--ea-u));
  }

  .ea-intro-headline {
    font-size: max(19px, 25 * var(--ea-u));
    line-height: 1.12;
    margin-bottom: calc(22 * var(--ea-u));
  }

  .ea-intro-rule {
    width: calc(52 * var(--ea-u));
    margin-bottom: calc(22 * var(--ea-u));
  }

  .ea-intro-description {
    max-width: calc(260 * var(--ea-u));
    font-size: max(15px, 16 * var(--ea-u));
    line-height: 1.55;
    text-wrap: pretty;
  }

  .ea-book {
    position: absolute;
    z-index: 1;
    top: var(--ea-top);
    right: 0;
    width: calc(344 * var(--ea-u));
  }

  .ea-book-frame {
    border-radius: calc(12 * var(--ea-u));
    height: calc(200 * var(--ea-u));
    aspect-ratio: auto;
  }

  .ea-book-caption {
    gap: calc(10 * var(--ea-u));
    margin-top: calc(8 * var(--ea-u));
  }

  .ea-book-label {
    font-size: max(12px, 14 * var(--ea-u));
  }

  .ea-book-topics {
    font-size: max(11px, 12 * var(--ea-u));
  }

  .ea-socials {
    position: absolute;
    z-index: 3;
    font-size: max(13px, 13 * var(--ea-u));
    top: max(var(--ea-last-top) + 44 * var(--ea-u) + max(305 * var(--ea-u), 280px), 100% - 78 * var(--ea-u) - 40px);
    left: 0;
  }
}

/* Full-bleed marquee hero overrides: centered portrait in front of edge-to-edge scrolling words, content clear below */
.ea-hero--marquee .ea-stage {
  padding-block: 8px 40px;
}

.ea-hero--marquee .ea-canvas {
  max-width: min(calc(100% - 2 * var(--ea-gutter)), 1440px);
  margin-inline: auto;
}

.ea-hero--marquee .ea-canvas > :not(.ea-figure) {
  z-index: 20;
}

.ea-hero--marquee .ea-figure {
  width: 100vw;
  max-width: 100vw;
  margin-left: calc(50% - 50vw);
  margin-right: calc(50% - 50vw);
  min-height: clamp(320px, 90vw, 500px);
  padding-top: 8px;
  overflow: hidden;
}

.ea-hero--marquee .ea-figure::after {
  display: none;
}

.ea-hero--marquee .ea-name {
  gap: clamp(6px, 1.4vw, 14px);
}

.ea-hero--marquee .ea-name-first--marquee {
  font-size: clamp(68px, 21vw, 175px);
}

.ea-hero--marquee .ea-name-last--marquee {
  font-size: clamp(44px, 13.5vw, 118px);
}

.ea-hero--marquee .ea-portrait-slot {
  height: 90%;
  z-index: 10;
}

.ea-hero--marquee .ea-book-caption {
  background: var(--color-ea-page);
  padding: 4px 8px;
  margin-inline: -8px;
  border-radius: 4px;
}

@media (min-width: 1024px) and (min-aspect-ratio: 5/4) {
  .ea-hero--marquee {
    min-height: 100svh;
    overflow-x: clip;
  }

  .ea-hero--marquee .ea-stage {
    padding: 0;
    min-height: max(590px, calc(100svh - 84px));
  }

  .ea-hero--marquee .ea-canvas {
    max-width: none;
    margin-inline: 0;
    --ea-edge: max(var(--ea-gutter), calc((100cqw - 1440px) / 2));
    --ea-marquee-top: clamp(8px, 1.8vh, 22px);
    --ea-marquee-first-size: clamp(90px, min(15.5vw, 28vh), 270px);
    --ea-marquee-last-size: clamp(62px, min(10.5vw, 18.5vh), 188px);
    --ea-marquee-last-top: calc(var(--ea-marquee-top) + var(--ea-marquee-first-size) * 0.9);
    --ea-under-marquee: calc(
      var(--ea-marquee-last-top) + var(--ea-marquee-last-size) * 0.94 + clamp(16px, 2.2vh, 28px)
    );
  }

  .ea-hero--marquee .ea-figure {
    display: contents;
    width: auto;
    max-width: none;
    margin: 0;
    min-height: 0;
    padding-top: 0;
  }

  .ea-hero--marquee .ea-layer-name {
    z-index: 1;
  }

  .ea-hero--marquee .ea-layer-portrait {
    z-index: 10;
  }

  .ea-hero--marquee .ea-portrait-slot {
    height: 96%;
    z-index: 10;
  }

  .ea-hero--marquee .ea-name-first--marquee {
    top: var(--ea-marquee-top);
    left: 0;
    right: 0;
    width: 100%;
    font-size: var(--ea-marquee-first-size);
    line-height: 0.9;
    padding-block: 0.08em;
    margin-block: -0.08em;
  }

  .ea-hero--marquee .ea-name-last--marquee {
    top: var(--ea-marquee-last-top);
    left: 0;
    right: 0;
    width: 100%;
    font-size: var(--ea-marquee-last-size);
    line-height: 0.9;
    padding-block: 0.08em;
    margin-block: -0.08em;
  }

  .ea-hero--marquee .ea-intro {
    position: absolute;
    z-index: 20;
    top: var(--ea-under-marquee);
    left: var(--ea-edge);
    width: clamp(270px, 24vw, 360px);
  }

  .ea-hero--marquee .ea-intro-roles {
    margin-bottom: 12px;
  }

  .ea-hero--marquee .ea-intro-headline {
    font-size: clamp(19px, 1.5vw, 24px);
    line-height: 1.12;
    margin-bottom: 14px;
  }

  .ea-hero--marquee .ea-intro-rule {
    margin-bottom: 14px;
  }

  .ea-hero--marquee .ea-intro-description {
    max-width: 100%;
    font-size: clamp(15px, 1vw, 16px);
    line-height: 1.5;
  }

  .ea-hero--marquee .ea-socials {
    position: absolute;
    z-index: 20;
    top: auto;
    bottom: clamp(16px, 2.5vh, 28px);
    left: var(--ea-edge);
    width: auto;
  }

  .ea-hero--marquee .ea-book {
    position: absolute;
    z-index: 20;
    top: var(--ea-marquee-top);
    right: var(--ea-edge);
    width: clamp(235px, 20.5vw, 330px);
  }

  .ea-hero--marquee .ea-pad {
    position: absolute;
    z-index: 20;
    top: var(--ea-under-marquee);
    bottom: 0;
    left: auto;
    right: var(--ea-edge);
    width: clamp(290px, 26vw, 400px);
    height: auto;
  }

  .ea-hero--marquee .ea-pad-inner {
    min-height: 0;
    height: 100%;
    padding: 0;
  }
}

.ea-link {
  position: relative;
}

.ea-book-arrow .ea-cta-mark {
  --ea-cta-mark: clamp(24px, 28 * var(--ea-u, 1px), 28px);
}

@media (hover: hover) {
  .ea-link::after {
    content: '';
    position: absolute;
    inset-inline: 0;
    bottom: calc(50% - 0.95em);
    height: 1px;
    background: currentColor;
    transform: scaleX(0);
    transform-origin: right;
    transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .ea-link:hover::after {
    transform: scaleX(1);
    transform-origin: left;
  }

  .ea-book:hover .ea-book-arrow .ea-cta-arrow-out {
    transform: translate(160%, -160%);
  }

  .ea-book:hover .ea-book-arrow .ea-cta-arrow-in {
    transform: translate(0, 0);
  }
}

.ea-splash-name {
  width: min(88vw, 130svh);
  max-height: 70%;
  height: auto;
  overflow: visible;
}

@media (prefers-reduced-motion: reduce) {
  .ea-splash {
    display: none;
  }
}

.ea-has-cursor,
.ea-has-cursor * {
  cursor: none;
}

.ea-book-slot {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  transform-style: preserve-3d;
}

.ea-book-stage {
  position: absolute;
  inset: 0;
  text-align: left;
  display: grid;
  place-items: center;
  perspective: 900px;
}

.ea-book-shadow {
  position: absolute;
  bottom: 9cqh;
  width: 44cqh;
  height: 5cqh;
  border-radius: 50%;
  background: rgb(23 20 18 / 0.14);
}

.ea-book-3d {
  --ea-book-depth: 9cqh;
  position: relative;
  display: block;
  height: 74cqh;
  aspect-ratio: 0.72;
  transform-style: preserve-3d;
}

.ea-book-3d > span {
  position: absolute;
}

.ea-book-back {
  display: block;
  inset: 0;
  border-radius: 2px 5px 5px 2px;
  background: color-mix(in srgb, var(--ea-cover, var(--color-ea-ink)) 78%, black);
  transform: translateZ(calc(var(--ea-book-depth) / -2));
}

.ea-book-edge {
  display: block;
  top: 2%;
  right: 0;
  width: var(--ea-book-depth);
  height: 96%;
  background: var(--color-ea-page);
  border-right: 2px solid var(--color-ea-muted);
  transform: translateX(50%) rotateY(90deg);
}

.ea-book-spine {
  top: 0;
  left: 0;
  width: var(--ea-book-depth);
  height: 100%;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: var(--ea-spine, var(--color-ea-accent));
  transform: translateX(-50%) rotateY(-90deg);
}

.ea-book-spine > span {
  color: var(--ea-cover-type, var(--color-ea-ink));
  font-size: 3.4cqh;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
  transform: rotate(90deg);
}

.ea-book-page {
  inset: 2% 3% 2% 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2.5cqh;
  padding: 0 10% 0 14%;
  background: var(--color-ea-page);
  box-shadow: inset 6px 0 0 rgb(23 20 18 / 0.06);
  transform: translateZ(calc(var(--ea-book-depth) / 2 - 2px));
}

.ea-book-page-chapter {
  color: var(--color-ea-accent);
  font-size: 3cqh;
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.ea-book-page-text {
  color: var(--color-ea-ink);
  font-size: 3.8cqh;
  line-height: 1.5;
}

.ea-book-folio {
  position: absolute;
  bottom: 6%;
  left: 0;
  right: 0;
  color: var(--color-ea-muted);
  font-family: var(--font-ea-mono);
  font-size: 3cqh;
  text-align: center;
}

.ea-book-hinge {
  inset: 0;
  transform: translateZ(calc(var(--ea-book-depth) / 2));
  transform-style: preserve-3d;
}

.ea-book-cover {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  transform-style: preserve-3d;
}

.ea-book-cover-front,
.ea-book-cover-inside {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  backface-visibility: hidden;
}

.ea-book-cover-front {
  justify-content: space-between;
  padding: 11% 10% 9%;
  border-radius: 2px 5px 5px 2px;
  overflow: hidden;
  background: var(--ea-cover, var(--color-ea-ink));
  color: var(--ea-cover-type, var(--color-ea-page));
  box-shadow: inset 3px 0 0 rgb(255 255 255 / 0.2);
}

.ea-book-thumb-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(246, 244, 240, 0.55) 0%, rgba(234, 230, 221, 0.82) 100%);
}

.ea-book-cover-inside {
  justify-content: center;
  gap: 2.5cqh;
  padding: 0 12%;
  border-radius: 5px 2px 2px 5px;
  background: var(--color-ea-page);
  box-shadow: inset -6px 0 0 rgb(23 20 18 / 0.06);
  transform: rotateY(180deg);
}

.ea-book-inside-title {
  color: var(--color-ea-ink);
  font-size: 7.5cqh;
  font-weight: 900;
  line-height: 0.96;
  letter-spacing: -0.02em;
  text-transform: uppercase;
}

.ea-book-title {
  font-size: 8.8cqh;
  font-weight: 900;
  line-height: 0.94;
  letter-spacing: -0.02em;
  text-transform: uppercase;
}

.ea-book-byline {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  font-family: var(--font-ea-mono);
  font-size: 2.8cqh;
  font-weight: 400;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.ea-book-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: inherit;
}

.ea-book-title,
.ea-book-byline {
  position: relative;
}

@keyframes ea-breathe {
  0% {
    opacity: 0.55;
    transform: scale(1);
  }

  70%,
  100% {
    opacity: 0;
    transform: scale(3);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ea-nav-status-dot::after,
  .ea-letter-caret,
  .ea-marquee-track {
    animation: none;
  }
}
`;

const Elias = ({
    brand = { name: '', href: '#' },
    navLinks = { left: [], right: [] },
    navCta,
    navStatus = { label: '', detail: '' },
    name = { first: '', last: '' },
    marquee = false,
    outlineLastLetters = [],
    intro = { roles: [], headline: [], description: '' },
    portrait,
    books = [],
    bookCard = {
        href: '#',
        open: 'Buka',
        close: 'Tutup dan tampilkan berikutnya',
        folio: '01',
    },
    letter,
    socialLinks = [],
    motion,
    splash,
    reducedMotion,
    splashKey,
    showCursor = true,
    deferDetailsOnScroll = false,
    detailsRevealed = true,
    scrollCueLabel = 'Scroll',
    className,
}: EliasProps) => {
    const value: EliasContextValue = {
        BRAND: brand,
        NAV_LINKS: navLinks,
        NAV_CTA: navCta,
        NAV_STATUS: navStatus,
        NAME: name,
        MARQUEE: marquee,
        OUTLINE_LAST_LETTERS: outlineLastLetters,
        INTRO: intro,
        IMAGES: { portrait },
        BOOKS: books,
        BOOK_CARD: bookCard,
        LETTER: letter ?? EMPTY_LETTER,
        SOCIAL_LINKS: socialLinks,
        MOTION: {
            ...DEFAULT_MOTION,
            ...motion,
            delays: { ...DEFAULT_MOTION.delays, ...motion?.delays },
            depth: { ...DEFAULT_MOTION.depth, ...motion?.depth },
            letter: { ...DEFAULT_MOTION.letter, ...motion?.letter },
            spotlight: { ...DEFAULT_MOTION.spotlight, ...motion?.spotlight },
            cursor: { ...DEFAULT_MOTION.cursor, ...motion?.cursor },
        },
        SPLASH: { ...DEFAULT_SPLASH, ...splash },
        REDUCED: reducedMotion,
        SPLASH_KEY: splashKey,
        SHOW_CURSOR: showCursor,
        DEFER_DETAILS_ON_SCROLL: deferDetailsOnScroll,
        DETAILS_REVEALED: detailsRevealed,
        SCROLL_CUE_LABEL: scrollCueLabel,
    };

    return (
        <EliasContext.Provider value={value}>
            <LazyMotion features={domAnimation}>
                <style>{BLOCK_CSS}</style>
                <div data-slot="elias" className={cn('bg-ea-page', className)} style={FILL}>
                    <HeroSection />
                </div>
            </LazyMotion>
        </EliasContext.Provider>
    );
};

export { Elias };
export default Elias;
