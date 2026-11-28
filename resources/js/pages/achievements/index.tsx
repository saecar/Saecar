import { Head, router } from '@inertiajs/react';
import {
    ArrowUpRightIcon,
    EyeIcon,
    FileTextIcon,
    SearchIcon,
    XIcon,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AchievementWebController from '@/actions/App/Http/Controllers/Web/AchievementController';
import AppLayout from '@/layouts/AppLayout';
import { formatDateId } from '@/lib/format';
import type { AchievementItem, SelectOption } from '@/types';

type AchievementsPageProps = {
    achievements: {
        data: AchievementItem[];
        current_page: number;
        last_page: number;
        total: number;
    };
    filters: {
        category: string;
        type: string;
        search: string;
    };
    categories: SelectOption[];
    types: SelectOption[];
};

const extractYear = (isoDate: string | null | undefined): string => {
    if (!isoDate) return '—';
    const match = isoDate.match(/^(\d{4})/);
    return match ? match[1] : formatDateId(isoDate);
};

export default function AchievementsIndex({
    achievements,
    filters,
    categories,
    types,
}: AchievementsPageProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [previewItem, setPreviewItem] = useState<AchievementItem | null>(
        null,
    );

    const applyFilter = (
        next: Partial<AchievementsPageProps['filters']>,
        page = 1,
    ): void => {
        const merged = {
            category: next.category ?? filters.category,
            type: next.type ?? filters.type,
            search: next.search ?? search,
        };

        router.get(
            AchievementWebController.index.url({
                query: {
                    category: merged.category || undefined,
                    type: merged.type || undefined,
                    search: merged.search || undefined,
                    page: page > 1 ? page : undefined,
                },
            }),
            {},
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleSearch = (event: FormEvent): void => {
        event.preventDefault();
        applyFilter({ search });
    };

    return (
        <AppLayout activeNav="achievements">
            <Head title="Sertifikat & Prestasi" />

            <div className="site-wrap py-20 sm:py-24">
                <header className="flex flex-col justify-between gap-6 border-b border-black/10 pb-8 lg:flex-row lg:items-end">
                    <div className="space-y-3">
                        <p className="type-eyebrow">
                            Kredensial terverifikasi · {achievements.total} item
                        </p>
                        <h1 className="type-section-title">
                            Sertifikat &amp; prestasi
                        </h1>
                        <p className="type-body max-w-prose">
                            Catatan sertifikasi teknis, pelatihan, serta
                            penghargaan kompetisi lengkap dengan tautan
                            verifikasi resmi penerbit.
                        </p>
                    </div>

                    <form
                        onSubmit={handleSearch}
                        className="flex w-full max-w-md items-stretch gap-2"
                    >
                        <label
                            htmlFor="achievements-search"
                            className="sr-only"
                        >
                            Cari sertifikat atau penerbit
                        </label>
                        <input
                            id="achievements-search"
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari judul atau penerbit..."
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

                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/[0.08] pt-4">
                    <div
                        role="tablist"
                        aria-label="Filter kategori prestasi"
                        className="flex flex-wrap items-center gap-6"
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

                    <div className="pb-2">
                        <label htmlFor="type-filter" className="sr-only">
                            Filter tipe pencapaian
                        </label>
                        <select
                            id="type-filter"
                            value={filters.type}
                            onChange={(e) =>
                                applyFilter({ type: e.target.value })
                            }
                            className="min-h-[44px] rounded-full border border-black/15 bg-ea-sheet px-4 py-1.5 font-mono text-xs text-ea-ink focus:border-ea-ink focus:outline-none"
                        >
                            <option value="">Semua tipe</option>
                            {types.map((t) => (
                                <option key={t.value} value={t.value}>
                                    {t.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="pt-8">
                    {achievements.data.length === 0 ? (
                        <div className="type-body rounded-[12px] border border-dashed border-black/15 bg-ea-paper px-6 py-12 text-center">
                            Belum ada sertifikat atau prestasi yang sesuai
                            filter saat ini.
                        </div>
                    ) : (
                        <ul className="divide-y divide-black/10 border-y border-black/10">
                            {achievements.data.map((item) => {
                                const visibleSkills = item.skills.slice(0, 3);
                                const remainingSkills = Math.max(
                                    0,
                                    item.skills.length - 3,
                                );
                                return (
                                    <li
                                        key={item.id}
                                        className="grid grid-cols-1 gap-4 py-6 transition-colors hover:bg-ea-paper/40 md:grid-cols-12 md:items-center md:gap-6 md:px-3"
                                    >
                                        <div className="flex flex-wrap items-center gap-3 md:col-span-3 md:block">
                                            <p className="font-mono text-base font-medium text-ea-ink">
                                                {extractYear(item.issued_at)}
                                            </p>
                                            <p className="type-eyebrow mt-0.5">
                                                {item.type_label} ·{' '}
                                                {item.category_label}
                                            </p>
                                        </div>

                                        <div className="space-y-1.5 md:col-span-6">
                                            <h2 className="type-card-title">
                                                {item.title}
                                            </h2>
                                            <p className="type-body">
                                                {item.issuer}
                                                {item.issued_at
                                                    ? ` · Terbit ${formatDateId(item.issued_at)}`
                                                    : ''}
                                                {item.credential_id
                                                    ? ` · ID ${item.credential_id}`
                                                    : ''}
                                            </p>
                                            {visibleSkills.length > 0 && (
                                                <div className="flex flex-wrap gap-1.5 pt-1">
                                                    {visibleSkills.map(
                                                        (skill) => (
                                                            <span
                                                                key={skill}
                                                                className="rounded-[6px] border border-black/10 px-2 py-0.5 font-mono text-[11px] font-medium text-ea-ink/70"
                                                            >
                                                                {skill}
                                                            </span>
                                                        ),
                                                    )}
                                                    {remainingSkills > 0 && (
                                                        <span className="rounded-[6px] border border-black/10 px-2 py-0.5 font-mono text-[11px] font-medium text-ea-ink/60">
                                                            +{remainingSkills}
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-4 md:col-span-3 md:justify-end">
                                            {item.image_url && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setPreviewItem(item)
                                                    }
                                                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-ea-ink/75 transition-colors hover:text-ea-accent"
                                                >
                                                    <EyeIcon
                                                        className="h-3.5 w-3.5"
                                                        strokeWidth={2}
                                                    />
                                                    <span>Lihat</span>
                                                </button>
                                            )}
                                            {item.file_url && (
                                                <a
                                                    href={item.file_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-ea-ink/75 transition-colors hover:text-ea-accent"
                                                >
                                                    <FileTextIcon
                                                        className="h-3.5 w-3.5"
                                                        strokeWidth={2}
                                                    />
                                                    <span>PDF</span>
                                                </a>
                                            )}
                                            {item.credential_url && (
                                                <a
                                                    href={item.credential_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-ea-ink/75 transition-colors hover:text-ea-accent"
                                                >
                                                    <span>Kredensial</span>
                                                    <ArrowUpRightIcon
                                                        className="h-3.5 w-3.5"
                                                        strokeWidth={2}
                                                    />
                                                </a>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>

                {achievements.last_page > 1 && (
                    <nav
                        aria-label="Navigasi halaman prestasi"
                        className="mt-10 flex items-center justify-center gap-2 pt-4"
                    >
                        {Array.from(
                            { length: achievements.last_page },
                            (_, idx) => idx + 1,
                        ).map((page) => (
                            <button
                                key={page}
                                type="button"
                                onClick={() => applyFilter({}, page)}
                                aria-current={
                                    page === achievements.current_page
                                        ? 'page'
                                        : undefined
                                }
                                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border font-mono text-xs font-medium ${
                                    page === achievements.current_page
                                        ? 'border-ea-ink bg-ea-ink text-ea-page'
                                        : 'border-black/15 bg-ea-sheet text-ea-ink hover:border-ea-ink'
                                }`}
                            >
                                {page}
                            </button>
                        ))}
                    </nav>
                )}
            </div>

            {previewItem && previewItem.image_url && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="cert-preview-title"
                    onClick={() => setPreviewItem(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-ea-ink/75 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-3xl overflow-hidden rounded-[12px] border border-black/20 bg-ea-sheet"
                    >
                        <div className="flex items-center justify-between gap-4 border-b border-black/10 px-5 py-3.5">
                            <div>
                                <h3
                                    id="cert-preview-title"
                                    className="type-card-title text-base"
                                >
                                    {previewItem.title}
                                </h3>
                                <p className="font-mono text-xs text-ea-ink/60">
                                    {previewItem.issuer}
                                </p>
                            </div>
                            <button
                                type="button"
                                aria-label="Tutup pratinjau"
                                onClick={() => setPreviewItem(null)}
                                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-black/15 text-ea-ink hover:border-ea-ink"
                            >
                                <XIcon className="h-4 w-4" strokeWidth={2} />
                            </button>
                        </div>
                        <img
                            src={previewItem.image_url}
                            alt={previewItem.title}
                            className="max-h-[75vh] w-full bg-ea-paper object-contain"
                        />
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
