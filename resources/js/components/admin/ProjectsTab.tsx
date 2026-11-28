import { router } from '@inertiajs/react';
import { RefreshCwIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AdminProjectController from '@/actions/App/Http/Controllers/Api/V1/Admin/ProjectController';
import { formatDateId } from '@/lib/format';
import { apiRequest } from '@/lib/http';
import type { GithubSyncLogItem, ProjectItem, SelectOption } from '@/types';

type ProjectsTabProps = {
    projects: ProjectItem[];
    syncLogs: GithubSyncLogItem[];
    categories: SelectOption[];
};

const INPUT_CLASS =
    'min-h-[44px] w-full border border-[rgb(23_20_18/0.28)] bg-ea-page px-3 py-2 text-sm text-ea-ink placeholder:text-ea-muted focus:border-ea-ink focus:outline-none';

export default function ProjectsTab({
    projects,
    syncLogs,
    categories,
}: ProjectsTabProps) {
    const [editingId, setEditingId] = useState<number | null>(null);
    const [title, setTitle] = useState('');
    const [category, setCategory] = useState(
        categories[0]?.value ?? 'web-fullstack',
    );
    const [description, setDescription] = useState('');
    const [stacksText, setStacksText] = useState('');
    const [linkDemo, setLinkDemo] = useState('');
    const [linkGithub, setLinkGithub] = useState('');
    const [isShow, setIsShow] = useState(true);
    const [isFeatured, setIsFeatured] = useState(false);
    const [isCustomLocked, setIsCustomLocked] = useState(true);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [syncRepoInput, setSyncRepoInput] = useState('');
    const [busy, setBusy] = useState(false);
    const [statusMsg, setStatusMsg] = useState<{
        type: 'ok' | 'err';
        text: string;
    } | null>(null);

    const resetForm = (): void => {
        setEditingId(null);
        setTitle('');
        setCategory(categories[0]?.value ?? 'web-fullstack');
        setDescription('');
        setStacksText('');
        setLinkDemo('');
        setLinkGithub('');
        setIsShow(true);
        setIsFeatured(false);
        setIsCustomLocked(true);
        setImageFile(null);
    };

    const startEdit = (item: ProjectItem): void => {
        setEditingId(item.id);
        setTitle(item.title);
        setCategory(item.category);
        setDescription(item.description ?? '');
        setStacksText(item.stacks.join(', '));
        setLinkDemo(item.link_demo ?? '');
        setLinkGithub(item.link_github ?? '');
        setIsShow(item.is_show);
        setIsFeatured(item.is_featured);
        setIsCustomLocked(item.is_custom_locked);
        setImageFile(null);
    };

    const handleSubmit = async (event: FormEvent): Promise<void> => {
        event.preventDefault();
        setBusy(true);
        setStatusMsg(null);

        try {
            const form = new FormData();
            form.append('title', title);
            form.append('category', category);
            if (description) form.append('description', description);
            if (linkDemo) form.append('link_demo', linkDemo);
            if (linkGithub) form.append('link_github', linkGithub);
            form.append('is_show', isShow ? '1' : '0');
            form.append('is_featured', isFeatured ? '1' : '0');
            form.append('is_custom_locked', isCustomLocked ? '1' : '0');

            const stacks = stacksText
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
            stacks.forEach((s, idx) => form.append(`stacks[${idx}]`, s));

            if (imageFile) {
                form.append('image', imageFile);
            }

            if (editingId !== null) {
                form.append('_method', 'PATCH');
                await apiRequest(AdminProjectController.update.url(editingId), {
                    method: 'POST',
                    body: form,
                    isFormData: true,
                });
                setStatusMsg({
                    type: 'ok',
                    text: 'Proyek berhasil diperbarui.',
                });
            } else {
                await apiRequest(AdminProjectController.store.url(), {
                    method: 'POST',
                    body: form,
                    isFormData: true,
                });
                setStatusMsg({
                    type: 'ok',
                    text: 'Proyek baru berhasil ditambahkan.',
                });
            }

            resetForm();
            router.reload({ only: ['projects'] });
        } catch (err: unknown) {
            setStatusMsg({
                type: 'err',
                text:
                    err instanceof Error
                        ? err.message
                        : 'Gagal menyimpan proyek.',
            });
        } finally {
            setBusy(false);
        }
    };

    const handleDelete = async (id: number): Promise<void> => {
        setBusy(true);
        setStatusMsg(null);
        try {
            await apiRequest(AdminProjectController.destroy.url(id), {
                method: 'DELETE',
            });
            setStatusMsg({ type: 'ok', text: 'Proyek dihapus.' });
            router.reload({ only: ['projects'] });
        } catch (err: unknown) {
            setStatusMsg({
                type: 'err',
                text:
                    err instanceof Error
                        ? err.message
                        : 'Gagal menghapus proyek.',
            });
        } finally {
            setBusy(false);
        }
    };

    const handleSyncNow = async (): Promise<void> => {
        setBusy(true);
        setStatusMsg(null);
        try {
            const res = await apiRequest<{ message: string }>(
                AdminProjectController.syncNow.url(),
                {
                    method: 'POST',
                    body: syncRepoInput.trim()
                        ? { repo: syncRepoInput.trim() }
                        : {},
                },
            );
            setStatusMsg({ type: 'ok', text: res.message });
            setSyncRepoInput('');
            router.reload({ only: ['projects', 'syncLogs'] });
        } catch (err: unknown) {
            setStatusMsg({
                type: 'err',
                text:
                    err instanceof Error
                        ? err.message
                        : 'Gagal memulai sinkronisasi GitHub.',
            });
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border border-[rgb(23_20_18/0.2)] bg-ea-paper p-4">
                <div>
                    <h2 className="font-mono text-xs font-medium tracking-[0.1em] text-ea-ink uppercase">
                        Sinkronisasi GitHub Cepat
                    </h2>
                    <p className="mt-0.5 text-xs text-ea-muted">
                        Kosongkan input untuk sync semua repo ber-topic{' '}
                        <code className="font-mono">portfolio</code>, atau isi{' '}
                        <code className="font-mono">owner/repo</code>.
                    </p>
                </div>
                <div className="flex flex-wrap items-stretch gap-2">
                    <label htmlFor="sync-repo-input" className="sr-only">
                        Repositori opsional
                    </label>
                    <input
                        id="sync-repo-input"
                        type="text"
                        value={syncRepoInput}
                        onChange={(e) => setSyncRepoInput(e.target.value)}
                        placeholder="saecar/nama-repo"
                        className="min-h-[44px] w-56 border border-[rgb(23_20_18/0.28)] bg-ea-sheet px-3 py-2 font-mono text-xs text-ea-ink"
                    />
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSyncNow()}
                        className="inline-flex min-h-[44px] items-center gap-2 bg-ea-ink px-4 py-2 font-mono text-xs font-medium tracking-[0.08em] text-ea-page uppercase transition-colors hover:bg-ea-accent disabled:opacity-50"
                    >
                        <RefreshCwIcon
                            className="h-3.5 w-3.5"
                            strokeWidth={2}
                        />
                        <span>Sync GitHub</span>
                    </button>
                </div>
            </div>

            {statusMsg && (
                <div
                    role="status"
                    className={`border px-4 py-2.5 text-sm ${
                        statusMsg.type === 'err'
                            ? 'border-ea-accent bg-ea-paper text-ea-ink'
                            : 'border-ea-ink bg-ea-sheet text-ea-ink'
                    }`}
                >
                    {statusMsg.text}
                </div>
            )}

            <form
                onSubmit={(e) => void handleSubmit(e)}
                className="space-y-4 border border-[rgb(23_20_18/0.2)] bg-ea-sheet p-5"
            >
                <div className="flex items-center justify-between border-b border-[rgb(23_20_18/0.12)] pb-3">
                    <h2 className="font-mono text-xs font-medium tracking-[0.12em] text-ea-ink uppercase">
                        {editingId !== null
                            ? 'Edit Proyek'
                            : 'Tambah Proyek Manual'}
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
                        aria-label="Judul Proyek"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Judul Proyek"
                        className={INPUT_CLASS}
                    />
                    <select
                        aria-label="Kategori Proyek"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className={INPUT_CLASS}
                    >
                        {categories.map((cat) => (
                            <option key={cat.value} value={cat.value}>
                                {cat.label}
                            </option>
                        ))}
                    </select>
                    <input
                        type="text"
                        aria-label="Tech Stack"
                        value={stacksText}
                        onChange={(e) => setStacksText(e.target.value)}
                        placeholder="Tech Stack (Laravel, React, PostgreSQL)"
                        className={INPUT_CLASS}
                    />
                    <input
                        type="url"
                        aria-label="URL Live Demo"
                        value={linkDemo}
                        onChange={(e) => setLinkDemo(e.target.value)}
                        placeholder="URL Live Demo (opsional)"
                        className={INPUT_CLASS}
                    />
                    <input
                        type="url"
                        aria-label="URL Repo GitHub"
                        value={linkGithub}
                        onChange={(e) => setLinkGithub(e.target.value)}
                        placeholder="URL Repo GitHub (opsional)"
                        className={INPUT_CLASS}
                    />
                    <input
                        type="file"
                        accept="image/*"
                        aria-label="Thumbnail Proyek"
                        onChange={(e) =>
                            setImageFile(e.target.files?.[0] ?? null)
                        }
                        className="min-h-[44px] w-full border border-[rgb(23_20_18/0.28)] bg-ea-page px-3 py-2 font-mono text-xs text-ea-ink"
                    />
                </div>

                <textarea
                    rows={2}
                    aria-label="Deskripsi singkat proyek"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Deskripsi singkat proyek"
                    className="w-full border border-[rgb(23_20_18/0.28)] bg-ea-page px-3 py-2 text-sm text-ea-ink placeholder:text-ea-muted focus:border-ea-ink focus:outline-none"
                />

                <div className="flex flex-wrap items-center gap-6 text-xs text-ea-ink">
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2">
                        <input
                            type="checkbox"
                            checked={isShow}
                            onChange={(e) => setIsShow(e.target.checked)}
                            className="h-4 w-4 accent-ea-accent"
                        />
                        <span>Tampilkan ke publik</span>
                    </label>
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2">
                        <input
                            type="checkbox"
                            checked={isFeatured}
                            onChange={(e) => setIsFeatured(e.target.checked)}
                            className="h-4 w-4 accent-ea-accent"
                        />
                        <span>Proyek Unggulan</span>
                    </label>
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2">
                        <input
                            type="checkbox"
                            checked={isCustomLocked}
                            onChange={(e) =>
                                setIsCustomLocked(e.target.checked)
                            }
                            className="h-4 w-4 accent-ea-accent"
                        />
                        <span>Kunci editan manual (anti timpa sync)</span>
                    </label>
                </div>

                <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex min-h-[44px] items-center bg-ea-ink px-5 py-2 font-mono text-xs font-medium tracking-[0.1em] text-ea-page uppercase transition-colors hover:bg-ea-accent disabled:opacity-50"
                >
                    {editingId !== null ? 'Simpan Perubahan' : 'Simpan Proyek'}
                </button>
            </form>

            <div className="overflow-x-auto border border-[rgb(23_20_18/0.2)] bg-ea-sheet">
                <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-[rgb(23_20_18/0.18)] bg-ea-paper font-mono tracking-[0.08em] text-ea-muted uppercase">
                        <tr>
                            <th className="px-4 py-3">Proyek</th>
                            <th className="px-4 py-3">Kategori</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[rgb(23_20_18/0.12)]">
                        {projects.map((item) => (
                            <tr key={item.id} className="hover:bg-ea-page/60">
                                <td className="px-4 py-3">
                                    <p className="text-sm font-medium text-ea-ink">
                                        {item.title}
                                    </p>
                                    <p className="font-mono text-[11px] text-ea-muted">
                                        /{item.slug}
                                    </p>
                                </td>
                                <td className="px-4 py-3 font-mono text-ea-ink">
                                    {item.category_label}
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex flex-wrap gap-1.5 font-mono text-[10px] uppercase">
                                        <span className="border border-[rgb(23_20_18/0.2)] px-2 py-0.5 text-ea-ink">
                                            {item.is_show
                                                ? 'Publik'
                                                : 'Tersembunyi'}
                                        </span>
                                        {item.is_featured && (
                                            <span className="bg-ea-accent px-2 py-0.5 text-ea-page">
                                                Unggulan
                                            </span>
                                        )}
                                        {item.is_custom_locked && (
                                            <span className="bg-ea-ink px-2 py-0.5 text-ea-page">
                                                Locked
                                            </span>
                                        )}
                                    </div>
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

            {syncLogs.length > 0 && (
                <div className="border border-[rgb(23_20_18/0.2)] bg-ea-sheet p-5">
                    <h3 className="mb-3 font-mono text-xs font-medium tracking-[0.12em] text-ea-ink uppercase">
                        Riwayat Sinkronisasi GitHub &amp; Studio
                    </h3>
                    <div className="divide-y divide-[rgb(23_20_18/0.12)] border-t border-[rgb(23_20_18/0.14)] text-xs">
                        {syncLogs.slice(0, 8).map((log) => (
                            <div
                                key={log.id}
                                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                            >
                                <div>
                                    <span className="font-mono text-ea-ink">
                                        {log.repo_full_name || '-'}
                                    </span>{' '}
                                    <span className="font-mono text-ea-muted">
                                        ({log.trigger_source})
                                    </span>
                                    {log.error_message && (
                                        <p className="mt-0.5 text-[11px] text-ea-accent">
                                            {log.error_message}
                                        </p>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 font-mono text-[11px]">
                                    <span
                                        className={`px-2 py-0.5 uppercase ${
                                            log.status === 'success'
                                                ? 'bg-ea-ink text-ea-page'
                                                : log.status === 'failed'
                                                  ? 'bg-ea-accent text-ea-page'
                                                  : 'bg-ea-paper text-ea-muted'
                                        }`}
                                    >
                                        {log.status}
                                    </span>
                                    <span className="text-ea-muted">
                                        {formatDateId(log.processed_at)}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
