import { Link, router } from '@inertiajs/react';
import { ArrowRightIcon } from 'lucide-react';
import { useState } from 'react';
import AdminQuotationController from '@/actions/App/Http/Controllers/Api/V1/Admin/QuotationController';
import ChatWebController from '@/actions/App/Http/Controllers/Web/ChatController';
import { formatDateId, formatRupiah } from '@/lib/format';
import { apiRequest } from '@/lib/http';
import type { SelectOption, ServiceQuotationItem } from '@/types';

type QuotationsTabProps = {
    quotations: ServiceQuotationItem[];
    statuses: SelectOption[];
};

export default function QuotationsTab({
    quotations,
    statuses,
}: QuotationsTabProps) {
    const [errMsg, setErrMsg] = useState<string | null>(null);

    const handleStatusChange = async (
        id: number,
        status: string,
    ): Promise<void> => {
        setErrMsg(null);
        try {
            await apiRequest(AdminQuotationController.updateStatus.url(id), {
                method: 'PATCH',
                body: { status },
            });
            router.reload({ only: ['quotations'] });
        } catch (err: unknown) {
            setErrMsg(
                err instanceof Error
                    ? err.message
                    : 'Gagal memperbarui status penawaran.',
            );
        }
    };

    return (
        <div className="space-y-4">
            {errMsg && (
                <div
                    role="alert"
                    className="border border-ea-accent bg-ea-paper px-4 py-2.5 text-sm text-ea-ink"
                >
                    {errMsg}
                </div>
            )}

            <div className="overflow-x-auto border border-[rgb(23_20_18/0.2)] bg-ea-sheet">
                {quotations.length === 0 ? (
                    <div className="p-10 text-center text-sm text-ea-muted">
                        Belum ada estimasi penawaran masuk dari calon klien.
                    </div>
                ) : (
                    <table className="w-full border-collapse text-left text-xs">
                        <thead className="border-b border-[rgb(23_20_18/0.18)] bg-ea-paper font-mono tracking-[0.08em] text-ea-muted uppercase">
                            <tr>
                                <th className="px-4 py-3">Kode</th>
                                <th className="px-4 py-3">Klien</th>
                                <th className="px-4 py-3">Paket</th>
                                <th className="px-4 py-3">Total Estimasi</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">
                                    Chat Room
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgb(23_20_18/0.12)]">
                            {quotations.map((q) => (
                                <tr key={q.id} className="hover:bg-ea-page/60">
                                    <td className="px-4 py-3 font-mono font-medium text-ea-ink">
                                        {q.code}
                                        <div className="text-[11px] font-normal text-ea-muted">
                                            {formatDateId(q.created_at)}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <p className="text-sm font-medium text-ea-ink">
                                            {q.client_name || '-'}
                                        </p>
                                        <p className="font-mono text-[11px] text-ea-muted">
                                            {q.client_email || '-'}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3 text-ea-ink">
                                        {typeof q.package_snapshot.name ===
                                        'string'
                                            ? q.package_snapshot.name
                                            : '-'}
                                    </td>
                                    <td className="px-4 py-3 font-mono font-medium text-ea-ink">
                                        {formatRupiah(q.total_price)}
                                    </td>
                                    <td className="px-4 py-3">
                                        <select
                                            aria-label={`Status untuk ${q.code}`}
                                            value={q.status}
                                            onChange={(e) =>
                                                void handleStatusChange(
                                                    q.id,
                                                    e.target.value,
                                                )
                                            }
                                            className="min-h-[44px] border border-[rgb(23_20_18/0.28)] bg-ea-page px-2.5 py-1 font-mono text-xs text-ea-ink"
                                        >
                                            {statuses.map((st) => (
                                                <option
                                                    key={st.value}
                                                    value={st.value}
                                                >
                                                    {st.label}
                                                </option>
                                            ))}
                                        </select>
                                    </td>
                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                        {q.chat_room_uuid ? (
                                            <Link
                                                href={ChatWebController.index.url(
                                                    {
                                                        query: {
                                                            room: q.chat_room_uuid,
                                                        },
                                                    },
                                                )}
                                                prefetch
                                                className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-medium text-ea-accent uppercase hover:text-ea-ink"
                                            >
                                                <span>Buka Chat</span>
                                                <ArrowRightIcon
                                                    className="h-3.5 w-3.5"
                                                    strokeWidth={2}
                                                />
                                            </Link>
                                        ) : (
                                            <span className="font-mono text-ea-muted">
                                                —
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
