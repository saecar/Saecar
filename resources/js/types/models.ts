export type SelectOption = {
    value: string;
    label: string;
};

export type ProjectItem = {
    id: number;
    title: string;
    slug: string;
    description: string | null;
    content: string | null;
    content_html: string | null;
    thumbnail: string | null;
    thumbnail_url: string | null;
    image_path: string | null;
    image_url: string | null;
    link_demo: string | null;
    link_github: string | null;
    stacks: string[];
    category: string;
    category_label: string;
    is_show: boolean;
    is_featured: boolean;
    auto_generated: boolean;
    is_custom_locked: boolean;
    source_repo: string | null;
    stars_count: number;
    sort_order: number;
    last_synced_at: string | null;
    created_at: string | null;
    updated_at: string | null;
};

export type AchievementItem = {
    id: number;
    title: string;
    slug: string;
    category: string;
    category_label: string;
    type: string;
    type_label: string;
    issuer: string;
    credential_id: string | null;
    credential_url: string | null;
    issued_at: string | null;
    expires_at: string | null;
    image_path: string | null;
    image_url: string | null;
    file_path: string | null;
    file_url: string | null;
    skills: string[];
    description: string | null;
    is_featured: boolean;
    is_published: boolean;
    sort_order: number;
    created_at: string | null;
};

export type ServicePackageItem = {
    id: number;
    name: string;
    slug: string;
    tagline: string | null;
    description: string | null;
    base_price: number;
    price_type: 'fixed' | 'starting_from' | 'custom';
    price_type_label: string;
    currency: string;
    estimated_days_min: number;
    estimated_days_max: number;
    features: string[];
    is_popular: boolean;
    is_active: boolean;
    sort_order: number;
};

export type ServiceAddonItem = {
    id: number;
    name: string;
    slug: string;
    category: string;
    category_label: string;
    description: string | null;
    pricing_mode: 'fixed' | 'percentage';
    price_value: number;
    extra_days: number;
    is_active: boolean;
    sort_order: number;
};

export type PricingEstimateBreakdown = {
    package: {
        id: number;
        name: string;
        slug: string;
        price_type: string;
        currency: string;
        base_price: number;
        estimated_days_min: number;
        estimated_days_max: number;
    };
    addons: Array<{
        id: number;
        name: string;
        slug: string;
        category: string;
        pricing_mode: 'fixed' | 'percentage';
        price_value: number;
        computed_amount: number;
        extra_days: number;
    }>;
    base_price: number;
    addons_total: number;
    discount_amount: number;
    total_price: number;
    estimated_days_min: number;
    estimated_days_max: number;
};

export type ServiceQuotationItem = {
    id: number;
    code: string;
    status: 'draft' | 'discussing' | 'approved' | 'rejected';
    status_label: string;
    package_snapshot: Record<string, unknown>;
    addons_snapshot: Array<Record<string, unknown>>;
    base_price: number;
    addons_total: number;
    discount_amount: number;
    total_price: number;
    estimated_days_min: number;
    estimated_days_max: number;
    client_notes: string | null;
    chat_room_uuid?: string | null;
    client_name?: string | null;
    client_email?: string | null;
    created_at: string | null;
};

export type ChatSender = {
    id: number | null;
    name: string;
    avatar_url: string | null;
    role: 'owner' | 'client';
};

export type ChatMessageItem = {
    id: number;
    message_type: 'text' | 'quotation_card' | 'system';
    body: string;
    payload: Record<string, unknown> | null;
    edited_at?: string | null;
    created_at: string | null;
    sender: ChatSender | null;
};

export type ChatRoomItem = {
    uuid: string;
    subject: string;
    status: 'open' | 'resolved' | 'archived';
    status_label: string;
    last_message_at: string | null;
    client_last_read_at: string | null;
    owner_last_read_at: string | null;
    client: {
        id: number;
        name: string;
        avatar_url: string | null;
        github_username: string | null;
    } | null;
    latest_message: ChatMessageItem | null;
    latest_quotation: ServiceQuotationItem | null;
};

export type GithubSyncLogItem = {
    id: number;
    project_id: number | null;
    delivery_id: string | null;
    trigger_source: string;
    event_type: string | null;
    repo_full_name: string | null;
    status: 'success' | 'failed' | 'skipped';
    error_message: string | null;
    processed_at: string | null;
};
