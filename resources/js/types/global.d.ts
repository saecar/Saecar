import type { Auth } from '@/types/auth';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

export type ReverbSharedConfig = {
    key: string | null;
    host: string | null;
    port: number | string | null;
    scheme: string | null;
};

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            flash: {
                success?: string | null;
                error?: string | null;
            };
            reverb: ReverbSharedConfig;
            [key: string]: unknown;
        };
    }
}
