import { ArrowUpRightIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import GithubContributionController from '@/actions/App/Http/Controllers/Api/V1/GithubContributionController';
import ContributionSkyline, {
    type ContributionDay,
} from '@/components/ui/contribution-skyline';
import { revealStyle, useReveal } from '@/components/Reveal';
import { formatDateId } from '@/lib/format';
import { apiRequest } from '@/lib/http';
import { cn } from '@/lib/utils';

const SAECAR_SKYLINE_PALETTE = {
    light: ['var(--color-ea-page)', 'var(--color-ea-muted)', 'var(--color-ea-accent)', 'var(--color-ea-muted)'],
    dark: ['var(--color-ea-surface)', 'var(--color-ea-surface-2)', 'var(--color-ea-accent)', 'var(--color-ea-accent)'],
};

type ContributionApiResponse = {
    data: {
        username: string;
        is_live: boolean;
        days: ContributionDay[];
    };
};

type ContributionSectionProps = {
    id?: string;
    fallbackEndDate?: string | Date;
    className?: string;
    headingLevel?: 'h2' | 'h3';
    reveal?: boolean;
};

export default function ContributionSection({
    id,
    fallbackEndDate,
    className = 'site-wrap border-t border-black/10 py-24 lg:py-32',
    headingLevel = 'h2',
    reveal = false,
}: ContributionSectionProps) {
    const { ref: sectionRef, isVisible } = useReveal<HTMLElement>();
    const [liveDays, setLiveDays] = useState<ContributionDay[] | undefined>(
        undefined,
    );
    const [username, setUsername] = useState('saecar');
    const [selectedDay, setSelectedDay] = useState<ContributionDay | null>(
        null,
    );

    useEffect(() => {
        let cancelled = false;

        void apiRequest<ContributionApiResponse>(
            GithubContributionController.url(),
        )
            .then((res) => {
                if (cancelled) return;
                if (res.data.username) {
                    setUsername(res.data.username);
                }
                if (res.data.is_live && res.data.days.length > 0) {
                    setLiveDays(res.data.days);
                }
            })
            .catch(() => {
                // Tetap gunakan fallback deterministik bila jaringan atau GitHub sedang tidak tersedia
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const isLive = Boolean(liveDays && liveDays.length > 0);
    const Heading = headingLevel;

    return (
        <section
            id={id}
            ref={reveal ? sectionRef : undefined}
            className={cn(
                className,
                'reveal-anchor',
                reveal && 'reveal reveal-fade',
                reveal && isVisible && 'is-visible',
            )}
        >
            <div
                className={cn(
                    'mb-12 flex flex-wrap items-end justify-between gap-6',
                    reveal && 'reveal',
                )}
            >
                <div>
                    <p className="type-eyebrow">
                        Aktivitas pengkodean · 52 minggu
                        {isLive ? ' · GitHub langsung' : ''}
                    </p>
                    <Heading className="type-section-title mt-2">
                        Rekam kontribusi tahunan
                    </Heading>
                    <p className="type-body mt-3 max-w-prose">
                        Peta aktivitas 2D yang bertransformasi menjadi skyline
                        isometrik 3D dari repositori{' '}
                        <a
                            href={`https://github.com/${username}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-ea-ink underline decoration-black/25 underline-offset-4 transition-colors hover:text-ea-accent hover:decoration-ea-accent"
                        >
                            <span>@{username}</span>
                            <ArrowUpRightIcon
                                className="h-3.5 w-3.5"
                                strokeWidth={2}
                            />
                        </a>
                        .
                    </p>
                </div>

                {selectedDay && (
                    <p
                        aria-live="polite"
                        className="rounded-[8px] border border-black/10 bg-ea-paper px-3.5 py-2 font-mono text-xs text-ea-ink"
                    >
                        Dipilih: {formatDateId(`${selectedDay.date}T12:00:00`)}{' '}
                        ·{' '}
                        <strong className="font-medium text-ea-accent">
                            {selectedDay.count}
                        </strong>{' '}
                        commit
                    </p>
                )}
            </div>

            <div
                className={cn(reveal && 'reveal')}
                style={reveal ? revealStyle(110) : undefined}
            >
                <ContributionSkyline
                    data={liveDays}
                    endDate={isLive ? undefined : fallbackEndDate}
                    palette={SAECAR_SKYLINE_PALETTE}
                    unit="commit"
                    unitPlural="commits"
                    locale="en-US"
                    seed={14}
                    onCellClick={setSelectedDay}
                    footer={
                        isLive
                            ? `Data langsung GitHub @${username} (52 minggu) · Geser untuk orbit 3D · Klik dua kali untuk reset · Panah keyboard untuk jelajah sel.`
                            : 'Sampel aktivitas 52 minggu · Geser untuk orbit 3D · Klik dua kali untuk reset · Panah keyboard untuk jelajah sel.'
                    }
                    className="rounded-[12px] [--color-background:var(--surface)] [--color-border:rgb(23_20_18/0.1)]"
                />
            </div>
        </section>
    );
}
