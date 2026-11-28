export type UserRole = 'owner' | 'client';

export type User = {
    id: number;
    name: string;
    email: string;
    avatar_url: string | null;
    github_username: string | null;
    role: UserRole;
    is_owner: boolean;
    last_seen_at: string | null;
};

export type Auth = {
    user: User | null;
};
