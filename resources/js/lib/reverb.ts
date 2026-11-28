import type { ReverbSharedConfig } from '@/types/global';
import { getXsrfToken } from './http';

export type ReverbConnectionStatus = 'connected' | 'connecting' | 'offline';

type PusherEnvelope = {
    event: string;
    channel?: string;
    data?: string | Record<string, unknown>;
};

export function subscribePrivateChannel<TPayload>(
    config: ReverbSharedConfig | undefined,
    channelName: string,
    eventName: string,
    onEvent: (payload: TPayload) => void,
    onStatusChange?: (status: ReverbConnectionStatus) => void,
): () => void {
    if (!config?.key || typeof window === 'undefined') {
        onStatusChange?.('offline');
        return () => undefined;
    }

    const scheme = config.scheme === 'https' ? 'wss' : 'ws';
    const host = config.host || window.location.hostname;
    const port = config.port ? `:${config.port}` : '';
    const socketUrl = `${scheme}://${host}${port}/app/${config.key}?protocol=7&client=js&version=8.4.0&flash=false`;

    let closed = false;
    let socket: WebSocket | null = null;

    const connect = (): void => {
        if (closed) return;
        onStatusChange?.('connecting');

        try {
            socket = new WebSocket(socketUrl);
        } catch {
            onStatusChange?.('offline');
            return;
        }

        socket.onmessage = async (messageEvent: MessageEvent<string>) => {
            try {
                const envelope = JSON.parse(
                    messageEvent.data,
                ) as PusherEnvelope;
                const parsedData =
                    typeof envelope.data === 'string'
                        ? (JSON.parse(envelope.data) as Record<string, unknown>)
                        : (envelope.data ?? {});

                if (envelope.event === 'pusher:connection_established') {
                    const socketId =
                        typeof parsedData.socket_id === 'string'
                            ? parsedData.socket_id
                            : '';
                    if (!socketId) return;

                    const authRes = await fetch('/broadcasting/auth', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Accept: 'application/json',
                            'X-XSRF-TOKEN': getXsrfToken(),
                            'X-Requested-With': 'XMLHttpRequest',
                        },
                        credentials: 'same-origin',
                        body: JSON.stringify({
                            socket_id: socketId,
                            channel_name: channelName,
                        }),
                    });

                    if (!authRes.ok) {
                        onStatusChange?.('offline');
                        return;
                    }

                    const authJson = (await authRes.json()) as { auth: string };
                    socket?.send(
                        JSON.stringify({
                            event: 'pusher:subscribe',
                            data: {
                                auth: authJson.auth,
                                channel: channelName,
                            },
                        }),
                    );
                    return;
                }

                if (
                    envelope.event === 'pusher_internal:subscription_succeeded'
                ) {
                    onStatusChange?.('connected');
                    return;
                }

                if (
                    envelope.event === 'pusher:ping' &&
                    socket?.readyState === WebSocket.OPEN
                ) {
                    socket.send(
                        JSON.stringify({ event: 'pusher:pong', data: {} }),
                    );
                    return;
                }

                if (
                    envelope.channel === channelName &&
                    (envelope.event === eventName ||
                        envelope.event === `.${eventName}`)
                ) {
                    onEvent(parsedData as TPayload);
                }
            } catch {
                // ignore malformed frames
            }
        };

        socket.onerror = () => {
            onStatusChange?.('offline');
        };

        socket.onclose = () => {
            if (!closed) {
                onStatusChange?.('offline');
            }
        };
    };

    connect();

    return () => {
        closed = true;
        if (
            socket &&
            (socket.readyState === WebSocket.OPEN ||
                socket.readyState === WebSocket.CONNECTING)
        ) {
            socket.close();
        }
    };
}
