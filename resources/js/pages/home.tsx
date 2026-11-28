import { Head, Link } from '@inertiajs/react';
import { ArrowRightIcon, ArrowUpRightIcon, CheckIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import ApiProjectController from '@/actions/App/Http/Controllers/Api/V1/ProjectController';
import AchievementWebController from '@/actions/App/Http/Controllers/Web/AchievementController';
import ChatWebController from '@/actions/App/Http/Controllers/Web/ChatController';
import HomeWebController from '@/actions/App/Http/Controllers/Web/HomeController';
import PortfolioWebController from '@/actions/App/Http/Controllers/Web/PortfolioController';
import ServicePricingWebController from '@/actions/App/Http/Controllers/Web/ServicePricingController';
import ContributionSection from '@/components/ContributionSection';
import ProjectCard from '@/components/ProjectCard';
import { Reveal, revealStyle, useScrollPast } from '@/components/Reveal';
import Elias, { type EliasBook } from '@/components/ui/elias-author-hero';
import AppLayout from '@/layouts/AppLayout';
import {
    formatDateId,
    formatProjectTitle,
    formatRepoName,
    formatRupiah,
} from '@/lib/format';
import { apiRequest } from '@/lib/http';
import type { AchievementItem, ProjectItem, ServicePackageItem } from '@/types';

/** Jumlah kolom grid portofolio pada desktop (diubah di sini dan di class grid). */
const PORTFOLIO_GRID_COLS = 12;
/** Jumlah kolom grid portofolio pada tablet. */
const _PORTFOLIO_GRID_COLS_TABLET = 1;
/** Jumlah baris di grid bento */
const BENTO_ROWS = 2;

/** Tautan sosial untuk navbar Elias */
const NAV_SOCIAL_LINKS = [
    { label: 'GitHub', href: 'https://github.com/saecar' },
];

type HomeProps = {
    featuredProjects: ProjectItem[];
    featuredAchievements: AchievementItem[];
    packages: ServicePackageItem[];
    stats: {
        projectsCount: number;
        achievementsCount: number;
        packagesCount: number;
    };
};

const COVER_ARTS: Array<NonNullable<EliasBook['art']>> = [
    'sunrise',
    'lamp',
    'path',
    'days',
];

const COVER_PALETTES: Array<EliasBook['colors']> = [
    { cover: 'var(--color-ea-page)', type: 'var(--color-ea-ink)', spine: 'var(--color-ea-ink)' },
    { cover: 'var(--color-ea-surface)', type: 'var(--color-ea-ink)', spine: 'var(--color-ea-muted)' },
    { cover: 'var(--color-ea-page)', type: 'var(--color-ea-ink)', spine: 'var(--color-ea-ink)' },
    { cover: 'var(--color-ea-surface)', type: 'var(--color-ea-ink)', spine: 'var(--color-ea-muted)' },
];

const splitCoverLines = (title: string): string[] => {
    const words = title.trim().split(/\s+/).filter(Boolean);
    if (words.length <= 1) {
        return [title || 'Proyek'];
    }

    const lines: string[] = [];
    let current = '';

    for (const word of words) {
        if (!current) {
            current = word;
            continue;
        }
        if (`${current} ${word}`.length <= 12 && lines.length < 2) {
            current = `${current} ${word}`;
        } else {
            lines.push(current);
            current = word;
        }
    }

    if (current) {
        lines.push(current);
    }

    return lines.slice(0, 3);
};

const resolveThumbnailUrl = (project: ProjectItem): string | null => {
    if (project.thumbnail_url) return project.thumbnail_url;
    if (project.thumbnail) {
        if (
            project.thumbnail.startsWith('http://') ||
            project.thumbnail.startsWith('https://') ||
            project.thumbnail.startsWith('/')
        ) {
            return project.thumbnail;
        }
        return `/images/projects/${project.thumbnail.replace(/^\/+/, '')}`;
    }
    if (project.image_url) return project.image_url;
    if (!project.image_path) return null;

    if (
        project.image_path.startsWith('http://') ||
        project.image_path.startsWith('https://') ||
        project.image_path.startsWith('/')
    ) {
        return project.image_path;
    }

    return `/storage/${project.image_path}`;
};

const projectToBookSlide = (project: ProjectItem, index: number): EliasBook => {
    const thumbnailUrl = resolveThumbnailUrl(project);
    const displayTitle = formatProjectTitle(project.title);
    const palette = thumbnailUrl
        ? { cover: 'var(--color-ea-surface)', type: 'var(--color-ea-ink)', spine: 'var(--color-ea-ink)' }
        : COVER_PALETTES[index % COVER_PALETTES.length];

    return {
        label: project.category_label || project.category,
        title: displayTitle,
        coverLines: splitCoverLines(displayTitle),
        topics:
            project.stacks.length > 0
                ? project.stacks.slice(0, 3)
                : ['Laravel', 'Web'],
        art: thumbnailUrl ? undefined : COVER_ARTS[index % COVER_ARTS.length],
        thumbnailUrl,
        colors: palette,
        chapter: project.source_repo
            ? formatRepoName(project.source_repo, project.slug)
            : 'Proyek Pilihan',
        chapterTitle: displayTitle,
        text:
            project.description ||
            'Dokumentasi arsitektur, stack teknologi, dan detail implementasi proyek.',
        href: PortfolioWebController.show.url(project.slug),
    };
};

// TODO: Ganti copy final di bawah & lengkapi tautan sosial jika diperlukan.
const CLIENT_LETTER = {
    eyebrow: 'Surat untuk klien',
    greeting: 'Halo calon klien,',
    stamp: 'Kirim',
    postmark: 'Siap Kerja',
    seal: 'SF',
    sealing: 'Siap didiskusikan',
    counter: 'Janji',
    dateLocale: 'id-ID',
    messages: [
        'Estimasi biaya, rincian fitur, dan target waktu kerja disepakati tertulis sebelum proses coding dimulai.',
        'Setiap perubahan dan catatan revisi tersimpan rapi di ruang chat privat agar arah produk tetap terukur.',
        'Kode dibangun modular dengan Laravel, PostgreSQL, dan pengujian otomatis sebelum diserahkan ke server Anda.',
        'Perkembangan kode dapat dipantau rutin lewat repositori GitHub hingga aplikasi berjalan stabil di produksi.',
    ],
    action: {
        label: 'Buka Kalkulator Harga',
        href: ServicePricingWebController.index.url(),
    },
};

export default function Home({
    featuredProjects,
    featuredAchievements,
    packages,
    stats,
}: HomeProps) {
    const heroDetailsRevealed = useScrollPast(40);
    const [carouselProjects, setCarouselProjects] = useState<ProjectItem[]>(featuredProjects);

    useEffect(() => {
        let cancelled = false;

        void apiRequest<{ data: ProjectItem[] }>(
            ApiProjectController.index.url({
                query: { featured: 1, per_page: 6 },
            }),
        )
            .then((res) => {
                if (!cancelled && res.data.length > 0) {
                    setCarouselProjects(res.data);
                }
            })
            .catch(() => {
                // Tetap gunakan featuredProjects dari Inertia jika endpoint gagal
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const activeCarouselItems =
        carouselProjects.length > 0 ? carouselProjects : featuredProjects;
    const projectSlides = activeCarouselItems.map(projectToBookSlide);

    return (
        <AppLayout>
            <div>
            <Head title="Beranda - Saecar Fadhillah" />

            <Elias
                showCursor={false}
                splashKey="saecar:splash:seen:v1"
                deferDetailsOnScroll
                detailsRevealed={heroDetailsRevealed}
                scrollCueLabel="Scroll"
                brand={{ name: 'Saecar', href: HomeWebController.index.url() }}
                name={{ first: 'Saecar', last: 'Fadhillah' }}
                marquee
                outlineLastLetters={['D', 'H']}
                motion={{ depth: { portrait: 0 } }}
                navLinks={{
                    left: [
                        {
                            label: 'Beranda',
                            href: HomeWebController.index.url(),
                            active: true,
                        },
                        {
                            label: 'Portofolio',
                            href: '#portofolio',
                        },
                    ],
                    right: [
                        {
                            label: 'Prestasi',
                            href: '#prestasi',
                        },
                        {
                            label: 'Harga Jasa',
                            href: '#harga-jasa',
                        },
                    ],
                }}
                navCta={{
                    label: 'Chat',
                    href: ChatWebController.index.url(),
                }}
                navStatus={{ label: 'Open for work', detail: 'Proyek baru' }}
                intro={{
                    roles: ['Web Developer', 'Laravel', 'Fullstack'],
                    headline: [
                        'Aplikasi web cepat,',
                        'API rapi dan kuat,',
                        'siap produksi.',
                    ],
                    description:
                        'Membangun backend Laravel + REST API hingga antarmuka penuh: sistem order kafe, LMS, sistem parkir IoT, serta marketplace siap deploy mandiri.',
                }}
                portrait={{
                    src: '/images/saecar-portrait.png',
                    alt: 'Potret Saecar Fadhillah',
                    width: 997,
                    height: 1336,
                }}
                books={projectSlides}
                bookCard={{
                    href: PortfolioWebController.index.url(),
                    open: 'Buka ringkasan proyek',
                    close: 'Tutup dan lanjut ke proyek berikutnya',
                    folio: '01',
                    readPrefix: 'Buka detail proyek',
                }}
                letter={CLIENT_LETTER}
                socialLinks={NAV_SOCIAL_LINKS}
            />

            <Reveal
                as="section"
                id="ringkasan"
                direction="fade"
                anchor
                className="site-wrap border-t border-black/10 py-24"
            >
                <dl className="grid grid-cols-1 gap-8 sm:grid-cols-3">
                    <div className="reveal" style={revealStyle(0)}>
                        <dt className="type-eyebrow">Proyek portofolio</dt>
                        <dd className="mt-2 font-sans text-4xl font-semibold tracking-[-0.02em] text-ea-ink sm:text-5xl">
                            {String(stats.projectsCount).padStart(2, '0')}
                        </dd>
                    </div>
                    <div className="reveal" style={revealStyle(100)}>
                        <dt className="type-eyebrow">
                            Sertifikat & prestasi
                        </dt>
                        <dd className="mt-2 font-sans text-4xl font-semibold tracking-[-0.02em] text-ea-ink sm:text-5xl">
                            {String(stats.achievementsCount).padStart(2, '0')}
                        </dd>
                    </div>
                    <div className="reveal" style={revealStyle(200)}>
                        <dt className="type-eyebrow">Paket layanan web</dt>
                        <dd className="mt-2 font-sans text-4xl font-semibold tracking-[-0.02em] text-ea-ink sm:text-5xl">
                            {String(stats.packagesCount).padStart(2, '0')}
                        </dd>
                    </div>
                </dl>
            </Reveal>

            <Reveal
                as="section"
                id="portofolio"
                direction="fade"
                anchor
                className="site-wrap border-t border-black/10 py-24 lg:py-32"
            >
                <div className="mb-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                    <div className="reveal" style={revealStyle(0)}>
                        <p className="type-eyebrow">Karya pilihan</p>
                        <h2 className="type-section-title mt-2">
                            Proyek unggulan
                        </h2>
                        <p className="type-body mt-3 max-w-prose">
                            Sistem yang dibangun dan disinkronkan otomatis dari
                            repositori GitHub maupun Automation Studio.
                        </p>
                    </div>

                    <div className="reveal sm:shrink-0" style={revealStyle(90)}>
                        <Link
                            href={PortfolioWebController.index()}
                            prefetch
                            className="btn-pill"
                        >
                            <span>Semua portofolio</span>
                            <ArrowRightIcon
                                className="h-4 w-4"
                                strokeWidth={2}
                            />
                        </Link>
                    </div>
                </div>

                {featuredProjects.length === 0 ? (
                    <div
                        className="reveal type-body rounded-[12px] border border-dashed border-black/15 bg-black px-6 py-10 text-center"
                        style={revealStyle(100)}
                    >
                        Belum ada proyek yang dipublikasikan. Sinkronkan repo
                        dari panel Admin atau Automation Studio.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {featuredProjects.map((project, index) => (
                            <div
                                key={project.id}
                                className={`reveal flex [&>*]:flex-1 ${index === 0 ? 'featured-first' : ''}`}
                                style={revealStyle(100 + index * 100)}
                            >
                                <ProjectCard project={project} />
                            </div>
                        ))}
                        {featuredProjects.length % 12 !== 0 && (
                            <div className="reveal flex justify-center pt-8">
                                <span>Lihat semua portofolio</span>
                                <ArrowRightIcon
                                    className="h-4 w-4 transition-transform duration-200"
                                    strokeWidth={2}
                                />
                            </div>
                        )}
                    </div>
                )}
            </Reveal>

            <ContributionSection id="kontribusi" reveal />

            <Reveal
                as="section"
                id="harga-jasa"
                direction="fade"
                anchor
                className="site-wrap border-t border-black/10 py-24 lg:py-32"
            >
                <div className="mb-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                    <div className="reveal" style={revealStyle(0)}>
                        <p className="type-eyebrow">Layanan pengembangan web</p>
                        <h2 className="type-section-title mt-2">
                            Paket harga jasa
                        </h2>
                        <p className="type-body mt-3 max-w-prose">
                            Pilih paket dasar lalu sesuaikan fitur tambahan dan
                            target waktu lewat kalkulator estimasi.
                        </p>
                    </div>

                    <div className="reveal sm:shrink-0" style={revealStyle(90)}>
                        <Link
                            href={ServicePricingWebController.index()}
                            prefetch
                            className="btn-pill btn-pill-primary"
                        >
                            <span>Kalkulator harga</span>
                            <ArrowRightIcon
                                className="h-4 w-4"
                                strokeWidth={2}
                            />
                        </Link>
                    </div>
                </div>

                {packages.length === 0 ? (
                    <div
                        className="reveal type-body rounded-[12px] border border-dashed border-black/15 bg-black px-6 py-10 text-center"
                        style={revealStyle(100)}
                    >
                        Belum ada paket jasa yang aktif saat ini.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {packages.map((pkg, index) => (
                            <article
                                key={pkg.id}
                                style={revealStyle(100 + index * 100)}
                                className={`reveal flex h-full flex-col rounded-[12px] border bg-black p-6 transition-[transform,border-color] duration-200 hover:-translate-y-[3px] hover:border-skin var(--border-strong) ${pkg.is_popular ? 'border-skin' : ''}`}
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-3">
                                        <h3 className="type-card-title">
                                            {pkg.name}
                                        </h3>
                                        {pkg.is_popular && (
                                            <span className="type-eyebrow shrink-0 rounded-[6px] border border-skin px-2 py-0.5">
                                                Pilihan
                                            </span>
                                        )}
                                    </div>

                                    {pkg.tagline && (
                                        <p className="type-body mt-2">
                                            {pkg.tagline}
                                        </p>
                                    )}

                                    <div className="mt-6 border-y border-skin py-4">
                                        <span className="type-eyebrow">
                                            {pkg.price_type_label}
                                        </span>
                                        <p className="mt-1 font-mono text-2xl font-medium text-ea-ink">
                                            {formatRupiah(pkg.base_price)}
                                        </p>
                                        <p className="mt-1 font-mono text-xs text-ea-ink/60">
                                            Estimasi {pkg.estimated_days_min}–{pkg.estimated_days_max} hari kerja
                                        </p>
                                    </div>

                                    <ul className="mt-5 space-y-2.5 text-[15px] leading-[1.6] text-ea-body">
                                        {pkg.features
                                            .slice(0, 4)
                                            .map((feature) => (
                                                <li
                                                    key={feature}
                                                    className="flex items-start gap-2.5"
                                                >
                                                    <CheckIcon
                                                        className="mt-1 h-4 w-4 shrink-0 text-ea-ink"
                                                        strokeWidth={2}
                                                    />
                                                    <span>{feature}</span>
                                                </li>
                                            ))}
                                    </ul>
                                </div>

                                <div className="mt-auto pt-4">
                                    <div className="border-t border-skin pt-4">
                                        <Link
                                            href={ServicePricingWebController.index(
                                                {
                                                    query: {
                                                        package: pkg.slug,
                                                    },
                                                },
                                            )}
                                            prefetch
                                            className="btn-pill w-full justify-between"
                                        >
                                            <span>Hitung di kalkulator</span>
                                            <ArrowRightIcon
                                                className="h-4 w-4"
                                                strokeWidth={2}
                                            />
                                        </Link>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </Reveal>

            <Reveal
                as="section"
                id="prestasi"
                direction="fade"
                anchor
                className="site-wrap border-t border-black/10 py-24 lg:py-32"
            >
                <div className="mb-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                    <div className="reveal" style={revealStyle(0)}>
                        <p className="type-eyebrow">Rekam jejak</p>
                        <h2 className="type-section-title mt-2">
                            Sertifikat & prestasi
                        </h2>
                    </div>

                    <div className="reveal sm:shrink-0" style={revealStyle(90)}>
                        <Link
                            href={AchievementWebController.index()}
                            prefetch
                            className="btn-pill"
                        >
                            <span>Lihat semua prestasi</span>
                            <ArrowRightIcon
                                className="h-4 w-4"
                                strokeWidth={2}
                            />
                        </Link>
                    </div>
                </div>

                {featuredAchievements.length === 0 ? (
                    <div
                        className="reveal type-body rounded-[12px] border border-dashed border-black/15 bg-black px-6 py-10 text-center"
                        style={revealStyle(100)}
                    >
                        Belum ada data prestasi atau sertifikat yang dipublikasikan.
                    </div>
                ) : (
                    <ul className="divide-y divide-skin border-y border-skin">
                        {featuredAchievements.map((item, index) => (
                            <li
                                key={item.id}
                                style={revealStyle(100 + index * 90)}
                                className="reveal flex flex-col justify-between gap-4 py-6 sm:flex-row sm:items-center"
                            >
                                <div className="space-y-1.5">
                                    <p className="type-eyebrow">
                                        {item.type_label} ·{' '}
                                        {item.category_label} ·{' '}
                                        {formatDateId(item.issued_at)}
                                    </p>
                                    <h3 className="type-card-title">
                                        {item.title}
                                    </h3>
                                    <p className="type-body">{item.issuer}</p>
                                </div>

                                <div className="shrink-0">
                                    {item.credential_url ? (
                                        <a
                                            href={item.credential_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-ea-ink/75 transition-colors hover:text-skin"
                                        >
                                            <span>Kredensial</span>
                                            <ArrowUpRightIcon
                                                className="h-3.5 w-3.5"
                                                strokeWidth={2}
                                            />
                                        </a>
                                    ) : (
                                        <Link
                                            href={AchievementWebController.index()}
                                            prefetch
                                            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-ea-ink/75 transition-colors hover:text-skin"
                                        >
                                            <span>Detail</span>
                                            <ArrowUpRightIcon
                                                className="h-3.5 w-3.5"
                                                strokeWidth={2}
                                            />
                                        </Link>
                                    )} 
                                </div>
                            </li>
                        
        )
                    </div>
        </AppLayout>
    );
}