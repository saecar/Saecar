import { router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AdminAchievementController from '@/actions/App/Http/Controllers/Api/V1/Admin/AchievementController';
import { formatDateId } from '@/lib/format';
import { apiRequest } from '@/lib/http';
import type { AchievementItem, SelectOption } from '@/types';

type AchievementsTabProps = {
    achievements: AchievementItem[];
    categories: SelectOption[];
    types: SelectOption[];
};

const INPUT_CLASS =
    'min-h-[44px] w-full border border-[rgb(23_20_18/0.28)] bg-ea-page px-3 py-2 text-sm text-ea-ink placeholder:text-ea-muted focus:border-ea-ink focus:outline-none';

export default function AchievementsTab({
    achievements,
    categories,
    types,
}: AchievementsTabProps) {
    const [editingId, setEditingId] = useState<number | null>(null);
    const [title, setTitle] = useState('');
    const [issuer, setIssuer] = useState('');
    const [category, setCategory] = useState(categories[0]?.value ?? 'Tech');
    const [type, setType] = useState(types[0]?.value ?? 'Certificate');
    const [credentialId, setCredentialId] = useState('');
    const [credentialUrl, setCredentialUrl] = useState('');
    const [issuedAt, setIssuedAt] = useState('');
    const [skillsText, setSkillsText] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [pdfFile, setPdfFile] = useState<File | null>(null);
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState<{
        type: 'ok' | 'err';
        text: string;
    } | null>(null);

    const resetForm = (): void => {
        setEditingId(null);
        setTitle('');
        setIssuer('');
        setCategory(categories[0]?.value ?? 'Tech');
        setType(types[0]?.value ?? 'Certificate');
        setCredentialId('');
        setCredentialUrl('');
        setIssuedAt('');
        setSkillsText('');
        setImageFile(null);
        setPdfFile(null);
    };

    const startEdit = (item: AchievementItem): void => {
        setEditingId(item.id);
        setTitle(item.title);
        setIssuer(item.issuer);
        setCategory(item.category);
        setType(item.type);
        setCredentialId(item.credential_id ?? '');
        setCredentialUrl(item.credential_url ?? '');
        setIssuedAt(item.issued_at ?? '');
        setSkillsText(item.skills.join(', '));
    };

    const handleSubmit = async (event: FormEvent): Promise<void> => {
        event.preventDefault();
        setBusy(true);
        setMsg(null);

        try {
            const form = new FormData();
            form.append('title', title);
            form.append('issuer', issuer);
            form.append('category', category);
            form.append('type', type);
            if (credentialId) form.append('credential_id', credentialId);
            if (credentialUrl) form.append('credential_url', credentialUrl);
            if (issuedAt) form.append('issued_at', issuedAt);
            form.append('is_published', '1');

            skillsText
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
                .forEach((s, i) => form.append(`skills[${i}]`, s));

            if (imageFile) form.append('image', imageFile);
            if (pdfFile) form.append('file', pdfFile);

            if (editingId !== null) {
                form.append('_method', 'PATCH');
                await apiRequest(
                    AdminAchievementController.update.url(editingId),
                    {
                        method: 'POST',
                        body: form,
                        isFormData: true,
                    },
                );
                setMsg({
                    type: 'ok',
                    text: 'Achievement berhasil diperbarui.',
                });
            } else {
                await apiRequest(AdminAchievementController.store.url(), {
                    method: 'POST',
                    body: form,
                    isFormData: true,
                });
                setMsg({
                    type: 'ok',
                    text: 'Achievement baru berhasil ditambahkan.',
                });
            }

            resetForm();
            router.reload({ only: ['achievements'] });
        } catch (err: unknown) {
            setMsg({
                type: 'err',
                text:
                    err instanceof Error
                        ? err.message
                        : 'Gagal menyimpan achievement.',
            });
        } finally {
            setBusy(false);
        }
    };

    const handleDelete = async (id: number): Promise<void> => {
        setBusy(true);
        setMsg(null);
        try {
            await apiRequest(AdminAchievementController.destroy.url(id), {
                method: 'DELETE',
            });
            setMsg({ type: 'ok', text: 'Achievement dihapus.' });
            router.reload({ only: ['achievements'] });
        } catch (err: unknown) {
            setMsg({
                type: 'err',
                text:
                    err instanceof Error
                        ? err.message
                        : 'Gagal menghapus achievement.',
            });
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="space-y-6">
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

            <form
                onSubmit={(e) => void handleSubmit(e)}
                className="space-y-4 border border-[rgb(23_20_18/0.2)] bg-ea-sheet p-5"
            >
                <div className="flex items-center justify-between border-b border-[rgb(23_20_18/0.12)] pb-3">
                    <h2 className="font-mono text-xs font-medium tracking-[0.12em] text-ea-ink uppercase">
                        {editingId !== null
                            ? 'Edit Sertifikat / Achievement'
                            : 'Tambah Sertifikat / Achievement'}
                    </h2>
                    {editingId !== null && (
                        <button
                            type="button"
                            onClick={resetForm}
                            className="min-h-[44px] px-2 font-mono text-xs text-ea-accent uppercase hover:text-ea-ink"
                        >
                            Batal Edit
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                    <input
                        type="text"
                        required
                        aria-label="Judul Sertifikat"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Judul Sertifikat / Penghargaan"
                        className={INPUT_CLASS}
                    />
                    <input
                        type="text"
                        required
                        aria-label="Penerbit"
                        value={issuer}
                        onChange={(e) => setIssuer(e.target.value)}
                        placeholder="Penerbit (Dicoding, AWS, BNSP)"
                        className={INPUT_CLASS}
                    />
                    <select
                        aria-label="Kategori"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className={INPUT_CLASS}
                    >
                        {categories.map((c) => (
                            <option key={c.value} value={c.value}>
                                {c.label}
                            </option>
                        ))}
                    </select>
                    <select
                        aria-label="Tipe"
                        value={type}
                        onChange={(e) => setType(e.target.value)}
                        className={INPUT_CLASS}
                    >
                        {types.map((t) => (
                            <option key={t.value} value={t.value}>
                                {t.label}
                            </option>
                        ))}
                    </select>
                    <input
                        type="text"
                        aria-label="ID Kredensial"
                        value={credentialId}
                        onChange={(e) => setCredentialId(e.target.value)}
                        placeholder="ID Kredensial (opsional)"
                        className={INPUT_CLASS}
                    />
                    <input
                        type="url"
                        aria-label="URL Verifikasi Kredensial"
                        value={credentialUrl}
                        onChange={(e) => setCredentialUrl(e.target.value)}
                        placeholder="URL Verifikasi Kredensial"
                        className={INPUT_CLASS}
                    />
                    <input
                        type="date"
                        aria-label="Tanggal Terbit"
                        value={issuedAt}
                        onChange={(e) => setIssuedAt(e.target.value)}
                        className={INPUT_CLASS}
                    />
                    <input
                        type="text"
                        aria-label="Skills Terkait"
                        value={skillsText}
                        onChange={(e) => setSkillsText(e.target.value)}
                        placeholder="Skills (pisah koma)"
                        className={INPUT_CLASS}
                    />
                    <div>
                        <label className="mb-1 block font-mono text-[11px] text-ea-muted uppercase">
                            Gambar Sertifikat
                        </label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                                setImageFile(e.target.files?.[0] ?? null)
                            }
                            className="min-h-[44px] w-full border border-[rgb(23_20_18/0.28)] bg-ea-page px-3 py-1.5 font-mono text-xs text-ea-ink"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block font-mono text-[11px] text-ea-muted uppercase">
                            File PDF (opsional)
                        </label>
                        <input
                            type="file"
                            accept=".pdf,image/*"
                            onChange={(e) =>
                                setPdfFile(e.target.files?.[0] ?? null)
                            }
                            className="min-h-[44px] w-full border border-[rgb(23_20_18/0.28)] bg-ea-page px-3 py-1.5 font-mono text-xs text-ea-ink"
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex min-h-[44px] items-center bg-ea-ink px-5 py-2 font-mono text-xs font-medium tracking-[0.1em] text-ea-page uppercase transition-colors hover:bg-ea-accent disabled:opacity-50"
                >
                    {editingId !== null
                        ? 'Simpan Perubahan'
                        : 'Simpan Achievement'}
                </button>
            </form>

            <div className="overflow-x-auto border border-[rgb(23_20_18/0.2)] bg-ea-sheet">
                <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-[rgb(23_20_18/0.18)] bg-ea-paper font-mono tracking-[0.08em] text-ea-muted uppercase">
                        <tr>
                            <th className="px-4 py-3">Judul</th>
                            <th className="px-4 py-3">Penerbit</th>
                            <th className="px-4 py-3">Terbit</th>
                            <th className="px-4 py-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[rgb(23_20_18/0.12)]">
                        {achievements.map((item) => (
                            <tr key={item.id} className="hover:bg-ea-page/60">
                                <td className="px-4 py-3 text-sm font-medium text-ea-ink">
                                    {item.title}
                                </td>
                                <td className="px-4 py-3 text-ea-muted">
                                    {item.issuer}
                                </td>
                                <td className="px-4 py-3 font-mono text-ea-muted">
                                    {formatDateId(item.issued_at)}
                                </td>
                                <td className="space-x-2 px-4 py-3 text-right whitespace-nowrap">
                                    <button
                                        type="button"
                                        onClick={() => startEdit(item)}
                                        className="min-h-[44px] px-2 font-mono text-xs font-medium text-ea-ink uppercase hover:text-ea-accent"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            void handleDelete(item.id)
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
        </div>
    );
}
