import { Link, router } from '@inertiajs/react';
import { ArrowRightIcon } from 'lucide-react';
import { useState } from 'react';
import PortfolioWebController from '@/actions/App/Http/Controllers/Web/PortfolioController';
import { formatProjectTitle, getProjectInitials, thumbnail_url } from '@/lib/format';
import type { ProjectItem } from '@/types';

/** Batas jumlah tech stack tag yang tampil per kartu sebelum diringkas "+N". */
export const PORTFOLIO_MAX_TAGS = 3;

export default function ProjectCard({ project }: { project: ProjectItem }) {
    const [imageError, setImageError] = useState(false);
    const detailHref = PortfolioWebController.show(project.slug);
    const displayTitle = formatProjectTitle(project.title);
    const initials = getProjectInitials(displayTitle);
    const imgUrl = thumbnail_url({
        thumbnail: project.thumbnail,
        image_url: project.image_url,
        image_path: project.image_path,
        link_github: project.link_github,
    });
    const visibleStacks = project.stacks.slice(0, PORTFOLIO_MAX_TAGS);
    const remainingCount = Math.max(
        0,
        project.stacks.length - PORTFOLIO_MAX_TAGS,
    );

    const openDetail = () => {
        router.visit(detailHref);
    };

    return (
        <article
            onClick={openDetail}
            className="group flex h-full cursor-pointer flex-col rounded-[12px] border border-black/[0.08] bg-ea-sheet p-6 transition-[transform,border-color] duration-200 hover:-translate-y-[3px] hover:border-black/25"
        >
            <Link
                href={detailHref}
                prefetch
                onClick={(event) => event.stopPropagation()}
                aria-label={`Buka proyek ${displayTitle}`}
                className="block aspect-[16/10] w-full overflow-hidden rounded-[12px] border border-black/[0.08] bg-ea-paper"
            >
                {imgUrl && !imageError ? (
                    <img
                        key={imgUrl}
                        src={imgUrl}
                        alt={displayTitle}
                        className="h-full w-full object-cover"
                        loading="lazy"
                        decoding="async"
                        onError={() => setImageError(true)}
                    />
                ) : (
                    <span className="flex h-full w-full items-center justify-center bg-ea-paper">
                        <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-ea-ink/50 uppercase">
                            {initials}
                        </span>
                    </span>
                )}
            </Link>

            <p className="type-eyebrow mt-2">{project.category_label}</p>

            <h3 className="mt-2 line-clamp-1">
                <Link
                    href={detailHref}
                    prefetch
                    onClick={(event) => event.stopPropagation()}
                    className="type-card-title text-ea-ink"
                >
                    {displayTitle}
                </Link>
            </h3>

            <p className="type-body mt-2 line-clamp-2">
                {project.description ||
                    'Dokumentasi teknis dan detail arsitektur proyek tersedia di halaman detail.'}
            </p>

            {visibleStacks.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                    {visibleStacks.map((stack) => (
                        <span
                            key={stack}
                            className="rounded-[6px] border border-black/10 px-2 py-0.5 font-mono text-[11px] font-medium text-ea-ink/70"
                        >
                            {stack}
                        </span>
                    ))}
                    {remainingCount > 0 && (
                        <span className="rounded-[6px] border border-black/10 px-2 py-0.5 font-mono text-[11px] font-medium text-ea-ink/60">
                            +{remainingCount}
                        </span>
                    )}
                </div>
            )}

            <footer className="mt-auto pt-3">
                <div className="flex items-center justify-between gap-3">
                    <Link
                        href={detailHref}
                        prefetch
                        onClick={(event) => event.stopPropagation()}
                        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-ea-ink/70 transition-colors hover:text-ea-accent"
                    >
                        <span>Lihat detail</span>
                        <ArrowRightIcon
                            className="h-3.5 w-3.5"
                            strokeWidth={2}
                        />
                    </Link>

                    {project.link_github && (
                        <a
                            href={project.link_github}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(event) => event.stopPropagation()}
                            aria-label={`Repositori GitHub ${displayTitle}`}
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-end text-ea-ink/60 transition-colors hover:text-ea-accent"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                                className="h-4 w-4 fill-current"
                            >
                                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.11.78-.25.78-.55 0-.27-.01-1.17-.02-2.12-3.2.69-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.23-1.27-5.23-5.68 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.07 11.07 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.25 5.67.41.36.78 1.07.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.67.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                            </svg>
                        </a>
                    )}
                </div>
            </footer>
        </article>
    );
}
