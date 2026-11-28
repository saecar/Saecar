import { Head, Link, router } from '@inertiajs/react';
import { ArrowRightIcon, SearchIcon } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import PortfolioWebController from '@/actions/App/Http/Controllers/Web/PortfolioController';
import ServicePricingWebController from '@/actions/App/Http/Controllers/Web/ServicePricingController';
import ContributionSection from '@/components/ContributionSection';
import ProjectCard from '@/components/ProjectCard';
import { WorksWheel, type WorksWheelItem } from '@/components/ui/works-wheel';
import AppLayout from '@/layouts/AppLayout';
import { formatProjectTitle } from '@/lib/format';
import type { ProjectItem, SelectOption } from '@/types';

type PortfolioIndexProps = {
    projects: {
        data: ProjectItem[];
        current_page: number;
        last_page: number;
        total: number;
    };
    filters: {
        category: string;
        stack: string;
        search: string;
        featured: boolean;
    };
    categories: SelectOption[];
    availableStacks: string[];
};

export default function PortfolioIndex({
    projects,
    filters,
    categories,
    availableStacks,
}: PortfolioIndexProps) {
    const [search, setSearch] = useState(filters.search || '');

    const latestActivityDate = useMemo(() => {
        const timestamps = projects.data
            .map((item) => item.last_synced_at ?? item.updated_at)
            .filter((value): value is string => Boolean(value))
            .map((value) => Date.parse(value))
            .filter(Number.isFinite);

        if (timestamps.length === 0) {
            return undefined;
        }

        const latest = new Date(Math.max(...timestamps));
        return latest > new Date() ? new Date() : latest;
    }, [projects.data]);

    const wheelItems = useMemo<WorksWheelItem[]>(
        () =>
            projects.data.map((project) => ({
                title: formatProjectTitle(project.title),
                image: project.thumbnail_url || project.image_url,
                href: PortfolioWebController.show.url(project.slug),
                category: project.category_label,
                stacks: project.stacks,
            })),
        [projects.data],
    );

    const applyFilter = (
        next: Partial<PortfolioIndexProps['filters']>,
        page = 1,
    ): void => {
        const merged = {
            category: next.category ?? filters.category,
            stack: next.stack ?? filters.stack,
            search: next.search ?? search,
            featured: next.featured ?? filters.featured,
        };

        router.get(
            PortfolioWebController.index.url({
                query: {
                    category: merged.category || undefined,
                    stack: merged.stack || undefined,
                    search: merged.search || undefined,
                    featured: merged.featured ? '1' : undefined,
                    page: page > 1 ? page : undefined,
                },
            }),
            {},
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleSearchSubmit = (event: FormEvent): void => {
        event.preventDefault();
        applyFilter({ search });
    };

    return (
        <AppLayout activeNav="portfolio">
            <Head title="Portofolio Proyek" />

            <div className="site-wrap py-20 sm:py-24">
                <header className="flex flex-col justify-between gap-6 border-b border-black/10 pb-8 lg:flex-row lg:items-end">
                    <div className="space-y-3">
                        <p className="type-eyebrow">
                            Arsip karya · {projects.total} proyek
                        </p>
                        <h1 className="type-section-title">
                            Portofolio proyek
                        </h1>
                        <p className="type-body max-w-prose">
                            Kumpulan sistem web, REST API, aplikasi game, dan
                            perangkat IoT yang tersinkron otomatis dari GitHub
                            dan Portfolio Automation Studio.
                        </p>
                    </div>

                    <form
                        onSubmit={handleSearchSubmit}
                        className="flex w-full max-w-md items-stretch gap-2"
                    >
                        <label htmlFor="portfolio-search" className="sr-only">
                            Cari proyek
                        </label>
                        <input
                            id="portfolio-search"
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari judul atau deskripsi..."
                            className="min-h-[44px] flex-1 rounded-full border border-black/15 bg-ea-sheet px-4 py-2 text-sm text-ea-ink placeholder:text-ea-ink/50 focus:border-ea-ink focus:outline-none"
                        />
                        <button
                            type="submit"
                            className="btn-pill btn-pill-primary shrink-0"
                        >
                            <SearchIcon className="h-4 w-4" strokeWidth={2} />
                            <span>Cari</span>
                        </button>
                    </form>
                </header>

                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/[0.08] py-2">
                    <div
                        role="tablist"
                        aria-label="Filter kategori proyek"
                        className="flex flex-wrap items-center gap-x-5 gap-y-1"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={filters.category === ''}
                            onClick={() => applyFilter({ category: '' })}
                            className={`inline-flex min-h-[44px] items-center border-b-2 pb-2 font-mono text-xs font-medium tracking-[0.06em] uppercase transition-colors ${
                                filters.category === ''
                                    ? 'border-ea-accent text-ea-ink'
                                    : 'border-transparent text-ea-ink/60 hover:text-ea-ink'
                            }`}
                        >
                            Semua kategori
                        </button>
                        {categories.map((cat) => (
                            <button
                                key={cat.value}
                                type="button"
                                role="tab"
                                aria-selected={filters.category === cat.value}
                                onClick={() =>
                                    applyFilter({ category: cat.value })
                                }
                                className={`inline-flex min-h-[44px] items-center border-b-2 pb-2 font-mono text-xs font-medium tracking-[0.06em] uppercase transition-colors ${
                                    filters.category === cat.value
                                        ? 'border-ea-accent text-ea-ink'
                                        : 'border-transparent text-ea-ink/60 hover:text-ea-ink'
                                }`}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>

                    {availableStacks.length > 0 && (
                        <div>
                            <label htmlFor="stack-filter" className="sr-only">
                                Filter Tech Stack
                            </label>
                            <select
                                id="stack-filter"
                                value={filters.stack}
                                onChange={(e) =>
                                    applyFilter({ stack: e.target.value })
                                }
                                className="min-h-[44px] rounded-full border border-black/15 bg-ea-sheet px-4 py-1.5 font-mono text-xs text-ea-ink focus:border-ea-ink focus:outline-none"
                            >
                                <option value="">Semua tech stack</option>
                                {availableStacks.map((stack) => (
                                    <option key={stack} value={stack}>
                                        {stack}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                <div className="pt-10">
                    {projects.data.length === 0 ? (
                        <div className="type-body rounded-[12px] border border-dashed border-black/15 bg-ea-paper px-6 py-12 text-center">
                            Tidak ada proyek yang sesuai dengan filter pencarian
                            saat ini.
                        </div>
                    ) : (
                        <>
                            {wheelItems.length > 0 && (
                                <div className="mb-12 overflow-hidden rounded-[12px] border border-black/[0.08] bg-ea-sheet">
                                    <div className="type-eyebrow flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.08] px-5 py-3">
                                        <span>Indeks roda 3D</span>
                                        <span>
                                            Scroll, drag, atau klik indeks di
                                            kanan untuk membuka proyek
                                        </span>
                                    </div>
                                    <WorksWheel
                                        items={wheelItems}
                                        label={`Karya · ${String(wheelItems.length).padStart(2, '0')}`}
                                        action="Buka"
                                        className="h-[28rem] [--color-background:var(--bg)] sm:h-[34rem]"
                                    />
                                </div>
                            )}

                            <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
                                {projects.data.map((project, index) => {
                                    const n = projects.data.length;
                                    const desktopSpan =
                                        n === 1
                                            ? 'md:col-span-2 lg:col-span-3'
                                            : n % 3 === 2 && index === 0
                                              ? `${n % 2 === 1 ? 'md:col-span-2 ' : ''}lg:col-span-2`
                                              : '';
                                    return (
                                        <div
                                            key={project.id}
                                            className={`flex [&>*]:flex-1 ${desktopSpan}`}
                                        >
                                            <ProjectCard project={project} />
                                        </div>
                                    );
                                })}
                                {projects.data.length % 3 === 1 &&
                                    projects.data.length > 1 && (
                                        <div
                                            className={`flex [&>*]:flex-1 ${
                                                projects.data.length % 2 === 0
                                                    ? 'md:col-span-2 lg:col-span-2'
                                                    : 'md:col-span-1 lg:col-span-2'
                                            }`}
                                        >
                                            <Link
                                                href={ServicePricingWebController.index()}
                                                prefetch
                                                className="group flex h-full w-full flex-col justify-between rounded-[12px] border border-black/[0.08] bg-ea-paper p-6 transition-[transform,border-color] duration-200 hover:-translate-y-[3px] hover:border-black/25"
                                            >
                                                <div>
                                                    <p className="type-eyebrow">
                                                        Butuh sistem serupa?
                                                    </p>
                                                    <h3 className="type-card-title mt-3">
                                                        Hitung estimasi proyek
                                                    </h3>
                                                    <p className="type-body mt-2 max-w-prose">
                                                        Pilih paket layanan dan
                                                        fitur tambahan sesuai
                                                        kebutuhan bisnis Anda.
                                                    </p>
                                                </div>
                                                <div className="mt-auto pt-6">
                                                    <span className="btn-pill">
                                                        <span>
                                                            Buka kalkulator
                                                        </span>
                                                        <ArrowRightIcon
                                                            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                                                            strokeWidth={2}
                                                        />
                                                    </span>
                                                </div>
                                            </Link>
                                        </div>
                                    )}
                            </div>
                        </>
                    )}
                </div>

                {projects.last_page > 1 && (
                    <nav
                        aria-label="Navigasi halaman portofolio"
                        className="mt-12 flex items-center justify-center gap-2 border-t border-black/10 pt-8"
                    >
                        {Array.from(
                            { length: projects.last_page },
                            (_, idx) => idx + 1,
                        ).map((page) => (
                            <button
                                key={page}
                                type="button"
                                onClick={() => applyFilter({}, page)}
                                aria-current={
                                    page === projects.current_page
                                        ? 'page'
                                        : undefined
                                }
                                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border font-mono text-xs font-medium ${
                                    page === projects.current_page
                                        ? 'border-ea-ink bg-ea-ink text-ea-page'
                                        : 'border-black/15 bg-ea-sheet text-ea-ink hover:border-ea-ink'
                                }`}
                            >
                                {page}
                            </button>
                        ))}
                    </nav>
                )}

                <ContributionSection
                    fallbackEndDate={latestActivityDate}
                    className="mt-20 border-t border-black/10 pt-20"
                />
            </div>
        </AppLayout>
    );
}
