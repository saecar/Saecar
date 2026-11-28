import { Head, router, usePage } from '@inertiajs/react';
import { ArrowRightIcon, CheckIcon, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import ApiPricingController from '@/actions/App/Http/Controllers/Api/V1/ServicePricingController';
import { redirect as oauthRedirect } from '@/actions/App/Http/Controllers/Auth/SocialiteController';
import ChatWebController from '@/actions/App/Http/Controllers/Web/ChatController';
import AppLayout from '@/layouts/AppLayout';
import { formatRupiah } from '@/lib/format';
import { apiRequest } from '@/lib/http';
import type {
    PricingEstimateBreakdown,
    SelectOption,
    ServiceAddonItem,
    ServicePackageItem,
    ServiceQuotationItem,
} from '@/types';

type ServicesPageProps = {
    packages: ServicePackageItem[];
    addons: ServiceAddonItem[];
    addonCategories: SelectOption[];
};

export default function ServicesIndex({
    packages,
    addons,
    addonCategories,
}: ServicesPageProps) {
    const { auth } = usePage().props;
    const user = auth?.user ?? null;

    const [selectedPackageId, setSelectedPackageId] = useState<number | null>(
        () => {
            if (typeof window !== 'undefined') {
                const slugParam = new URLSearchParams(
                    window.location.search,
                ).get('package');
                const matched = slugParam
                    ? packages.find((p) => p.slug === slugParam)
                    : undefined;
                if (matched) return matched.id;
            }
            return packages[0]?.id ?? null;
        },
    );

    const [selectedAddonIds, setSelectedAddonIds] = useState<number[]>([]);
    const [clientNotes, setClientNotes] = useState('');
    const [estimate, setEstimate] = useState<PricingEstimateBreakdown | null>(
        null,
    );
    const [estimating, setEstimating] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [showOAuthModal, setShowOAuthModal] = useState(false);

    useEffect(() => {
        if (selectedPackageId === null) {
            setEstimate(null);
            return;
        }

        let cancelled = false;
        setEstimating(true);
        setErrorMessage(null);

        void apiRequest<{ data: PricingEstimateBreakdown }>(
            ApiPricingController.estimate.url(),
            {
                method: 'POST',
                body: {
                    package_id: selectedPackageId,
                    addon_ids: selectedAddonIds,
                },
            },
        )
            .then((res) => {
                if (!cancelled) {
                    setEstimate(res.data);
                }
            })
            .catch((err: unknown) => {
                if (!cancelled) {
                    setErrorMessage(
                        err instanceof Error
                            ? err.message
                            : 'Gagal menghitung estimasi harga.',
                    );
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setEstimating(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [selectedPackageId, selectedAddonIds]);

    const toggleAddon = (addonId: number): void => {
        setSelectedAddonIds((prev) =>
            prev.includes(addonId)
                ? prev.filter((id) => id !== addonId)
                : [...prev, addonId],
        );
    };

    const handleConsultSubmit = async (): Promise<void> => {
        if (selectedPackageId === null) return;
        setSubmitting(true);
        setErrorMessage(null);

        try {
            if (!user) {
                await apiRequest(
                    ApiPricingController.savePendingQuotation.url(),
                    {
                        method: 'POST',
                        body: {
                            package_id: selectedPackageId,
                            addon_ids: selectedAddonIds,
                            client_notes: clientNotes || null,
                        },
                    },
                );
                setShowOAuthModal(true);
                return;
            }

            const res = await apiRequest<{ data: ServiceQuotationItem }>(
                ApiPricingController.storeQuotation.url(),
                {
                    method: 'POST',
                    body: {
                        package_id: selectedPackageId,
                        addon_ids: selectedAddonIds,
                        client_notes: clientNotes || null,
                    },
                },
            );

            const roomUuid = res.data.chat_room_uuid;
            router.visit(
                ChatWebController.index.url({
                    query: roomUuid ? { room: roomUuid } : undefined,
                }),
            );
        } catch (err: unknown) {
            setErrorMessage(
                err instanceof Error
                    ? err.message
                    : 'Gagal menyimpan estimasi penawaran.',
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AppLayout activeNav="services">
            <Head title="Harga Jasa & Kalkulator Estimasi" />

            <div className="site-wrap space-y-12 py-20 sm:py-24">
                <header className="space-y-3 border-b border-black/10 pb-8">
                    <p className="type-eyebrow">
                        Transparansi biaya &amp; estimasi
                    </p>
                    <h1 className="type-section-title">
                        Harga jasa &amp; kalkulator estimasi
                    </h1>
                    <p className="type-body max-w-prose">
                        Pilih paket dasar dan fitur tambahan yang dibutuhkan.
                        Perhitungan dihitung langsung di server dan dapat dibawa
                        langsung ke Private Chat Room untuk diskusi detail.
                    </p>
                </header>

                {packages.length === 0 ? (
                    <div className="type-body rounded-[12px] border border-dashed border-black/15 bg-ea-paper px-6 py-12 text-center">
                        Belum ada paket jasa yang aktif. Tambahkan paket melalui
                        Dashboard Admin.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                        <div className="space-y-12 lg:col-span-7 xl:col-span-8">
                            <section className="space-y-5">
                                <h2 className="font-sans text-2xl font-semibold tracking-[-0.02em] text-ea-ink">
                                    1. Pilih paket dasar
                                </h2>

                                <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
                                    {packages.map((pkg) => {
                                        const selected =
                                            pkg.id === selectedPackageId;
                                        return (
                                            <button
                                                key={pkg.id}
                                                type="button"
                                                aria-pressed={selected}
                                                onClick={() =>
                                                    setSelectedPackageId(pkg.id)
                                                }
                                                className={`flex h-full min-h-[44px] flex-col justify-between rounded-[12px] border p-6 text-left transition-[transform,border-color,background-color] duration-200 ${
                                                    selected
                                                        ? 'border-black/40 bg-ea-paper'
                                                        : 'border-black/[0.08] bg-ea-sheet hover:-translate-y-[2px] hover:border-black/25'
                                                }`}
                                            >
                                                <div className="w-full">
                                                    <div className="flex w-full items-start justify-between gap-3">
                                                        <span className="type-card-title">
                                                            {pkg.name}
                                                        </span>
                                                        {pkg.is_popular && (
                                                            <span className="type-eyebrow shrink-0 rounded-[6px] border border-black/10 px-2 py-0.5">
                                                                Pilihan
                                                            </span>
                                                        )}
                                                    </div>

                                                    {pkg.tagline && (
                                                        <p className="type-body mt-2">
                                                            {pkg.tagline}
                                                        </p>
                                                    )}

                                                    <div className="mt-5 border-y border-black/[0.08] py-4">
                                                        <span className="type-eyebrow">
                                                            {
                                                                pkg.price_type_label
                                                            }
                                                        </span>
                                                        <p className="mt-1 font-mono text-2xl font-medium text-ea-ink">
                                                            {formatRupiah(
                                                                pkg.base_price,
                                                            )}
                                                        </p>
                                                        <p className="mt-1 font-mono text-xs text-ea-ink/60">
                                                            {
                                                                pkg.estimated_days_min
                                                            }
                                                            –
                                                            {
                                                                pkg.estimated_days_max
                                                            }{' '}
                                                            hari kerja
                                                        </p>
                                                    </div>

                                                    <ul className="mt-4 space-y-2 text-[15px] leading-[1.6] text-ea-body">
                                                        {pkg.features.map(
                                                            (feat) => (
                                                                <li
                                                                    key={feat}
                                                                    className="flex items-start gap-2"
                                                                >
                                                                    <CheckIcon
                                                                        className="mt-1 h-4 w-4 shrink-0 text-ea-accent"
                                                                        strokeWidth={
                                                                            2
                                                                        }
                                                                    />
                                                                    <span>
                                                                        {feat}
                                                                    </span>
                                                                </li>
                                                            ),
                                                        )}
                                                    </ul>
                                                </div>

                                                <div className="mt-auto w-full pt-5">
                                                    <div className="border-t border-black/[0.08] pt-3 font-mono text-[11px] font-medium tracking-[0.06em] uppercase">
                                                        <span
                                                            className={
                                                                selected
                                                                    ? 'text-ea-ink'
                                                                    : 'text-ea-ink/60'
                                                            }
                                                        >
                                                            {selected
                                                                ? 'Terpilih'
                                                                : 'Pilih paket ini'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </section>

                            <section className="space-y-5 border-t border-black/10 pt-10">
                                <h2 className="font-sans text-2xl font-semibold tracking-[-0.02em] text-ea-ink">
                                    2. Pilih fitur tambahan (Add-ons)
                                </h2>

                                {addons.length === 0 ? (
                                    <p className="type-body">
                                        Belum ada fitur tambahan yang tersedia.
                                    </p>
                                ) : (
                                    <div className="divide-y divide-black/[0.08] overflow-hidden rounded-[12px] border border-black/[0.08] bg-ea-sheet">
                                        {addons.map((addon) => {
                                            const checked =
                                                selectedAddonIds.includes(
                                                    addon.id,
                                                );
                                            const catLabel =
                                                addonCategories.find(
                                                    (c) =>
                                                        c.value ===
                                                        addon.category,
                                                )?.label ??
                                                addon.category_label;
                                            return (
                                                <label
                                                    key={addon.id}
                                                    className={`flex min-h-[44px] cursor-pointer items-start gap-4 p-5 transition-colors ${
                                                        checked
                                                            ? 'bg-ea-paper'
                                                            : 'hover:bg-ea-page/60'
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() =>
                                                            toggleAddon(
                                                                addon.id,
                                                            )
                                                        }
                                                        className="mt-1 h-5 w-5 shrink-0 border-black/30 accent-ea-accent"
                                                    />
                                                    <div className="flex-1">
                                                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                                                            <span className="text-base font-semibold text-ea-ink">
                                                                {addon.name}
                                                            </span>
                                                            <span className="font-mono text-sm font-medium text-ea-ink">
                                                                {addon.pricing_mode ===
                                                                'percentage'
                                                                    ? `+${addon.price_value}%`
                                                                    : `+${formatRupiah(addon.price_value)}`}
                                                            </span>
                                                        </div>
                                                        {addon.description && (
                                                            <p className="type-body mt-1">
                                                                {
                                                                    addon.description
                                                                }
                                                            </p>
                                                        )}
                                                        <p className="type-eyebrow mt-2">
                                                            {catLabel}
                                                            {addon.extra_days >
                                                            0
                                                                ? ` · +${addon.extra_days} hari kerja`
                                                                : ''}
                                                        </p>
                                                    </div>
                                                </label>
                                            );
                                        })}
                                    </div>
                                )}
                            </section>

                            <section className="space-y-3 border-t border-black/10 pt-10">
                                <label
                                    htmlFor="client_notes"
                                    className="block font-sans text-xl font-semibold tracking-[-0.01em] text-ea-ink"
                                >
                                    3. Catatan kebutuhan (Opsional)
                                </label>
                                <textarea
                                    id="client_notes"
                                    rows={3}
                                    value={clientNotes}
                                    onChange={(e) =>
                                        setClientNotes(e.target.value)
                                    }
                                    placeholder="Tuliskan alur fitur utama, target rilis, atau integrasi khusus yang dibutuhkan..."
                                    className="w-full rounded-[12px] border border-black/15 bg-ea-sheet px-4 py-3 text-base text-ea-ink placeholder:text-ea-ink/50 focus:border-ea-ink focus:outline-none"
                                />
                            </section>
                        </div>

                        <aside className="lg:col-span-5 xl:col-span-4">
                            <div className="sticky top-6 rounded-[12px] border border-black/15 bg-ea-paper p-6 sm:p-8">
                                <div className="flex items-center justify-between border-b border-black/10 pb-4">
                                    <h2 className="font-sans text-lg font-semibold tracking-[-0.01em] text-ea-ink">
                                        Ringkasan estimasi
                                    </h2>
                                    <span className="type-eyebrow">IDR</span>
                                </div>

                                {errorMessage && (
                                    <div className="mt-4 rounded-[8px] border border-ea-accent bg-ea-sheet p-3 text-sm text-ea-ink">
                                        {errorMessage}
                                    </div>
                                )}

                                {estimate ? (
                                    <div className="mt-5 space-y-5">
                                        <div className="flex items-baseline justify-between gap-4 text-sm">
                                            <span className="font-medium text-ea-ink">
                                                {estimate.package.name}
                                            </span>
                                            <span className="font-mono text-sm text-ea-ink">
                                                {formatRupiah(
                                                    estimate.base_price,
                                                )}
                                            </span>
                                        </div>

                                        {estimate.addons.length > 0 && (
                                            <div className="space-y-2.5 border-t border-black/10 pt-4">
                                                <p className="type-eyebrow">
                                                    Fitur tambahan
                                                </p>
                                                {estimate.addons.map(
                                                    (addon) => (
                                                        <div
                                                            key={addon.id}
                                                            className="flex items-baseline justify-between gap-3 text-sm"
                                                        >
                                                            <span className="text-ea-body">
                                                                {addon.name}
                                                            </span>
                                                            <span className="font-mono text-xs text-ea-ink">
                                                                +
                                                                {formatRupiah(
                                                                    addon.computed_amount,
                                                                )}
                                                            </span>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        )}

                                        <div className="border-t border-black/20 pt-5">
                                            <p className="type-eyebrow">
                                                Total estimasi biaya
                                            </p>
                                            <p className="mt-1 font-mono text-3xl font-medium tracking-tight text-ea-ink sm:text-4xl">
                                                {estimating
                                                    ? 'Menghitung...'
                                                    : formatRupiah(
                                                          estimate.total_price,
                                                      )}
                                            </p>

                                            <div className="mt-4 border-l border-black/20 pl-3">
                                                <p className="type-eyebrow">
                                                    Estimasi waktu pengerjaan
                                                </p>
                                                <p className="mt-0.5 font-mono text-base font-medium text-ea-ink">
                                                    {
                                                        estimate.estimated_days_min
                                                    }
                                                    –
                                                    {
                                                        estimate.estimated_days_max
                                                    }{' '}
                                                    hari kerja
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={submitting || estimating}
                                            onClick={() =>
                                                void handleConsultSubmit()
                                            }
                                            className="btn-pill btn-pill-primary w-full justify-between disabled:opacity-50"
                                        >
                                            <span>
                                                {submitting
                                                    ? 'Menyimpan estimasi...'
                                                    : 'Lanjut ke chat'}
                                            </span>
                                            <ArrowRightIcon
                                                className="h-4 w-4"
                                                strokeWidth={2}
                                            />
                                        </button>

                                        <p className="font-mono text-xs leading-relaxed text-ea-ink/60">
                                            {user
                                                ? `Masuk sebagai ${user.name}. Kartu estimasi otomatis dikirim ke Private Chat Room.`
                                                : 'Draft estimasi disimpan sementara sebelum diarahkan ke login Google atau GitHub.'}
                                        </p>
                                    </div>
                                ) : (
                                    <p className="type-body mt-5">
                                        Pilih paket untuk melihat rincian harga.
                                    </p>
                                )}
                            </div>
                        </aside>
                    </div>
                )}
            </div>

            {showOAuthModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="oauth-modal-title"
                    onClick={() => setShowOAuthModal(false)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-ea-ink/70 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md rounded-[12px] border border-black/20 bg-ea-sheet p-6 sm:p-8"
                    >
                        <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-4">
                            <h3
                                id="oauth-modal-title"
                                className="type-card-title"
                            >
                                Masuk ke Private Chat
                            </h3>
                            <button
                                type="button"
                                aria-label="Tutup dialog"
                                onClick={() => setShowOAuthModal(false)}
                                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-black/15 text-ea-ink hover:border-ea-ink"
                            >
                                <XIcon className="h-4 w-4" strokeWidth={2} />
                            </button>
                        </div>

                        <p className="type-body mt-4">
                            Draft estimasi harga Anda sudah disimpan di sesi.
                            Masuk lewat Google atau GitHub untuk otomatis
                            membuka ruang chat privat dengan struk penawaran
                            ini.
                        </p>

                        <div className="mt-6 space-y-3">
                            <a
                                href={oauthRedirect.url('google')}
                                className="btn-pill w-full justify-between"
                            >
                                <span>Lanjutkan dengan Google</span>
                                <ArrowRightIcon
                                    className="h-4 w-4"
                                    strokeWidth={2}
                                />
                            </a>
                            <a
                                href={oauthRedirect.url('github')}
                                className="btn-pill btn-pill-primary w-full justify-between"
                            >
                                <span>Lanjutkan dengan GitHub</span>
                                <ArrowRightIcon
                                    className="h-4 w-4"
                                    strokeWidth={2}
                                />
                            </a>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
