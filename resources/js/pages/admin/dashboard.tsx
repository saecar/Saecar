import { Head, Link } from '@inertiajs/react';
import { ArrowUpRightIcon } from 'lucide-react';
import { useState } from 'react';
import ChatWebController from '@/actions/App/Http/Controllers/Web/ChatController';
import AchievementsTab from '@/components/admin/AchievementsTab';
import PricingTab from '@/components/admin/PricingTab';
import ProjectsTab from '@/components/admin/ProjectsTab';
import QuotationsTab from '@/components/admin/QuotationsTab';
import AppLayout from '@/layouts/AppLayout';
import type {
    AchievementItem,
    GithubSyncLogItem,
    ProjectItem,
    SelectOption,
    ServiceAddonItem,
    ServicePackageItem,
    ServiceQuotationItem,
} from '@/types';

type AdminDashboardProps = {
    projects: ProjectItem[];
    syncLogs: GithubSyncLogItem[];
    achievements: AchievementItem[];
    packages: ServicePackageItem[];
    addons: ServiceAddonItem[];
    quotations: ServiceQuotationItem[];
    options: {
        projectCategories: SelectOption[];
        achievementCategories: SelectOption[];
        achievementTypes: SelectOption[];
        priceTypes: SelectOption[];
        addonCategories: SelectOption[];
        addonPricingModes: SelectOption[];
        quotationStatuses: SelectOption[];
    };
};

type AdminTab = 'projects' | 'achievements' | 'pricing' | 'quotations';

export default function AdminDashboard({
    projects,
    syncLogs,
    achievements,
    packages,
    addons,
    quotations,
    options,
}: AdminDashboardProps) {
    const [activeTab, setActiveTab] = useState<AdminTab>('projects');

    const tabs: Array<{ key: AdminTab; label: string; count: number }> = [
        {
            key: 'projects',
            label: 'Portofolio & GitHub Sync',
            count: projects.length,
        },
        {
            key: 'achievements',
            label: 'Sertifikat & Prestasi',
            count: achievements.length,
        },
        {
            key: 'pricing',
            label: 'Paket & Harga Jasa',
            count: packages.length + addons.length,
        },
        {
            key: 'quotations',
            label: 'Penawaran Klien',
            count: quotations.length,
        },
    ];

    return (
        <AppLayout activeNav="admin">
            <Head title="Panel Admin — Saecar" />

            <div className="ea-wrap space-y-6 py-8 sm:py-10">
                <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[rgb(23_20_18/0.2)] pb-5">
                    <div>
                        <p className="font-mono text-xs font-medium tracking-[0.14em] text-ea-accent uppercase">
                            Owner Workspace
                        </p>
                        <h1 className="mt-1 font-ea-display text-2xl font-black tracking-tight uppercase sm:text-3xl">
                            Panel Kontrol Admin
                        </h1>
                        <p className="mt-1 text-sm text-ea-muted">
                            Kelola proyek portofolio, riwayat sinkronisasi
                            GitHub, sertifikat, paket harga, dan penawaran
                            klien.
                        </p>
                    </div>

                    <Link
                        href={ChatWebController.index()}
                        prefetch
                        className="inline-flex min-h-[44px] items-center gap-2 border border-ea-ink bg-ea-sheet px-4 py-2 font-mono text-xs font-medium tracking-[0.08em] text-ea-ink uppercase transition-colors hover:bg-ea-ink hover:text-ea-page"
                    >
                        <span>Buka Inbox Klien</span>
                        <ArrowUpRightIcon
                            className="h-3.5 w-3.5"
                            strokeWidth={2}
                        />
                    </Link>
                </header>

                <div
                    role="tablist"
                    aria-label="Tab manajemen admin"
                    className="flex flex-wrap items-center gap-6 border-b border-[rgb(23_20_18/0.16)]"
                >
                    {tabs.map((tab) => {
                        const isSelected = activeTab === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={isSelected}
                                onClick={() => setActiveTab(tab.key)}
                                className={`inline-flex min-h-[44px] items-center gap-2 border-b-2 pb-2 font-mono text-xs font-medium tracking-[0.08em] uppercase transition-colors ${
                                    isSelected
                                        ? 'border-ea-accent text-ea-ink'
                                        : 'border-transparent text-ea-muted hover:text-ea-ink'
                                }`}
                            >
                                <span>{tab.label}</span>
                                <span
                                    className={`px-1.5 py-0.5 text-[11px] ${
                                        isSelected
                                            ? 'bg-ea-ink text-ea-page'
                                            : 'bg-ea-paper text-ea-muted'
                                    }`}
                                >
                                    {tab.count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {activeTab === 'projects' && (
                    <ProjectsTab
                        projects={projects}
                        syncLogs={syncLogs}
                        categories={options.projectCategories}
                    />
                )}

                {activeTab === 'achievements' && (
                    <AchievementsTab
                        achievements={achievements}
                        categories={options.achievementCategories}
                        types={options.achievementTypes}
                    />
                )}

                {activeTab === 'pricing' && (
                    <PricingTab
                        packages={packages}
                        addons={addons}
                        priceTypes={options.priceTypes}
                        addonCategories={options.addonCategories}
                        addonPricingModes={options.addonPricingModes}
                    />
                )}

                {activeTab === 'quotations' && (
                    <QuotationsTab
                        quotations={quotations}
                        statuses={options.quotationStatuses}
                    />
                )}
            </div>
        </AppLayout>
    );
}
