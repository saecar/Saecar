import { router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AdminServiceAddonController from '@/actions/App/Http/Controllers/Api/V1/Admin/ServiceAddonController';
import AdminServicePackageController from '@/actions/App/Http/Controllers/Api/V1/Admin/ServicePackageController';
import { formatRupiah } from '@/lib/format';
import { apiRequest } from '@/lib/http';
import type {
    SelectOption,
    ServiceAddonItem,
    ServicePackageItem,
} from '@/types';

type PricingTabProps = {
    packages: ServicePackageItem[];
    addons: ServiceAddonItem[];
    priceTypes: SelectOption[];
    addonCategories: SelectOption[];
    addonPricingModes: SelectOption[];
};

const INPUT_CLASS =
    'min-h-[44px] w-full border border-[rgb(23_20_18/0.28)] bg-ea-page px-3 py-2 text-sm text-ea-ink placeholder:text-ea-muted focus:border-ea-ink focus:outline-none';

export default function PricingTab({
    packages,
    addons,
    priceTypes,
    addonCategories,
    addonPricingModes,
}: PricingTabProps) {
    const [pkgId, setPkgId] = useState<number | null>(null);
    const [pkgName, setPkgName] = useState('');
    const [pkgTagline, setPkgTagline] = useState('');
    const [pkgPrice, setPkgPrice] = useState('1500000');
    const [pkgType, setPkgType] = useState(priceTypes[0]?.value ?? 'fixed');
    const [pkgMinDays, setPkgMinDays] = useState('3');
    const [pkgMaxDays, setPkgMaxDays] = useState('7');
    const [pkgFeatures, setPkgFeatures] = useState('');
    const [pkgPopular, setPkgPopular] = useState(false);

    const [addonId, setAddonId] = useState<number | null>(null);
    const [addonName, setAddonName] = useState('');
    const [addonCategory, setAddonCategory] = useState(
        addonCategories[0]?.value ?? 'fitur',
    );
    const [addonMode, setAddonMode] = useState(
        addonPricingModes[0]?.value ?? 'fixed',
    );
    const [addonValue, setAddonValue] = useState('500000');
    const [addonExtraDays, setAddonExtraDays] = useState('1');
    const [addonDesc, setAddonDesc] = useState('');

    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState<{
        type: 'ok' | 'err';
        text: string;
    } | null>(null);

    const handleSavePackage = async (event: FormEvent): Promise<void> => {
        event.preventDefault();
        setBusy(true);
        setMsg(null);

        try {
            const payload = {
                name: pkgName,
                tagline: pkgTagline || null,
                base_price: Number(pkgPrice) || 0,
                price_type: pkgType,
                estimated_days_min: Number(pkgMinDays) || 1,
                estimated_days_max: Number(pkgMaxDays) || 3,
                features: pkgFeatures
                    .split('\n')
                    .map((f) => f.trim())
                    .filter(Boolean),
                is_popular: pkgPopular,
                is_active: true,
            };

            if (pkgId !== null) {
                await apiRequest(
                    AdminServicePackageController.update.url(pkgId),
                    {
                        method: 'PATCH',
                        body: payload,
                    },
                );
                setMsg({
                    type: 'ok',
                    text: 'Harga paket jasa diperbarui.',
                });
            } else {
                await apiRequest(AdminServicePackageController.store.url(), {
                    method: 'POST',
                    body: payload,
                });
                setMsg({
                    type: 'ok',
                    text: 'Paket jasa baru ditambahkan.',
                });
            }

            setPkgId(null);
            setPkgName('');
            setPkgTagline('');
            setPkgFeatures('');
            router.reload({ only: ['packages'] });
        } catch (err: unknown) {
            setMsg({
                type: 'err',
                text:
                    err instanceof Error
                        ? err.message
                        : 'Gagal menyimpan paket jasa.',
            });
        } finally {
            setBusy(false);
        }
    };

    const handleEditPackage = (pkg: ServicePackageItem): void => {
        setPkgId(pkg.id);
        setPkgName(pkg.name);
        setPkgTagline(pkg.tagline ?? '');
        setPkgPrice(String(pkg.base_price));
        setPkgType(pkg.price_type);
        setPkgMinDays(String(pkg.estimated_days_min));
        setPkgMaxDays(String(pkg.estimated_days_max));
        setPkgFeatures(pkg.features.join('\n'));
        setPkgPopular(pkg.is_popular);
    };

    const handleDeletePackage = async (id: number): Promise<void> => {
        setBusy(true);
        setMsg(null);
        try {
            await apiRequest(AdminServicePackageController.destroy.url(id), {
                method: 'DELETE',
            });
            setMsg({ type: 'ok', text: 'Paket jasa dihapus.' });
            router.reload({ only: ['packages'] });
        } catch (err: unknown) {
            setMsg({
                type: 'err',
                text:
                    err instanceof Error
                        ? err.message
                        : 'Gagal menghapus paket jasa.',
            });
        } finally {
            setBusy(false);
        }
    };

    const handleSaveAddon = async (event: FormEvent): Promise<void> => {
        event.preventDefault();
        setBusy(true);
        setMsg(null);

        try {
            const payload = {
                name: addonName,
                category: addonCategory,
                pricing_mode: addonMode,
                price_value: Number(addonValue) || 0,
                extra_days: Number(addonExtraDays) || 0,
                description: addonDesc || null,
                is_active: true,
            };

            if (addonId !== null) {
                await apiRequest(
                    AdminServiceAddonController.update.url(addonId),
                    {
                        method: 'PATCH',
                        body: payload,
                    },
                );
                setMsg({ type: 'ok', text: 'Add-on diperbarui.' });
            } else {
                await apiRequest(AdminServiceAddonController.store.url(), {
                    method: 'POST',
                    body: payload,
                });
                setMsg({ type: 'ok', text: 'Add-on baru ditambahkan.' });
            }

            setAddonId(null);
            setAddonName('');
            setAddonDesc('');
            router.reload({ only: ['addons'] });
        } catch (err: unknown) {
            setMsg({
                type: 'err',
                text:
                    err instanceof Error
                        ? err.message
                        : 'Gagal menyimpan add-on.',
            });
        } finally {
            setBusy(false);
        }
    };

    const handleEditAddon = (addon: ServiceAddonItem): void => {
        setAddonId(addon.id);
        setAddonName(addon.name);
        setAddonCategory(addon.category);
        setAddonMode(addon.pricing_mode);
        setAddonValue(String(addon.price_value));
        setAddonExtraDays(String(addon.extra_days));
        setAddonDesc(addon.description ?? '');
    };

    const handleDeleteAddon = async (id: number): Promise<void> => {
        setBusy(true);
        setMsg(null);
        try {
            await apiRequest(AdminServiceAddonController.destroy.url(id), {
                method: 'DELETE',
            });
            setMsg({ type: 'ok', text: 'Add-on dihapus.' });
            router.reload({ only: ['addons'] });
        } catch (err: unknown) {
            setMsg({
                type: 'err',
                text:
                    err instanceof Error
                        ? err.message
                        : 'Gagal menghapus add-on.',
            });
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="space-y-8">
            {msg && (
                <div
                    role="status"
                    className={`border px-4 py-2.5 text-sm ${
                        msg.type === 'err'
                            ? 'border-ea-accent bg-ea-paper text-ea-ink'
                            : 'border-ea-ink bg-ea-sheet text-ea-ink'
                    }`}
                >
                    {msg.text}
                </div>
            )}

            <section className="space-y-4">
                <form
                    onSubmit={(e) => void handleSavePackage(e)}
                    className="space-y-4 border border-[rgb(23_20_18/0.2)] bg-ea-sheet p-5"
                >
                    <div className="flex items-center justify-between border-b border-[rgb(23_20_18/0.12)] pb-3">
                        <h2 className="font-mono text-xs font-medium tracking-[0.12em] text-ea-ink uppercase">
                            {pkgId !== null
                                ? 'Edit Paket Jasa Web'
                                : 'Tambah / Atur Paket Jasa Web'}
                        </h2>
                        {pkgId !== null && (
                            <button
                                type="button"
                                onClick={() => setPkgId(null)}
                                className="min-h-[44px] px-2 font-mono text-xs text-ea-accent uppercase hover:text-ea-ink"
                            >
                                Batal
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                        <input
                            type="text"
                            required
                            aria-label="Nama Paket"
                            value={pkgName}
                            onChange={(e) => setPkgName(e.target.value)}
                            placeholder="Nama Paket"
                            className={INPUT_CLASS}
                        />
                        <input
                            type="number"
                            required
                            min={0}
                            aria-label="Harga Dasar (Rp)"
                            value={pkgPrice}
                            onChange={(e) => setPkgPrice(e.target.value)}
                            placeholder="Harga Dasar (Rp)"
                            className={`${INPUT_CLASS} font-mono`}
                        />
                        <select
                            aria-label="Tipe Harga"
                            value={pkgType}
                            onChange={(e) => setPkgType(e.target.value)}
                            className={INPUT_CLASS}
                        >
                            {priceTypes.map((pt) => (
                                <option key={pt.value} value={pt.value}>
                                    {pt.label}
                                </option>
                            ))}
                        </select>
                        <input
                            type="text"
                            aria-label="Tagline singkat"
                            value={pkgTagline}
                            onChange={(e) => setPkgTagline(e.target.value)}
                            placeholder="Tagline singkat"
                            className={INPUT_CLASS}
                        />
                        <input
                            type="number"
                            min={1}
                            aria-label="Minimum Hari Kerja"
                            value={pkgMinDays}
                            onChange={(e) => setPkgMinDays(e.target.value)}
                            placeholder="Min Hari"
                            className={`${INPUT_CLASS} font-mono`}
                        />
                        <input
                            type="number"
                            min={1}
                            aria-label="Maksimum Hari Kerja"
                            value={pkgMaxDays}
                            onChange={(e) => setPkgMaxDays(e.target.value)}
                            placeholder="Max Hari"
                            className={`${INPUT_CLASS} font-mono`}
                        />
                    </div>

                    <textarea
                        rows={3}
                        aria-label="Daftar fitur paket"
                        value={pkgFeatures}
                        onChange={(e) => setPkgFeatures(e.target.value)}
                        placeholder="Daftar fitur (1 fitur per baris)"
                        className="w-full border border-[rgb(23_20_18/0.28)] bg-ea-page px-3 py-2 text-sm text-ea-ink placeholder:text-ea-muted focus:border-ea-ink focus:outline-none"
                    />

                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs text-ea-ink">
                        <input
                            type="checkbox"
                            checked={pkgPopular}
                            onChange={(e) => setPkgPopular(e.target.checked)}
                            className="h-4 w-4 accent-ea-accent"
                        />
                        <span>Tandai sebagai Paket Populer</span>
                    </label>

                    <div>
                        <button
                            type="submit"
                            disabled={busy}
                            className="inline-flex min-h-[44px] items-center bg-ea-ink px-5 py-2 font-mono text-xs font-medium tracking-[0.1em] text-ea-page uppercase transition-colors hover:bg-ea-accent disabled:opacity-50"
                        >
                            {pkgId !== null
                                ? 'Simpan Perubahan Harga'
                                : 'Tambah Paket Jasa'}
                        </button>
                    </div>
                </form>

                <div className="overflow-x-auto border border-[rgb(23_20_18/0.2)] bg-ea-sheet">
                    <table className="w-full border-collapse text-left text-xs">
                        <thead className="border-b border-[rgb(23_20_18/0.18)] bg-ea-paper font-mono tracking-[0.08em] text-ea-muted uppercase">
                            <tr>
                                <th className="px-4 py-3">Paket</th>
                                <th className="px-4 py-3">Harga Dasar</th>
                                <th className="px-4 py-3">Durasi</th>
                                <th className="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgb(23_20_18/0.12)]">
                            {packages.map((pkg) => (
                                <tr
                                    key={pkg.id}
                                    className="hover:bg-ea-page/60"
                                >
                                    <td className="px-4 py-3 text-sm font-medium text-ea-ink">
                                        {pkg.name}
                                    </td>
                                    <td className="px-4 py-3 font-mono font-medium text-ea-ink">
                                        {formatRupiah(pkg.base_price)}
                                    </td>
                                    <td className="px-4 py-3 font-mono text-ea-muted">
                                        {pkg.estimated_days_min}–
                                        {pkg.estimated_days_max} hari
                                    </td>
                                    <td className="space-x-2 px-4 py-3 text-right whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleEditPackage(pkg)
                                            }
                                            className="min-h-[44px] px-2 font-mono text-xs font-medium text-ea-ink uppercase hover:text-ea-accent"
                                        >
                                            Ubah Harga
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                void handleDeletePackage(pkg.id)
                                            }
                                            className="min-h-[44px] px-2 font-mono text-xs font-medium text-ea-accent uppercase hover:text-ea-ink"
                                        >
                                            Hapus
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="space-y-4 border-t border-[rgb(23_20_18/0.16)] pt-6">
                <form
                    onSubmit={(e) => void handleSaveAddon(e)}
                    className="space-y-4 border border-[rgb(23_20_18/0.2)] bg-ea-sheet p-5"
                >
                    <div className="flex items-center justify-between border-b border-[rgb(23_20_18/0.12)] pb-3">
                        <h2 className="font-mono text-xs font-medium tracking-[0.12em] text-ea-ink uppercase">
                            {addonId !== null
                                ? 'Edit Add-on Kalkulator'
                                : 'Tambah Add-on Kalkulator'}
                        </h2>
                        {addonId !== null && (
                            <button
                                type="button"
                                onClick={() => setAddonId(null)}
                                className="min-h-[44px] px-2 font-mono text-xs text-ea-accent uppercase hover:text-ea-ink"
                            >
                                Batal
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                        <input
                            type="text"
                            required
                            aria-label="Nama Add-on"
                            value={addonName}
                            onChange={(e) => setAddonName(e.target.value)}
                            placeholder="Nama Add-on"
                            className={INPUT_CLASS}
                        />
                        <select
                            aria-label="Kategori Add-on"
                            value={addonCategory}
                            onChange={(e) => setAddonCategory(e.target.value)}
                            className={INPUT_CLASS}
                        >
                            {addonCategories.map((c) => (
                                <option key={c.value} value={c.value}>
                                    {c.label}
                                </option>
                            ))}
                        </select>
                        <select
                            aria-label="Mode Tarif Add-on"
                            value={addonMode}
                            onChange={(e) => setAddonMode(e.target.value)}
                            className={INPUT_CLASS}
                        >
                            {addonPricingModes.map((m) => (
                                <option key={m.value} value={m.value}>
                                    {m.label}
                                </option>
                            ))}
                        </select>
                        <input
                            type="number"
                            required
                            min={0}
                            aria-label="Nilai Tarif Add-on"
                            value={addonValue}
                            onChange={(e) => setAddonValue(e.target.value)}
                            placeholder="Nominal Rp atau Persen (%)"
                            className={`${INPUT_CLASS} font-mono`}
                        />
                        <input
                            type="number"
                            min={0}
                            aria-label="Tambahan Hari"
                            value={addonExtraDays}
                            onChange={(e) => setAddonExtraDays(e.target.value)}
                            placeholder="Tambahan Hari"
                            className={`${INPUT_CLASS} font-mono`}
                        />
                        <input
                            type="text"
                            aria-label="Keterangan singkat add-on"
                            value={addonDesc}
                            onChange={(e) => setAddonDesc(e.target.value)}
                            placeholder="Keterangan singkat"
                            className={INPUT_CLASS}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={busy}
                        className="inline-flex min-h-[44px] items-center bg-ea-ink px-5 py-2 font-mono text-xs font-medium tracking-[0.1em] text-ea-page uppercase transition-colors hover:bg-ea-accent disabled:opacity-50"
                    >
                        {addonId !== null
                            ? 'Simpan Perubahan Add-on'
                            : 'Tambah Add-on'}
                    </button>
                </form>

                <div className="overflow-x-auto border border-[rgb(23_20_18/0.2)] bg-ea-sheet">
                    <table className="w-full border-collapse text-left text-xs">
                        <thead className="border-b border-[rgb(23_20_18/0.18)] bg-ea-paper font-mono tracking-[0.08em] text-ea-muted uppercase">
                            <tr>
                                <th className="px-4 py-3">Add-on</th>
                                <th className="px-4 py-3">Tarif</th>
                                <th className="px-4 py-3">Hari</th>
                                <th className="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgb(23_20_18/0.12)]">
                            {addons.map((addon) => (
                                <tr
                                    key={addon.id}
                                    className="hover:bg-ea-page/60"
                                >
                                    <td className="px-4 py-3 text-sm font-medium text-ea-ink">
                                        {addon.name}
                                    </td>
                                    <td className="px-4 py-3 font-mono font-medium text-ea-ink">
                                        {addon.pricing_mode === 'percentage'
                                            ? `+${addon.price_value}%`
                                            : formatRupiah(addon.price_value)}
                                    </td>
                                    <td className="px-4 py-3 font-mono text-ea-muted">
                                        +{addon.extra_days} hari
                                    </td>
                                    <td className="space-x-2 px-4 py-3 text-right whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleEditAddon(addon)
                                            }
                                            className="min-h-[44px] px-2 font-mono text-xs font-medium text-ea-ink uppercase hover:text-ea-accent"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                void handleDeleteAddon(addon.id)
                                            }
                                            className="min-h-[44px] px-2 font-mono text-xs font-medium text-ea-accent uppercase hover:text-ea-ink"
                                        >
                                            Hapus
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}
