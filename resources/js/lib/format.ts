export function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(amount);
}

export function formatDateId(isoDate: string | null | undefined): string {
    if (!isoDate) return '-';
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return isoDate;

    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(date);
}

export function formatTimeId(isoDate: string | null | undefined): string {
    if (!isoDate) return '';
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return '';

    return new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
}

const TITLE_CORRECTIONS: Record<string, string> = {
    portfolioo: 'Portfolio',
    api: 'API',
    lms: 'LMS',
    iot: 'IoT',
    rest: 'REST',
    ui: 'UI',
    ux: 'UX',
};

function formatSlugWords(raw: string): string {
    return raw
        .replace(/[-_]+/g, ' ')
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => {
            const lower = word.toLowerCase();
            if (TITLE_CORRECTIONS[lower]) {
                return TITLE_CORRECTIONS[lower];
            }

            return lower.charAt(0).toUpperCase() + lower.slice(1);
        })
        .join(' ');
}

export function formatProjectTitle(title: string): string {
    const trimmed = title.trim();
    if (!trimmed) return 'Proyek';

    return trimmed
        .split(/\s+/)
        .map((word) => {
            const lower = word.toLowerCase();
            if (TITLE_CORRECTIONS[lower]) {
                return TITLE_CORRECTIONS[lower];
            }

            return word.charAt(0).toUpperCase() + word.slice(1);
        })
        .join(' ');
}

export function formatRepoName(
    sourceRepo: string | null | undefined,
    fallbackSlug?: string,
): string {
    const rawName = sourceRepo
        ? (sourceRepo.split('/').pop() ?? sourceRepo)
        : (fallbackSlug ?? '');
    const trimmed = rawName.trim();

    if (!trimmed) return 'Repositori';

    return formatSlugWords(trimmed);
}

export function getProjectInitials(title: string): string {
    const words = formatProjectTitle(title).split(/\s+/).filter(Boolean);
    if (words.length === 0) return 'PR';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();

    return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
}

/**
 * Mendapatkan URL thumbnail dengan fallback chain:
 * a. thumbnail manual (path di public/images/projects/ atau URL penuh), kalau ada.
 * b. Social preview GitHub: https://opengraph.githubassets.com/1/{owner}/{repo}, kalau repo punya URL GitHub.
 * c. Kalau keduanya gagal dimuat (onError), tampilkan placeholder inisial seperti sekarang.
 * 
 * Prioritas: thumbnail > link_github (OG preview) > null (placeholder).
 * juga backward-compatible dengan image_path/image_url lama.
 */
export function thumbnail_url(project: {
    thumbnail?: string | null;
    image_url?: string | null;
    image_path?: string | null;
    link_github?: string | null;
}): string | null {
    // a. thumbnail manual (path di public/images/projects/ atau URL penuh), kalau ada.
    if (project.thumbnail) {
        // URL penuh (http/https) gunakan langsung
        if (project.thumbnail.startsWith('http://') || project.thumbnail.startsWith('https://')) {
            return project.thumbnail;
        }
        // Path relative di dalam public/images/projects/
        if (project.thumbnail.startsWith('/images/projects/')) {
            return project.thumbnail;
        }
        // Nama file saja - gabungkan dengan prefix
        return `/images/projects/${project.thumbnail.replace(/^\/+/, '')}`;
    }

    // b. Social preview GitHub: https://opengraph.githubassets.com/1/{owner}/{repo}
    // hanya dipakai jika ada link_github dan thumbnail tidak tersedia
    if (project.link_github) {
        const repoMatch = project.link_github.match(/github\.com\/([^/]+)\/([^/]+)/);
        if (repoMatch) {
            const [, owner, repo] = repoMatch;
            return `https://opengraph.githubassets.com/1/${owner}/${repo}`;
        }
    }

    // backward compatible: image_url manual (prioritas lebih rendah dari thumbnail)
    if (project.image_url) {
        return project.image_url;
    }

    // backward compatible: image_path dari storage (prioritas lebih rendah)
    if (project.image_path && !project.image_path.startsWith('http')) {
        return project.image_path;
    }

    // c. Tidak ada gambar - kembalikan null untuk menampilkan placeholder inisial
    return null;
}
