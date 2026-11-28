import {
    type ComponentPropsWithoutRef,
    type CSSProperties,
    type ElementType,
    type ReactNode,
    useEffect,
    useRef,
    useState,
} from 'react';
import { cn } from '@/lib/utils';

export type UseRevealOptions = {
    threshold?: number;
    rootMargin?: string;
    once?: boolean;
};

export function useReveal<T extends HTMLElement = HTMLElement>({
    threshold = 0.15,
    rootMargin = '0px 0px -10% 0px',
    once = true,
}: UseRevealOptions = {}) {
    const ref = useRef<T | null>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (isVisible) return;

        const el = ref.current;
        if (!el || typeof window === 'undefined') return;

        const checkImmediateVisibility = (): boolean => {
            if (
                window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
                typeof IntersectionObserver === 'undefined'
            ) {
                return true;
            }

            const rect = el.getBoundingClientRect();
            if (rect.bottom <= 0 || rect.top < 0) {
                return true;
            }

            return window.scrollY > 40 && rect.top < window.innerHeight * 0.92;
        };

        const observer =
            typeof IntersectionObserver !== 'undefined'
                ? new IntersectionObserver(
                      (entries, currentObserver) => {
                          for (const entry of entries) {
                              if (
                                  entry.isIntersecting ||
                                  checkImmediateVisibility()
                              ) {
                                  setIsVisible(true);
                                  if (once) {
                                      currentObserver.unobserve(entry.target);
                                      currentObserver.disconnect();
                                  }
                                  break;
                              }
                          }
                      },
                      { threshold, rootMargin },
                  )
                : null;

        observer?.observe(el);

        const revealIfReady = () => {
            if (checkImmediateVisibility()) {
                setIsVisible(true);
                if (once && observer) {
                    observer.unobserve(el);
                    observer.disconnect();
                }
            }
        };

        const frameId = window.requestAnimationFrame(revealIfReady);
        window.addEventListener('hashchange', revealIfReady);

        return () => {
            window.cancelAnimationFrame(frameId);
            window.removeEventListener('hashchange', revealIfReady);
            observer?.disconnect();
        };
    }, [isVisible, threshold, rootMargin, once]);

    return { ref, isVisible } as const;
}

export function useScrollPast(thresholdPx = 40): boolean {
    const [passed, setPassed] = useState(false);

    useEffect(() => {
        if (passed || typeof window === 'undefined') return;

        const check = () => {
            if (
                window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
                typeof IntersectionObserver === 'undefined' ||
                window.scrollY > thresholdPx
            ) {
                setPassed(true);
            }
        };

        const frameId = window.requestAnimationFrame(check);
        window.addEventListener('scroll', check, { passive: true });
        window.addEventListener('hashchange', check);

        return () => {
            window.cancelAnimationFrame(frameId);
            window.removeEventListener('scroll', check);
            window.removeEventListener('hashchange', check);
        };
    }, [passed, thresholdPx]);

    return passed;
}

export const revealStyle = (delayMs = 0): CSSProperties =>
    ({ '--reveal-delay': `${delayMs}ms` }) as CSSProperties;

export type RevealDirection = 'up' | 'down' | 'left' | 'right' | 'fade';

const DIRECTION_CLASS: Record<RevealDirection, string> = {
    up: '',
    down: 'reveal-down',
    left: 'reveal-left',
    right: 'reveal-right',
    fade: 'reveal-fade',
};

type RevealOwnProps<T extends ElementType = 'div'> = {
    as?: T;
    children: ReactNode;
    delay?: number;
    direction?: RevealDirection;
    threshold?: number;
    rootMargin?: string;
    once?: boolean;
    anchor?: boolean;
    className?: string;
    style?: CSSProperties;
};

export type RevealProps<T extends ElementType = 'div'> = RevealOwnProps<T> &
    Omit<ComponentPropsWithoutRef<T>, keyof RevealOwnProps<T>>;

export function Reveal<T extends ElementType = 'div'>({
    as,
    children,
    delay = 0,
    direction = 'up',
    threshold = 0.15,
    rootMargin = '0px 0px -10% 0px',
    once = true,
    anchor = false,
    className,
    style,
    ...rest
}: RevealProps<T>) {
    const Component = (as ?? 'div') as ElementType;
    const { ref, isVisible } = useReveal<HTMLElement>({
        threshold,
        rootMargin,
        once,
    });

    return (
        <Component
            ref={ref}
            className={cn(
                'reveal',
                DIRECTION_CLASS[direction],
                anchor && 'reveal-anchor',
                isVisible && 'is-visible',
                className,
            )}
            style={delay > 0 ? { ...style, ...revealStyle(delay) } : style}
            {...rest}
        >
            {children}
        </Component>
    );
}
