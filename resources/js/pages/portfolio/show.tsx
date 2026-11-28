import { Head, Link } from '@inertiajs/react';
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from 'lucide-react';
import { useState } from 'react';
import PortfolioWebController from '@/actions/App/Http/Controllers/Web/PortfolioController';
import ServicePricingWebController from '@/actions/App/Http/Controllers/Web/ServicePricingController';
import ProjectCard from '@/components/ProjectCard';
import AppLayout from '@/layouts/AppLayout';
import {
    formatDateId,
    formatProjectTitle,
    formatRepoName,
    getProjectInitials,
} from '@/lib/format';
import type { ProjectItem } from '@/types';

type PortfolioShowProps = {
    project: ProjectItem;
    relatedProjects: ProjectItem[];
};

export default function PortfolioShow({
    project,
    relatedProjects,
}: PortfolioShowProps) {
    const [imageError, setImageError] = useState(false);
    const displayTitle = formatProjectTitle(project.title);
    const initials = getProjectInitials(displayTitle);
    const thumbnailUrl = project.thumbnail_url || project.image_url;
    const repoLabel = project.source_repo
        ? formatRepoName(project.source_repo, project.slug)
        : null;

    return (
        <AppLayout activeNav="portfolio">
            <Head title={displayTitle} />

            <div className="site-wrap space-y-12 py-20 sm:py-24">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-4">
                    <Link
                        href={PortfolioWebController.index()}
                        prefetch
                        className="inline-flex min-h-[44px] items-center gap-2 font-mono text-xs font-medium tracking-[0.06em] text-ea-ink/65 uppercase transition-colors hover:text-ea-ink"
                    >
                        <ArrowLeftIcon className="h-4 w-4" strokeWidth={2} />
                        <span>Kembali ke portofolio</span>
                    </Link>

                    <span className="type-eyebrow rounded-[6px] border border-black/10 bg-ea-paper px-3 py-1">
                        {project.category_label}
                    </span>
                </div>

                <article className="space-y-8">
                    <header className="flex flex-col justify-between gap-8 border-b border-black/10 pb-8 lg:flex-row lg:items-end">
                        <div className="max-w-3xl space-y-3">
                            <h1 className="type-section-title">
                                {displayTitle}
                            </h1>
                            {project.description && (
                                <p className="type-body max-w-prose">
                                    {project.description}
                                </p>
                            )}
                            {project.last_synced_at && (
                                <p className="font-mono text-xs text-ea-ink/60">
                                    Disinkronkan:{' '}
                                    {formatDateId(project.last_synced_at)}
                                    {repoLabel ? ` · ${repoLabel}` : ''}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 lg:shrink-0 lg:justify-end">
                            <Link
                                href={ServicePricingWebController.index()}
                                prefetch
                                className="btn-pill btn-pill-primary"
                            >
                                <span>Pesan proyek serupa</span>
                                <ArrowRightIcon
                                    className="h-4 w-4"
                                    strokeWidth={2}
                                />
                            </Link>
                            {project.link_demo && (
                                <a
                                    href={project.link_demo}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn-pill"
                                >
                                    <span>Live demo</span>
                                    <ArrowUpRightIcon
                                        className="h-3.5 w-3.5"
                                        strokeWidth={2}
                                    />
                                </a>
                            )}
                            {project.link_github && (
                                <a
                                    href={project.link_github}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn-pill"
                                >
                                    <span>Source GitHub</span>
                                    <ArrowUpRightIcon
                                        className="h-3.5 w-3.5"
                                        strokeWidth={2}
                                    />
                                </a>
                            )}
                        </div>
                    </header>

                    {thumbnailUrl && !imageError ? (
                        <div className="aspect-[16/10] w-full overflow-hidden rounded-[12px] border border-black/[0.08] bg-ea-paper">
                            <img
                                src={thumbnailUrl}
                                alt={displayTitle}
                                className="h-full w-full object-cover"
                                loading="lazy"
                                decoding="async"
                                onError={() => setImageError(true)}
                            />
                        </div>
                    ) : (
                        <div className="flex aspect-[16/10] w-full items-center justify-center rounded-[12px] border border-black/[0.08] bg-ea-paper">
                            <span className="font-mono text-2xl font-medium tracking-[0.06em] text-ea-ink/40 uppercase">
                                {initials}
                            </span>
                        </div>
                    )}

                    {project.stacks.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 border-b border-black/10 pb-6">
                            <span className="type-eyebrow mr-2">
                                Tech stack
                            </span>
                            {project.stacks.map((stack) => (
                                <span
                                    key={stack}
                                    className="rounded-[6px] border border-black/10 px-2.5 py-1 font-mono text-xs font-medium text-ea-ink/75"
                                >
                                    {stack}
                                </span>
                            ))}
                        </div>
                    )}

                    {project.content_html ? (
                        <section className="rounded-[12px] border border-black/[0.08] bg-ea-sheet p-6 sm:p-10">
                            <p className="type-eyebrow mb-6 border-b border-black/[0.08] pb-3">
                                Dokumentasi proyek (README)
                            </p>
                            <div
                                className="markdown-body"
                                dangerouslySetInnerHTML={{
                                    __html: project.content_html,
                                }}
                            />
                        </section>
                    ) : (
                        project.content && (
                            <section className="rounded-[12px] border border-black/[0.08] bg-ea-paper p-6 sm:p-10">
                                <pre className="font-mono text-sm whitespace-pre-wrap text-ea-body">
                                    {project.content}
                                </pre>
                            </section>
                        )
                    )}
                </article>

                {relatedProjects.length > 0 && (
                    <section className="space-y-8 border-t border-black/10 pt-16">
                        <h2 className="type-section-title text-2xl sm:text-3xl">
                            Proyek terkait lainnya
                        </h2>
                        <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {relatedProjects.map((item) => (
                                <ProjectCard key={item.id} project={item} />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </AppLayout>
    );
}
