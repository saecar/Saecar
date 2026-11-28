import { Link, usePage } from '@inertiajs/react';
import {
    AlertCircleIcon,
    ArrowUpRightIcon,
    CheckCircle2Icon,
    MenuIcon,
    XIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import {
    logout,
    redirect as oauthRedirect,
} from '@/actions/App/Http/Controllers/Auth/SocialiteController';
import AchievementWebController from '@/actions/App/Http/Controllers/Web/AchievementController';
import AdminWebController from '@/actions/App/Http/Controllers/Web/AdminController';
import ChatWebController from '@/actions/App/Http/Controllers/Web/ChatController';
import HomeWebController from '@/actions/App/Http/Controllers/Web/HomeController';
import PortfolioWebController from '@/actions/App/Http/Controllers/Web/PortfolioController';
import ServicePricingWebController from '@/actions/App/Http/Controllers/Web/ServicePricingController';
import { cn } from '@/lib/utils';

type AppLayoutProps = {
    children: ReactNode;
    activeNav?:
        | 'home'
        | 'portfolio'
        | 'achievements'
        | 'services'
        | 'chat'
        | 'admin';
    hideHeader?: boolean;
};

export default function AppLayout({
    children,
    activeNav,
    hideHeader = false,
}: AppLayoutProps) {
    const { auth, flash } = usePage().props;
    const [mobileOpen, setMobileOpen] = useState(false);
    const user = auth?.user ?? null;

    const leftNav = [
        { key: 'home', label: 'Beranda', href: HomeWebController.index.url() },
        {
            key: 'portfolio',
            label: 'Portofolio',
            href: PortfolioWebController.index.url(),
        },
    ] as const;

    const rightNav = [
        {
            key: 'achievements',
            label: 'Prestasi',
            href: AchievementWebController.index.url(),
        },
        {
            key: 'services',
            label: 'Harga Jasa',
            href: ServicePricingWebController.index.url(),
        },
    ] as const;

    const allNav = [...leftNav, ...rightNav];

    return (
        <div className="flex min-h-screen flex-col bg-ea-page font-sans text-ea-ink">
            {!hideHeader && (
                <header className="border-b border-[var(--border)]">
                    <div className="site-wrap">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] py-2 text-xs">
                            <p className="font-mono text-[11px] font-medium tracking-[0.06em] text-ea-ink/65 uppercase">
                                Open for work · Proyek baru
                            </p>

                            <div className="flex items-center gap-3">
                                {user ? (
                                    <>
                                        {user.is_owner && (
                                            <Link
                                                href={AdminWebController.index()}
                                                prefetch
                                                className={cn(
                                                    'inline-flex min-h-[44px] items-center px-2 font-mono text-[11px] font-medium tracking-[0.06em] uppercase underline-offset-4',
                                                    activeNav === 'admin'
                                                        ? 'text-ea-accent underline'
                                                        : 'text-ea-ink hover:text-ea-accent',
                                                )}
                                            >
                                                Panel Admin
                                            </Link>
                                        )}
                                        <span className="hidden font-mono text-[11px] text-ea-ink/65 sm:inline">
                                            {user.name}
                                        </span>
                                        <Link
                                            href={logout()}
                                            method="post"
                                            as="button"
                                            className="inline-flex min-h-[44px] items-center px-2 font-mono text-[11px] font-medium tracking-[0.06em] text-ea-accent uppercase underline-offset-4 hover:text-ea-ink hover:underline"
                                        >
                                            Keluar
                                        </Link>
                                    </>
                                ) : (
                                    <div className="flex items-center gap-3 font-mono text-[11px] font-medium tracking-[0.06em] uppercase">
                                        <a
                                            href={oauthRedirect.url('google')}
                                            className="inline-flex min-h-[44px] items-center text-ea-ink/70 transition-colors hover:text-ea-accent"
                                        >
                                            Google
                                        </a>
                                        <a
                                            href={oauthRedirect.url('github')}
                                            className="inline-flex min-h-[44px] items-center text-ea-ink/70 transition-colors hover:text-ea-accent"
                                        >
                                            GitHub
                                        </a>
                                    </div>
                                )}
                            </div>
                        </div>

                        <nav
                            aria-label="Navigasi utama"
                            className="flex min-h-[72px] items-center justify-between gap-4 py-2"
                        >
                            <div className="hidden items-center gap-6 md:flex">
                                {leftNav.map((item) => (
                                    <Link
                                        key={item.key}
                                        href={item.href}
                                        prefetch
                                        aria-current={
                                            activeNav === item.key
                                                ? 'page'
                                                : undefined
                                        }
                                        className={cn(
                                            'inline-flex min-h-[44px] items-center text-sm font-medium transition-colors',
                                            activeNav === item.key
                                                ? 'text-ea-accent'
                                                : 'text-ea-ink/80 hover:text-ea-accent',
                                        )}
                                    >
                                        {item.label}
                                    </Link>
                                ))}
                            </div>

                            <Link
                                href={HomeWebController.index()}
                                prefetch
                                className="inline-flex min-h-[44px] items-center font-sans text-xl font-semibold tracking-[-0.02em] text-ea-ink"
                            >
                                Saecar
                            </Link>

                            <div className="hidden items-center gap-6 md:flex">
                                {rightNav.map((item) => (
                                    <Link
                                        key={item.key}
                                        href={item.href}
                                        prefetch
                                        aria-current={
                                            activeNav === item.key
                                                ? 'page'
                                                : undefined
                                        }
                                        className={cn(
                                            'inline-flex min-h-[44px] items-center text-sm font-medium transition-colors',
                                            activeNav === item.key
                                                ? 'text-ea-accent'
                                                : 'text-ea-ink/80 hover:text-ea-accent',
                                        )}
                                    >
                                        {item.label}
                                    </Link>
                                ))}

                                <Link
                                    href={ChatWebController.index()}
                                    prefetch
                                    className="btn-pill btn-pill-primary"
                                >
                                    <span>Chat</span>
                                    <ArrowUpRightIcon
                                        className="h-4 w-4"
                                        strokeWidth={2}
                                    />
                                </Link>
                            </div>

                            <div className="flex items-center gap-2 md:hidden">
                                <Link
                                    href={ChatWebController.index()}
                                    prefetch
                                    className="btn-pill btn-pill-primary"
                                >
                                    <span>Chat</span>
                                    <ArrowUpRightIcon
                                        className="h-4 w-4"
                                        strokeWidth={2}
                                    />
                                </Link>
                                <button
                                    type="button"
                                    aria-label={
                                        mobileOpen ? 'Tutup menu' : 'Buka menu'
                                    }
                                    aria-expanded={mobileOpen}
                                    onClick={() =>
                                        setMobileOpen((prev) => !prev)
                                    }
                                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-black/20 text-ea-ink"
                                >
                                    {mobileOpen ? (
                                        <XIcon
                                            className="h-5 w-5"
                                            strokeWidth={2}
                                        />
                                    ) : (
                                        <MenuIcon
                                            className="h-5 w-5"
                                            strokeWidth={2}
                                        />
                                    )}
                                </button>
                            </div>
                        </nav>

                        {mobileOpen && (
                            <div className="border-t border-black/[0.08] py-3 md:hidden">
                                <ul className="flex flex-col">
                                    {allNav.map((item) => (
                                        <li key={item.key}>
                                            <Link
                                                href={item.href}
                                                prefetch
                                                onClick={() =>
                                                    setMobileOpen(false)
                                                }
                                                aria-current={
                                                    activeNav === item.key
                                                        ? 'page'
                                                        : undefined
                                                }
                                                className={cn(
                                                    'flex min-h-[44px] items-center text-sm font-medium',
                                                    activeNav === item.key
                                                        ? 'text-ea-accent'
                                                        : 'text-ea-ink',
                                                )}
                                            >
                                                {item.label}
                                            </Link>
                                        </li>
                                    ))}
                                    {user?.is_owner && (
                                        <li>
                                            <Link
                                                href={AdminWebController.index()}
                                                prefetch
                                                onClick={() =>
                                                    setMobileOpen(false)
                                                }
                                                className="flex min-h-[44px] items-center text-sm font-medium text-ea-accent"
                                            >
                                                Panel Admin
                                            </Link>
                                        </li>
                                    )}
                                </ul>
                            </div>
                        )}
                    </div>
                </header>
            )}

            {hideHeader && user && (
                <div className="border-b border-black/[0.08] bg-ea-paper/70">
                    <div className="site-wrap flex flex-wrap items-center justify-between gap-2 py-1 font-mono text-xs">
                        <span className="text-ea-ink/70">
                            Masuk sebagai{' '}
                            <strong className="font-medium text-ea-ink">
                                {user.name}
                            </strong>
                        </span>
                        <div className="flex items-center gap-3">
                            {user.is_owner && (
                                <Link
                                    href={AdminWebController.index()}
                                    prefetch
                                    className="inline-flex min-h-[44px] items-center px-1 text-ea-accent underline-offset-4 hover:underline"
                                >
                                    Panel Admin
                                </Link>
                            )}
                            <Link
                                href={logout()}
                                method="post"
                                as="button"
                                className="inline-flex min-h-[44px] items-center px-1 text-ea-ink hover:text-ea-accent"
                            >
                                Keluar
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            {(flash?.success || flash?.error) && (
                <div className="site-wrap mt-6">
                    {flash.success && (
                        <div className="flex items-center gap-3 rounded-[12px] border border-black/20 bg-ea-paper px-4 py-3 text-sm">
                            <CheckCircle2Icon
                                className="h-4 w-4 shrink-0 text-ea-ink"
                                strokeWidth={2}
                            />
                            <span>{flash.success}</span>
                        </div>
                    )}
                    {flash.error && (
                        <div className="flex items-center gap-3 rounded-[12px] border border-ea-accent bg-ea-paper px-4 py-3 text-sm">
                            <AlertCircleIcon
                                className="h-4 w-4 shrink-0 text-ea-accent"
                                strokeWidth={2}
                            />
                            <span>{flash.error}</span>
                        </div>
                    )}
                </div>
            )}

            <main className="flex-1">{children}</main>

            <footer className="border-t border-[var(--border)] py-12">
                <div className="site-wrap flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
                    <div>
                        <p className="font-sans text-lg font-semibold tracking-[-0.01em] text-ea-ink">
                            Saecar Fadhillah
                        </p>
                        <p className="mt-1 font-mono text-[11px] font-medium tracking-[0.06em] text-ea-ink/60 uppercase">
                            &copy; {new Date().getFullYear()} · Portofolio &amp;
                            Jasa Web Laravel
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-6 text-sm">
                        <Link
                            href={PortfolioWebController.index()}
                            prefetch
                            className="inline-flex min-h-[44px] items-center text-ea-ink/80 transition-colors hover:text-ea-accent"
                        >
                            Portofolio
                        </Link>
                        <Link
                            href={AchievementWebController.index()}
                            prefetch
                            className="inline-flex min-h-[44px] items-center text-ea-ink/80 transition-colors hover:text-ea-accent"
                        >
                            Prestasi
                        </Link>
                        <Link
                            href={ServicePricingWebController.index()}
                            prefetch
                            className="inline-flex min-h-[44px] items-center text-ea-ink/80 transition-colors hover:text-ea-accent"
                        >
                            Harga Jasa
                        </Link>
                        <Link
                            href={ChatWebController.index()}
                            prefetch
                            className="inline-flex min-h-[44px] items-center font-medium text-ea-ink transition-colors hover:text-ea-accent"
                        >
                            Private Chat
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
