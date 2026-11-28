'use client';

import {
    LazyMotion,
    domAnimation,
    m,
    useMotionValue,
    useReducedMotion,
    useSpring,
} from 'motion/react';
import {
    useCallback,
    useEffect,
    useRef,
    useState,
    useSyncExternalStore,
} from 'react';

type CursorMode = 'dot' | 'link' | 'read' | 'native';

type InkCursorProps = {
    dotSize?: number;
    ringSize?: number;
    discSize?: number;
    readLabel?: string;
};

const EASE = [0.16, 1, 0.3, 1] as const;
const TRAIL_SPRING = { stiffness: 420, damping: 34, mass: 0.5 };
const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

const useMediaQuery = (query: string): boolean => {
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

const resolveCursorMode = (target: EventTarget | null): CursorMode => {
    if (!(target instanceof Element)) return 'dot';

    if (
        target.closest(
            'input, textarea, select, [contenteditable="true"], [data-native-cursor]',
        )
    ) {
        return 'native';
    }

    if (target.closest('a, button, [role="button"], label[for]')) {
        return 'link';
    }

    return 'dot';
};

export default function InkCursor({
    dotSize = 10,
    ringSize = 44,
    discSize = 72,
    readLabel = 'Lihat',
}: InkCursorProps) {
    const finePointer = useMediaQuery(FINE_POINTER_QUERY);
    const reducedMotion = useReducedMotion();
    const enabled = finePointer && !reducedMotion;

    const [mode, setMode] = useState<CursorMode>('dot');
    const modeRef = useRef<CursorMode>('dot');

    const x = useMotionValue(-100);
    const y = useMotionValue(-100);
    const visible = useMotionValue(0);
    const trailX = useSpring(x, TRAIL_SPRING);
    const trailY = useSpring(y, TRAIL_SPRING);

    useEffect(() => {
        if (!enabled) {
            document.body.classList.remove('saecar-cursor-active');
            return;
        }

        document.body.classList.add('saecar-cursor-active');

        const handleMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch') {
                visible.set(0);
                return;
            }

            const next = resolveCursorMode(event.target);

            x.set(event.clientX);
            y.set(event.clientY);
            visible.set(next === 'native' ? 0 : 1);

            if (next !== modeRef.current) {
                modeRef.current = next;
                setMode(next);
            }
        };

        const handleLeave = () => {
            visible.set(0);
        };

        window.addEventListener('pointermove', handleMove, { passive: true });
        document.documentElement.addEventListener('mouseleave', handleLeave);

        return () => {
            document.body.classList.remove('saecar-cursor-active');
            window.removeEventListener('pointermove', handleMove);
            document.documentElement.removeEventListener(
                'mouseleave',
                handleLeave,
            );
        };
    }, [enabled, x, y, visible]);

    if (!enabled) return null;

    return (
        <LazyMotion features={domAnimation}>
            <div
                aria-hidden
                className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
            >
                <m.div
                    className="fixed top-0 left-0"
                    style={{ x: trailX, y: trailY, opacity: visible }}
                >
                    <m.div
                        className="fixed rounded-full border-[1.5px] border-ea-accent"
                        style={{
                            width: ringSize,
                            height: ringSize,
                            left: -ringSize / 2,
                            top: -ringSize / 2,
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
                        className="fixed grid place-items-center rounded-full bg-ea-accent text-[11px] font-medium tracking-[0.18em] text-ea-page uppercase"
                        style={{
                            width: discSize,
                            height: discSize,
                            left: -discSize / 2,
                            top: -discSize / 2,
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
                    className="fixed top-0 left-0"
                    style={{ x, y, opacity: visible }}
                >
                    <m.div
                        className="fixed rounded-full bg-ea-accent ring-2 ring-ea-page"
                        style={{
                            width: dotSize,
                            height: dotSize,
                            left: -dotSize / 2,
                            top: -dotSize / 2,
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
        </LazyMotion>
    );
}
