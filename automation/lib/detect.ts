export type ProjectCategory =
    | 'iot'
    | 'game'
    | 'web'
    | 'web-frontend'
    | 'web-backend'
    | 'web-fullstack';

export interface DetectedArchitecture {
    detectedCategory: ProjectCategory;
    summary: string;
    recommendedStacks: string[];
}

export function sanitizeSlug(title: string): string {
    const clean = title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    if (!clean || clean.length < 2) {
        return `project-${Date.now()}`;
    }

    return clean.slice(0, 60);
}

export function detectProjectArchitecture(
    fs: typeof import('node:fs'),
    path: typeof import('node:path'),
    targetPath: string,
): DetectedArchitecture {
    if (!fs.existsSync(targetPath)) {
        return {
            detectedCategory: 'web-fullstack',
            summary: 'Direktori Baru (Web Fullstack)',
            recommendedStacks: ['Laravel', 'React', 'TypeScript', 'PostgreSQL'],
        };
    }

    const files: string[] = [];
    const scan = (dir: string, depth = 0): void => {
        if (depth > 2) return;
        try {
            for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                if (
                    entry.name.startsWith('.') ||
                    entry.name === 'node_modules' ||
                    entry.name === 'vendor'
                ) {
                    continue;
                }
                const full = path.join(dir, entry.name);
                if (entry.isDirectory()) {
                    scan(full, depth + 1);
                } else {
                    files.push(entry.name.toLowerCase());
                }
            }
        } catch {
            // ignore unreadable directories
        }
    };
    scan(targetPath);

    if (
        files.some(
            (f) =>
                f.endsWith('.ino') ||
                f === 'platformio.ini' ||
                f === 'diagram.json',
        )
    ) {
        return {
            detectedCategory: 'iot',
            summary: 'IoT & Hardware (ESP32 / Arduino / Sensor)',
            recommendedStacks: ['ESP32', 'Arduino', 'C++', 'PlatformIO'],
        };
    }

    if (
        files.some(
            (f) =>
                f === 'project.godot' ||
                f.endsWith('.unity') ||
                f.endsWith('.uproject'),
        )
    ) {
        return {
            detectedCategory: 'game',
            summary: 'Game Development (Unity / Godot / Unreal)',
            recommendedStacks: ['Godot', 'C#', 'GDScript'],
        };
    }

    if (files.includes('composer.json')) {
        try {
            const composer = JSON.parse(
                fs.readFileSync(
                    path.join(targetPath, 'composer.json'),
                    'utf-8',
                ),
            ) as { require?: Record<string, string> };
            const isLaravel = Boolean(composer.require?.['laravel/framework']);
            const hasPkg = files.includes('package.json');

            return {
                detectedCategory: hasPkg ? 'web-fullstack' : 'web-backend',
                summary: isLaravel
                    ? hasPkg
                        ? 'Web Fullstack (Laravel + Frontend)'
                        : 'Web Backend / REST API (Laravel)'
                    : 'Web Backend (PHP)',
                recommendedStacks: isLaravel
                    ? ['Laravel', 'PHP', 'PostgreSQL', 'TailwindCSS']
                    : ['PHP', 'PostgreSQL'],
            };
        } catch {
            // ignore invalid composer.json
        }
    }

    if (
        files.includes('requirements.txt') ||
        files.includes('pyproject.toml')
    ) {
        return {
            detectedCategory: 'web-backend',
            summary: 'Web Backend / API (Python / FastAPI / Django)',
            recommendedStacks: ['Python', 'FastAPI', 'PostgreSQL', 'REST API'],
        };
    }

    if (files.includes('go.mod')) {
        return {
            detectedCategory: 'web-backend',
            summary: 'Web Backend / Service (Golang)',
            recommendedStacks: ['Go', 'PostgreSQL', 'REST API'],
        };
    }

    if (files.includes('package.json')) {
        try {
            const pkg = JSON.parse(
                fs.readFileSync(path.join(targetPath, 'package.json'), 'utf-8'),
            ) as {
                dependencies?: Record<string, string>;
                devDependencies?: Record<string, string>;
            };
            const deps = {
                ...pkg.dependencies,
                ...pkg.devDependencies,
            };
            const hasFrontend = Boolean(
                deps.next ||
                deps.react ||
                deps.vue ||
                deps.vite ||
                deps.svelte ||
                deps.astro,
            );
            const hasBackend = Boolean(
                deps.express ||
                deps['@nestjs/core'] ||
                deps.fastify ||
                deps.hono,
            );

            if (hasFrontend && hasBackend) {
                return {
                    detectedCategory: 'web-fullstack',
                    summary: 'Web Fullstack (Node.js + Frontend)',
                    recommendedStacks: ['React', 'TypeScript', 'Node.js'],
                };
            }
            if (hasFrontend) {
                return {
                    detectedCategory: 'web-frontend',
                    summary: 'Web Frontend (React / Vite / Next.js)',
                    recommendedStacks: [
                        deps.next ? 'Next.js' : 'React',
                        'TypeScript',
                        'TailwindCSS',
                    ],
                };
            }
            if (hasBackend) {
                return {
                    detectedCategory: 'web-backend',
                    summary: 'Web Backend / REST API (Node.js)',
                    recommendedStacks: ['Node.js', 'TypeScript', 'REST API'],
                };
            }
        } catch {
            // ignore invalid package.json
        }
    }

    return {
        detectedCategory: 'web-fullstack',
        summary: 'Web Application',
        recommendedStacks: ['Laravel', 'React', 'TypeScript', 'PostgreSQL'],
    };
}
