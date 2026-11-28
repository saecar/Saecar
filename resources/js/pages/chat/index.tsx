import { Head, usePage } from '@inertiajs/react';
import {
    AlertCircleIcon,
    ArrowRightIcon,
    LockIcon,
    MessageSquarePlusIcon,
    SendIcon,
    Trash2Icon,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type FormEvent,
} from 'react';
import ApiChatController from '@/actions/App/Http/Controllers/Api/V1/ChatController';
import { redirect as oauthRedirect } from '@/actions/App/Http/Controllers/Auth/SocialiteController';
import AppLayout from '@/layouts/AppLayout';
import { formatRupiah, formatTimeId } from '@/lib/format';
import { apiRequest } from '@/lib/http';
import {
    subscribePrivateChannel,
    type ReverbConnectionStatus,
} from '@/lib/reverb';
import type { ChatMessageItem, ChatRoomItem } from '@/types';

type ChatPageProps = {
    rooms: ChatRoomItem[];
    activeRoomUuid: string | null;
    initialMessages: ChatMessageItem[];
};

type QuotationAddonPayload = {
    id?: number;
    name?: string;
    computed_amount?: number;
};

type QuotationPayload = {
    code?: string;
    package?: {
        name?: string;
        base_price?: number;
    };
    addons?: QuotationAddonPayload[];
    total_price?: number;
    estimated_days_min?: number;
    estimated_days_max?: number;
};

function QuotationReceiptCard({
    body,
    payload,
}: {
    body: string;
    payload: Record<string, unknown> | null;
}) {
    const data = (payload ?? {}) as QuotationPayload;
    const code = typeof data.code === 'string' ? data.code : 'QT-DRAFT';
    const pkgName =
        data.package && typeof data.package.name === 'string'
            ? data.package.name
            : null;
    const pkgPrice =
        data.package && typeof data.package.base_price === 'number'
            ? data.package.base_price
            : null;
    const addons = Array.isArray(data.addons) ? data.addons : [];
    const totalPrice =
        typeof data.total_price === 'number' ? data.total_price : null;

    return (
        <div className="border-2 border-ea-ink bg-ea-paper p-4 text-ea-ink sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-[rgb(23_20_18/0.35)] pb-3">
                <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-ea-accent uppercase">
                    Struk Estimasi Penawaran
                </span>
                <span className="bg-ea-ink px-2 py-0.5 font-mono text-xs text-ea-page">
                    {code}
                </span>
            </div>

            {pkgName && pkgPrice !== null ? (
                <div className="mt-3 space-y-2 text-sm">
                    <div className="flex items-baseline justify-between gap-4">
                        <span className="font-medium">{pkgName}</span>
                        <span className="font-mono text-xs">
                            {formatRupiah(pkgPrice)}
                        </span>
                    </div>

                    {addons.length > 0 && (
                        <div className="space-y-1.5 border-t border-dashed border-[rgb(23_20_18/0.2)] pt-2">
                            {addons.map((addon, idx) => (
                                <div
                                    key={addon.id ?? idx}
                                    className="flex items-baseline justify-between gap-4 text-xs text-ea-muted"
                                >
                                    <span>+ {addon.name || 'Add-on'}</span>
                                    <span className="font-mono text-ea-ink">
                                        {typeof addon.computed_amount ===
                                        'number'
                                            ? formatRupiah(
                                                  addon.computed_amount,
                                              )
                                            : '-'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            ) : (
                <p className="mt-3 font-mono text-xs leading-relaxed whitespace-pre-line text-ea-ink">
                    {body}
                </p>
            )}

            <div className="mt-4 border-t border-dashed border-[rgb(23_20_18/0.35)] pt-3">
                {totalPrice !== null && (
                    <div className="flex items-baseline justify-between gap-4">
                        <span className="font-mono text-xs tracking-[0.1em] text-ea-muted uppercase">
                            Total Estimasi
                        </span>
                        <span className="font-mono text-lg font-medium text-ea-ink">
                            {formatRupiah(totalPrice)}
                        </span>
                    </div>
                )}
                {typeof data.estimated_days_min === 'number' &&
                    typeof data.estimated_days_max === 'number' && (
                        <p className="mt-1 font-mono text-xs text-ea-muted">
                            Estimasi waktu: {data.estimated_days_min}–
                            {data.estimated_days_max} hari kerja
                        </p>
                    )}
            </div>
        </div>
    );
}

export default function ChatIndex({
    rooms: initialRooms,
    activeRoomUuid: initialRoomUuid,
    initialMessages,
}: ChatPageProps) {
    const { auth, reverb } = usePage().props;
    const user = auth?.user ?? null;
    const reducedMotion = useReducedMotion();

    const [rooms, setRooms] = useState<ChatRoomItem[]>(initialRooms);
    const [activeUuid, setActiveUuid] = useState<string | null>(
        initialRoomUuid,
    );
    const [messages, setMessages] =
        useState<ChatMessageItem[]>(initialMessages);
    const [draft, setDraft] = useState('');
    const [sending, setSending] = useState(false);
    const [creatingRoom, setCreatingRoom] = useState(false);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [connectionStatus, setConnectionStatus] =
        useState<ReverbConnectionStatus>('offline');
    const [errorText, setErrorText] = useState<string | null>(null);
    const bottomRef = useRef<HTMLDivElement | null>(null);

    const activeRoom = rooms.find((r) => r.uuid === activeUuid) ?? null;

    const loadRoomMessages = useCallback(
        async (roomUuid: string): Promise<void> => {
            setLoadingMessages(true);
            setErrorText(null);
            try {
                const res = await apiRequest<{ data: ChatMessageItem[] }>(
                    ApiChatController.messages.url(roomUuid, {
                        query: { per_page: 50 },
                    }),
                );
                setMessages([...res.data].reverse());
                await apiRequest(ApiChatController.markAsRead.url(roomUuid), {
                    method: 'POST',
                });
            } catch (err: unknown) {
                setErrorText(
                    err instanceof Error
                        ? err.message
                        : 'Gagal memuat riwayat pesan.',
                );
            } finally {
                setLoadingMessages(false);
            }
        },
        [],
    );

    useEffect(() => {
        bottomRef.current?.scrollIntoView({
            behavior: reducedMotion ? 'auto' : 'smooth',
        });
    }, [messages.length, activeUuid, reducedMotion]);

    useEffect(() => {
        if (!user || !activeUuid) return;

        const unsubscribe = subscribePrivateChannel<ChatMessageItem>(
            reverb,
            `private-chat.room.${activeUuid}`,
            'message.sent',
            (incoming) => {
                setMessages((prev) =>
                    prev.some((m) => m.id === incoming.id)
                        ? prev
                        : [...prev, incoming],
                );
            },
            setConnectionStatus,
        );

        return () => {
            unsubscribe();
        };
    }, [user, activeUuid, reverb]);

    // Fallback polling otomatis ketika WebSocket Reverb sedang offline
    useEffect(() => {
        if (!user || !activeUuid || connectionStatus === 'connected') return;

        const timer = window.setInterval(() => {
            void apiRequest<{ data: ChatMessageItem[] }>(
                ApiChatController.messages.url(activeUuid, {
                    query: { per_page: 50 },
                }),
            )
                .then((res) => {
                    setMessages([...res.data].reverse());
                })
                .catch(() => undefined);
        }, 4500);

        return () => window.clearInterval(timer);
    }, [user, activeUuid, connectionStatus]);

    const handleSelectRoom = (uuid: string): void => {
        setActiveUuid(uuid);
        setErrorText(null);
        void loadRoomMessages(uuid);
    };

    const handleCreateRoom = async (): Promise<void> => {
        setErrorText(null);
        setCreatingRoom(true);
        try {
            const res = await apiRequest<{ data: ChatRoomItem }>(
                ApiChatController.storeRoom.url(),
                {
                    method: 'POST',
                    body: { subject: 'Konsultasi Proyek Web' },
                },
            );
            const created = res.data;
            setRooms((prev) =>
                prev.some((r) => r.uuid === created.uuid)
                    ? prev
                    : [created, ...prev],
            );
            setActiveUuid(created.uuid);
            await loadRoomMessages(created.uuid);
        } catch (err: unknown) {
            setErrorText(
                err instanceof Error
                    ? err.message
                    : 'Gagal membuka ruang chat baru.',
            );
        } finally {
            setCreatingRoom(false);
        }
    };

    const handleSendMessage = async (event: FormEvent): Promise<void> => {
        event.preventDefault();
        if (!activeUuid || !draft.trim() || sending) return;

        setSending(true);
        setErrorText(null);
        try {
            const res = await apiRequest<{ data: ChatMessageItem }>(
                ApiChatController.sendMessage.url(activeUuid),
                {
                    method: 'POST',
                    body: { body: draft.trim() },
                },
            );
            setMessages((prev) =>
                prev.some((m) => m.id === res.data.id)
                    ? prev
                    : [...prev, res.data],
            );
            setDraft('');
        } catch (err: unknown) {
            setErrorText(
                err instanceof Error ? err.message : 'Gagal mengirim pesan.',
            );
        } finally {
            setSending(false);
        }
    };

    const handleDeleteMessage = async (messageId: number): Promise<void> => {
        try {
            await apiRequest(ApiChatController.deleteMessage.url(messageId), {
                method: 'DELETE',
            });
            setMessages((prev) => prev.filter((m) => m.id !== messageId));
        } catch (err: unknown) {
            setErrorText(
                err instanceof Error ? err.message : 'Gagal menghapus pesan.',
            );
        }
    };

    const handleStatusChange = async (status: string): Promise<void> => {
        if (!activeUuid) return;
        try {
            const res = await apiRequest<{ data: ChatRoomItem }>(
                ApiChatController.updateStatus.url(activeUuid),
                {
                    method: 'PATCH',
                    body: { status },
                },
            );
            setRooms((prev) =>
                prev.map((r) => (r.uuid === activeUuid ? res.data : r)),
            );
        } catch (err: unknown) {
            setErrorText(
                err instanceof Error
                    ? err.message
                    : 'Gagal mengubah status room.',
            );
        }
    };

    if (!user) {
        return (
            <AppLayout activeNav="chat">
                <Head title="Private Chat Room" />

                <div className="ea-wrap py-12 sm:py-20">
                    <div className="mx-auto max-w-xl border-2 border-ea-ink bg-ea-sheet p-8 sm:p-12">
                        <div className="flex items-center gap-2 font-mono text-xs font-medium tracking-[0.16em] text-ea-accent uppercase">
                            <LockIcon className="h-4 w-4" strokeWidth={2} />
                            <span>Ruang Privat Terisolasi</span>
                        </div>

                        <h1 className="mt-4 font-ea-display text-3xl leading-none font-black tracking-tight uppercase sm:text-4xl">
                            Private Chat Room Konsultasi
                        </h1>

                        <p className="mt-4 text-base leading-relaxed text-ea-muted">
                            Setiap percakapan bersifat privat 1-on-1 antara Anda
                            dan Saecar Fadhillah untuk menjaga kerahasiaan ide
                            produk, rincian biaya, serta jadwal pengerjaan.
                            Masuk dulu via Google atau GitHub untuk memulai.
                        </p>

                        <div className="mt-8 space-y-3 border-t border-[rgb(23_20_18/0.16)] pt-6">
                            <a
                                href={oauthRedirect.url('google')}
                                className="flex min-h-[48px] w-full items-center justify-between border border-ea-ink bg-ea-page px-5 py-3 font-mono text-xs font-medium tracking-[0.1em] text-ea-ink uppercase hover:bg-ea-paper"
                            >
                                <span>Masuk dengan Google</span>
                                <ArrowRightIcon
                                    className="h-4 w-4"
                                    strokeWidth={2}
                                />
                            </a>
                            <a
                                href={oauthRedirect.url('github')}
                                className="flex min-h-[48px] w-full items-center justify-between bg-ea-ink px-5 py-3 font-mono text-xs font-medium tracking-[0.1em] text-ea-page uppercase transition-colors hover:bg-ea-accent"
                            >
                                <span>Masuk dengan GitHub</span>
                                <ArrowRightIcon
                                    className="h-4 w-4"
                                    strokeWidth={2}
                                />
                            </a>
                        </div>
                    </div>
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout activeNav="chat">
            <Head title="Private Chat Room" />

            <div className="ea-wrap py-8 sm:py-12">
                <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[rgb(23_20_18/0.16)] pb-5">
                    <div>
                        <p className="font-mono text-xs font-medium tracking-[0.16em] text-ea-accent uppercase">
                            {user.is_owner
                                ? 'Inbox Pemilik'
                                : 'Konsultasi 1-on-1'}
                        </p>
                        <h1 className="mt-1 font-ea-display text-3xl font-black tracking-tight uppercase sm:text-4xl">
                            {user.is_owner
                                ? 'Daftar Chat Klien'
                                : 'Private Chat Room'}
                        </h1>
                    </div>

                    {!user.is_owner && (
                        <button
                            type="button"
                            disabled={creatingRoom}
                            onClick={() => void handleCreateRoom()}
                            className="inline-flex min-h-[44px] items-center gap-2 bg-ea-ink px-4 py-2 font-mono text-xs font-medium tracking-[0.1em] text-ea-page uppercase transition-colors hover:bg-ea-accent disabled:opacity-50"
                        >
                            <MessageSquarePlusIcon
                                className="h-4 w-4"
                                strokeWidth={2}
                            />
                            <span>
                                {creatingRoom
                                    ? 'Membuka...'
                                    : 'Mulai Chat Baru'}
                            </span>
                        </button>
                    )}
                </div>

                <div className="grid min-h-[620px] grid-cols-1 border border-[rgb(23_20_18/0.25)] bg-ea-sheet lg:grid-cols-12">
                    <aside className="flex flex-col border-b border-[rgb(23_20_18/0.2)] bg-ea-paper lg:col-span-4 lg:border-r lg:border-b-0">
                        <div className="flex items-center justify-between border-b border-[rgb(23_20_18/0.16)] px-5 py-4">
                            <span className="font-mono text-xs font-medium tracking-[0.12em] text-ea-ink uppercase">
                                Ruang Percakapan ({rooms.length})
                            </span>
                            <span className="font-mono text-[11px] text-ea-muted uppercase">
                                {user.is_owner ? 'Owner' : 'Klien'}
                            </span>
                        </div>

                        <div className="flex-1 divide-y divide-[rgb(23_20_18/0.14)] overflow-y-auto">
                            {rooms.length === 0 ? (
                                <div className="p-6 text-sm text-ea-muted">
                                    Belum ada ruang chat. Klik tombol{' '}
                                    <strong className="text-ea-ink">
                                        Mulai Chat Baru
                                    </strong>{' '}
                                    atau hitung estimasi di halaman Harga Jasa.
                                </div>
                            ) : (
                                rooms.map((room) => {
                                    const isActive = room.uuid === activeUuid;
                                    return (
                                        <button
                                            key={room.uuid}
                                            type="button"
                                            onClick={() =>
                                                handleSelectRoom(room.uuid)
                                            }
                                            className={`min-h-[44px] w-full border-l-2 p-4 text-left transition-colors ${
                                                isActive
                                                    ? 'border-l-ea-accent bg-ea-sheet'
                                                    : 'border-l-transparent hover:bg-ea-page'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="truncate text-sm font-semibold text-ea-ink">
                                                    {user.is_owner
                                                        ? room.client?.name ||
                                                          'Klien'
                                                        : room.subject}
                                                </span>
                                                <span className="border border-[rgb(23_20_18/0.2)] px-2 py-0.5 font-mono text-[10px] text-ea-muted uppercase">
                                                    {room.status_label}
                                                </span>
                                            </div>
                                            {user.is_owner && (
                                                <p className="mt-0.5 truncate font-mono text-xs text-ea-accent">
                                                    {room.subject}
                                                </p>
                                            )}
                                            <p className="mt-1 truncate text-xs text-ea-muted">
                                                {room.latest_message?.body ||
                                                    'Belum ada pesan'}
                                            </p>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </aside>

                    <section
                        data-native-cursor="true"
                        className="flex flex-col lg:col-span-8"
                    >
                        {activeRoom ? (
                            <>
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgb(23_20_18/0.16)] bg-ea-sheet px-5 py-4">
                                    <div>
                                        <h2 className="font-ea-display text-lg font-black tracking-tight text-ea-ink uppercase">
                                            {activeRoom.subject}
                                        </h2>
                                        <p className="font-mono text-xs text-ea-muted">
                                            {user.is_owner && activeRoom.client
                                                ? `Klien: ${activeRoom.client.name}`
                                                : `Room ID: ${activeRoom.uuid.slice(0, 8)}`}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <span className="inline-flex items-center gap-2 border border-[rgb(23_20_18/0.2)] bg-ea-page px-2.5 py-1 font-mono text-[11px] text-ea-ink uppercase">
                                            <span
                                                className={`h-2 w-2 rounded-full ${
                                                    connectionStatus ===
                                                    'connected'
                                                        ? 'bg-ea-ink'
                                                        : 'bg-ea-accent'
                                                }`}
                                            />
                                            {connectionStatus === 'connected'
                                                ? 'Realtime'
                                                : 'Sync'}
                                        </span>

                                        {user.is_owner && (
                                            <select
                                                aria-label="Status ruang percakapan"
                                                value={activeRoom.status}
                                                onChange={(e) =>
                                                    void handleStatusChange(
                                                        e.target.value,
                                                    )
                                                }
                                                className="min-h-[44px] border border-[rgb(23_20_18/0.25)] bg-ea-page px-2.5 py-1 font-mono text-xs text-ea-ink"
                                            >
                                                <option value="open">
                                                    Aktif
                                                </option>
                                                <option value="resolved">
                                                    Selesai
                                                </option>
                                                <option value="archived">
                                                    Diarsipkan
                                                </option>
                                            </select>
                                        )}
                                    </div>
                                </div>

                                {errorText && (
                                    <div
                                        role="alert"
                                        className="mx-5 mt-4 flex items-center gap-2 border border-ea-accent bg-ea-paper px-4 py-2.5 text-xs text-ea-ink"
                                    >
                                        <AlertCircleIcon
                                            className="h-4 w-4 shrink-0 text-ea-accent"
                                            strokeWidth={2}
                                        />
                                        <span>{errorText}</span>
                                    </div>
                                )}

                                <div className="max-h-[480px] min-h-[340px] flex-1 space-y-5 overflow-y-auto p-5">
                                    {loadingMessages ? (
                                        <div className="flex h-full items-center justify-center py-12 font-mono text-xs text-ea-muted uppercase">
                                            Memuat riwayat pesan...
                                        </div>
                                    ) : messages.length === 0 ? (
                                        <div className="flex h-full items-center justify-center py-12 text-center text-sm text-ea-muted">
                                            Belum ada pesan di ruang ini. Mulai
                                            percakapan di bawah.
                                        </div>
                                    ) : (
                                        messages.map((msg) => {
                                            const isMine =
                                                msg.sender?.id === user.id;
                                            const isQuotation =
                                                msg.message_type ===
                                                'quotation_card';

                                            return (
                                                <div
                                                    key={msg.id}
                                                    className={`flex flex-col ${
                                                        isMine
                                                            ? 'items-end'
                                                            : 'items-start'
                                                    }`}
                                                >
                                                    <div className="mb-1.5 flex items-center gap-2 font-mono text-[11px] text-ea-muted">
                                                        <span className="font-medium text-ea-ink">
                                                            {msg.sender?.name ??
                                                                'Pengguna'}
                                                        </span>
                                                        {msg.sender?.role ===
                                                            'owner' && (
                                                            <span className="bg-ea-accent px-1.5 py-0.5 text-[10px] font-medium text-ea-page uppercase">
                                                                Owner
                                                            </span>
                                                        )}
                                                        <span>
                                                            {formatTimeId(
                                                                msg.created_at,
                                                            )}
                                                        </span>
                                                    </div>

                                                    {isQuotation ? (
                                                        <div className="w-full max-w-md space-y-1">
                                                            <QuotationReceiptCard
                                                                body={msg.body}
                                                                payload={
                                                                    msg.payload
                                                                }
                                                            />
                                                            {(isMine ||
                                                                user.is_owner) && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        void handleDeleteMessage(
                                                                            msg.id,
                                                                        )
                                                                    }
                                                                    className="inline-flex min-h-[36px] items-center gap-1 font-mono text-[11px] text-ea-muted hover:text-ea-accent"
                                                                >
                                                                    <Trash2Icon
                                                                        className="h-3 w-3"
                                                                        strokeWidth={
                                                                            2
                                                                        }
                                                                    />
                                                                    <span>
                                                                        Hapus
                                                                    </span>
                                                                </button>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <div
                                                            className={`max-w-[82%] px-4 py-3 text-base leading-relaxed ${
                                                                isMine
                                                                    ? 'bg-ea-ink text-ea-page'
                                                                    : 'border border-[rgb(23_20_18/0.22)] bg-ea-page text-ea-ink'
                                                            }`}
                                                        >
                                                            <p className="whitespace-pre-wrap">
                                                                {msg.body}
                                                            </p>

                                                            {(isMine ||
                                                                user.is_owner) && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        void handleDeleteMessage(
                                                                            msg.id,
                                                                        )
                                                                    }
                                                                    className={`mt-2 inline-flex min-h-[32px] items-center gap-1 font-mono text-[11px] opacity-75 hover:opacity-100 ${
                                                                        isMine
                                                                            ? 'text-ea-paper'
                                                                            : 'text-ea-muted hover:text-ea-accent'
                                                                    }`}
                                                                >
                                                                    <Trash2Icon
                                                                        className="h-3 w-3"
                                                                        strokeWidth={
                                                                            2
                                                                        }
                                                                    />
                                                                    <span>
                                                                        Hapus
                                                                    </span>
                                                                </button>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })
                                    )}
                                    <div ref={bottomRef} />
                                </div>

                                <form
                                    onSubmit={(e) => void handleSendMessage(e)}
                                    className="flex items-stretch gap-2 border-t border-[rgb(23_20_18/0.16)] bg-ea-page p-4"
                                >
                                    <label
                                        htmlFor="chat-draft"
                                        className="sr-only"
                                    >
                                        Tulis pesan
                                    </label>
                                    <input
                                        id="chat-draft"
                                        type="text"
                                        value={draft}
                                        onChange={(e) =>
                                            setDraft(e.target.value)
                                        }
                                        placeholder="Tulis pesan Anda..."
                                        className="min-h-[44px] flex-1 border border-[rgb(23_20_18/0.3)] bg-ea-sheet px-4 py-2 text-base text-ea-ink placeholder:text-ea-muted focus:border-ea-ink focus:outline-none"
                                    />
                                    <button
                                        type="submit"
                                        disabled={sending || !draft.trim()}
                                        className="inline-flex min-h-[44px] items-center gap-2 bg-ea-ink px-5 py-2 font-mono text-xs font-medium tracking-[0.1em] text-ea-page uppercase transition-colors hover:bg-ea-accent disabled:opacity-45"
                                    >
                                        <SendIcon
                                            className="h-3.5 w-3.5"
                                            strokeWidth={2}
                                        />
                                        <span>
                                            {sending ? 'Mengirim' : 'Kirim'}
                                        </span>
                                    </button>
                                </form>
                            </>
                        ) : (
                            <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
                                <p className="max-w-sm text-base text-ea-muted">
                                    Pilih ruang percakapan di sebelah kiri atau
                                    buat ruang baru untuk memulai konsultasi.
                                </p>
                                {!user.is_owner && (
                                    <button
                                        type="button"
                                        disabled={creatingRoom}
                                        onClick={() => void handleCreateRoom()}
                                        className="mt-5 inline-flex min-h-[44px] items-center gap-2 bg-ea-ink px-5 py-2.5 font-mono text-xs font-medium tracking-[0.1em] text-ea-page uppercase hover:bg-ea-accent"
                                    >
                                        <MessageSquarePlusIcon
                                            className="h-4 w-4"
                                            strokeWidth={2}
                                        />
                                        <span>Mulai Percakapan Baru</span>
                                    </button>
                                )}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
