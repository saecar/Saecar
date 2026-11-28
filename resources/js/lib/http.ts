export function getXsrfToken(): string {
    const match = document.cookie
        .split('; ')
        .find((row) => row.startsWith('XSRF-TOKEN='));
    if (!match) return '';
    return decodeURIComponent(match.split('=')[1] ?? '');
}

export type HttpErrorPayload = {
    message?: string;
    errors?: Record<string, string[]>;
};

export async function apiRequest<TResponse>(
    url: string,
    options: {
        method?: string;
        body?: unknown;
        isFormData?: boolean;
    } = {},
): Promise<TResponse> {
    const method = (options.method ?? 'GET').toUpperCase();
    const headers: Record<string, string> = {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };

    if (method !== 'GET' && method !== 'HEAD') {
        const xsrf = getXsrfToken();
        if (xsrf) {
            headers['X-XSRF-TOKEN'] = xsrf;
        }
    }

    let requestBody: BodyInit | undefined;
    if (options.body !== undefined) {
        if (options.isFormData && options.body instanceof FormData) {
            requestBody = options.body;
        } else {
            headers['Content-Type'] = 'application/json';
            requestBody = JSON.stringify(options.body);
        }
    }

    const response = await fetch(url, {
        method,
        headers,
        body: requestBody,
        credentials: 'same-origin',
    });

    if (!response.ok) {
        let parsed: HttpErrorPayload = {};
        try {
            parsed = (await response.json()) as HttpErrorPayload;
        } catch {
            // non-json error response
        }

        const firstValidationError = parsed.errors
            ? Object.values(parsed.errors)[0]?.[0]
            : undefined;
        throw new Error(
            firstValidationError ||
                parsed.message ||
                `Permintaan gagal (HTTP ${response.status})`,
        );
    }

    if (response.status === 204) {
        return {} as TResponse;
    }

    return (await response.json()) as TResponse;
}
