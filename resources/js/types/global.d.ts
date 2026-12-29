import type { Auth } from '@/types/auth';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            siteUrl: string;
            auth: Auth;
            sidebarOpen: boolean;
            cartCount: number;
            salesClosed: boolean;
            showcase: boolean;
            waitlistOpen: boolean;
            adminCounts: {
                orders: number;
                pours: number;
                reviews: number;
            } | null;
            [key: string]: unknown;
        };
    }
}
