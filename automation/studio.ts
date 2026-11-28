/**
 * Portfolio Automation Studio — Laravel Edition
 *
 * Otomasi 1-klik untuk proyek lokal:
 * 1. Scan arsitektur & tech stack folder proyek
 * 2. Generate README.md profesional via Gemini AI (dengan fallback template)
 * 3. Init Git lokal, commit, buat/update repo GitHub (topic: portfolio) & git push
 * 4. Proses thumbnail proyek & upload ke Laravel (/api/v1/automation/upload)
 * 5. Sync metadata + konten Markdown ke PostgreSQL via Laravel (/api/v1/automation/projects)
 *
 * Jalankan:
 *   bun run automation/studio.ts --cli
 *   bun run automation/studio.ts --non-interactive --name "App" --path "C:\path"
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import {
    detectProjectArchitecture,
    sanitizeSlug,
    type ProjectCategory,
} from './lib/detect';
import { generateReadmeWithGemini } from './lib/readme';

function loadEnvFromRoot(): void {
    const envPath = path.resolve(
        import.meta.dirname ?? __dirname,
        '..',
        '.env',
    );
    if (!fs.existsSync(envPath)) return;

    const lines = fs.readFileSync(envPath, 'utf-8').split('\n');
    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eq = line.indexOf('=');
        if (eq === -1) continue;
        const key = line.slice(0, eq).trim();
        const val = line
            .slice(eq + 1)
            .trim()
            .replace(/^['"]|['"]$/g, '');
        if (!process.env[key]) {
            process.env[key] = val;
        }
    }
}

loadEnvFromRoot();

const LARAVEL_BASE_URL = (
    process.env.LARAVEL_APP_URL ||
    process.env.APP_URL ||
    'http://localhost:8000'
).replace(/\/+$/, '');
const AUTOMATION_TOKEN = process.env.AUTOMATION_API_TOKEN || '';
const GITHUB_USERNAME = process.env.GITHUB_USERNAME || 'saecar';
const GITHUB_TOKEN =
    process.env.GITHUB_TOKEN ||
    process.env.GITHUB_READ_USER_TOKEN_PERSONAL ||
    '';

function parseArgs(): Record<string, string | boolean> {
    const args = process.argv.slice(2);
    const parsed: Record<string, string | boolean> = {};

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === '--help' || arg === '-h') parsed.help = true;
        else if (arg === '--cli') parsed.cli = true;
        else if (arg === '--non-interactive' || arg === '-y')
            parsed.nonInteractive = true;
        else if (arg === '--dry-run') parsed.dryRun = true;
        else if (arg === '--skip-github') parsed.skipGithub = true;
        else if (arg === '--force') parsed.forceOverwrite = true;
        else if (arg === '--name' || arg === '-n')
            parsed.name = args[++i] ?? '';
        else if (arg === '--slug' || arg === '-s')
            parsed.slug = args[++i] ?? '';
        else if (arg === '--category' || arg === '-c')
            parsed.category = args[++i] ?? '';
        else if (arg === '--path' || arg === '-p')
            parsed.path = args[++i] ?? '';
        else if (arg === '--desc' || arg === '-d')
            parsed.desc = args[++i] ?? '';
        else if (arg === '--stacks') parsed.stacks = args[++i] ?? '';
        else if (arg === '--demo') parsed.demo = args[++i] ?? '';
        else if (arg === '--image') parsed.image = args[++i] ?? '';
    }

    return parsed;
}

function ask(
    rl: readline.Interface,
    question: string,
    defaultValue = '',
): Promise<string> {
    return new Promise((resolve) => {
        const suffix = defaultValue ? ` [${defaultValue}]: ` : ': ';
        rl.question(`${question}${suffix}`, (answer) => {
            resolve(answer.trim() || defaultValue);
        });
    });
}

async function ensureGithubRepo(
    slug: string,
    description: string,
    topics: string[],
    homepage?: string,
): Promise<void> {
    if (!GITHUB_TOKEN) {
        console.warn(
            '⚠️ GITHUB_TOKEN belum diatur di .env — pembuatan repo GitHub dilewati.',
        );
        return;
    }

    const headers = {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Saecar-Portfolio-Automation',
    };

    const existingRes = await fetch(
        `https://api.github.com/repos/${GITHUB_USERNAME}/${slug}`,
        { headers },
    );

    if (existingRes.ok) {
        await fetch(`https://api.github.com/repos/${GITHUB_USERNAME}/${slug}`, {
            method: 'PATCH',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                description,
                homepage: homepage || undefined,
            }),
        });
    } else if (existingRes.status === 404) {
        await fetch('https://api.github.com/user/repos', {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: slug,
                description,
                private: false,
                auto_init: false,
                homepage: homepage || undefined,
            }),
        });
    }

    const sanitizedTopics = Array.from(
        new Set(
            topics
                .map((t) =>
                    t
                        .toLowerCase()
                        .replace(/[^a-z0-9-]+/g, '-')
                        .replace(/^-+|-+$/g, ''),
                )
                .filter((t) => t.length >= 1 && t.length <= 35),
        ),
    ).slice(0, 20);

    if (sanitizedTopics.length > 0) {
        await fetch(
            `https://api.github.com/repos/${GITHUB_USERNAME}/${slug}/topics`,
            {
                method: 'PUT',
                headers: { ...headers, 'Content-Type': 'application/json' },
                body: JSON.stringify({ names: sanitizedTopics }),
            },
        );
    }
}

async function uploadImageToLaravel(
    slug: string,
    imagePath: string,
): Promise<string | null> {
    if (!AUTOMATION_TOKEN || !fs.existsSync(imagePath)) {
        return null;
    }

    const buffer = fs.readFileSync(imagePath);
    const ext = path.extname(imagePath).toLowerCase() || '.webp';
    const mime =
        ext === '.png'
            ? 'image/png'
            : ext === '.jpg' || ext === '.jpeg'
              ? 'image/jpeg'
              : 'image/webp';

    const formData = new FormData();
    formData.append('slug', slug);
    formData.append(
        'image',
        new Blob([buffer], { type: mime }),
        `${slug}${ext}`,
    );

    const response = await fetch(
        `${LARAVEL_BASE_URL}/api/v1/automation/upload`,
        {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${AUTOMATION_TOKEN}`,
                Accept: 'application/json',
            },
            body: formData,
            signal: AbortSignal.timeout(20000),
        },
    );

    if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Upload gambar gagal (${response.status}): ${errText}`);
    }

    const data = (await response.json()) as { image_path?: string };
    return data.image_path ?? null;
}

async function pushProjectToLaravel(payload: {
    title: string;
    slug: string;
    description: string;
    content: string;
    image_path: string | null;
    link_demo: string | null;
    link_github: string;
    stacks: string[];
    category: ProjectCategory;
    source_repo: string;
    force_overwrite: boolean;
}): Promise<void> {
    if (!AUTOMATION_TOKEN) {
        throw new Error('AUTOMATION_API_TOKEN belum diisi di .env!');
    }

    const response = await fetch(
        `${LARAVEL_BASE_URL}/api/v1/automation/projects`,
        {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${AUTOMATION_TOKEN}`,
                'Content-Type': 'application/json',
                Accept: 'application/json',
            },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(20000),
        },
    );

    if (!response.ok) {
        const errText = await response.text();
        throw new Error(
            `Sync ke Laravel gagal (${response.status}): ${errText}`,
        );
    }

    const result = (await response.json()) as {
        message?: string;
        data?: { slug?: string; category?: string };
    };
    console.log(
        `✅ ${result.message ?? 'Tersinkron ke Laravel!'} (slug: ${result.data?.slug ?? payload.slug})`,
    );
}

async function run(): Promise<void> {
    const flags = parseArgs();

    if (flags.help) {
        console.log(`
Portfolio Automation Studio (Laravel Edition)
Target API: ${LARAVEL_BASE_URL}/api/v1/automation/*

Pemakaian:
  bun run automation/studio.ts --cli
  bun run automation/studio.ts --non-interactive --name "Smart App" --path "C:\\path\\app" --stacks "Laravel,React"
`);
        return;
    }

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    });

    try {
        let projectPath = String(flags.path || '');
        if (!projectPath) {
            projectPath = flags.nonInteractive
                ? process.cwd()
                : await ask(rl, '📁 Path folder proyek', process.cwd());
        }
        projectPath = path.resolve(projectPath);

        const detected = detectProjectArchitecture(fs, path, projectPath);
        const folderName = path.basename(projectPath);

        let name = String(flags.name || '');
        if (!name) {
            name = flags.nonInteractive
                ? folderName
                : await ask(rl, '📌 Nama proyek', folderName);
        }

        let slug = String(flags.slug || '');
        if (!slug) {
            slug = flags.nonInteractive
                ? sanitizeSlug(name)
                : await ask(rl, '🔗 Slug URL', sanitizeSlug(name));
        }
        slug = sanitizeSlug(slug);

        let category = (String(flags.category || '') ||
            detected.detectedCategory) as ProjectCategory;
        if (!flags.category && !flags.nonInteractive) {
            category = (await ask(
                rl,
                '📂 Kategori (iot/game/web/web-frontend/web-backend/web-fullstack)',
                detected.detectedCategory,
            )) as ProjectCategory;
        }

        const stacksRaw = String(flags.stacks || '');
        let stacks = stacksRaw
            ? stacksRaw
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
            : detected.recommendedStacks;
        if (!flags.stacks && !flags.nonInteractive) {
            const stackInput = await ask(
                rl,
                '🛠 Tech Stack (pisah koma)',
                stacks.join(', '),
            );
            stacks = stackInput
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
        }

        let descriptionHint = String(flags.desc || '');
        if (!flags.desc && !flags.nonInteractive) {
            descriptionHint = await ask(rl, '📝 Deskripsi singkat', '');
        }

        let linkDemo = String(flags.demo || '');
        if (!flags.demo && !flags.nonInteractive) {
            linkDemo = await ask(rl, '🌐 URL Live Demo (opsional)', '');
        }

        let localImagePath = String(flags.image || '');
        if (!flags.image && !flags.nonInteractive) {
            localImagePath = await ask(
                rl,
                '🖼️ Path file gambar thumbnail (opsional)',
                '',
            );
        }

        const linkGithub = `https://github.com/${GITHUB_USERNAME}/${slug}`;

        console.log('\n🤖 1/4 Menghasilkan README.md...');
        const { description, readme } = await generateReadmeWithGemini({
            name,
            slug,
            category,
            stacks,
            descriptionHint,
            linkGithub,
            linkDemo: linkDemo || undefined,
        });

        if (!flags.dryRun && fs.existsSync(projectPath)) {
            fs.writeFileSync(
                path.join(projectPath, 'README.md'),
                readme,
                'utf-8',
            );
        }

        if (!flags.dryRun && !flags.skipGithub && fs.existsSync(projectPath)) {
            console.log('📦 2/4 Commit lokal & push ke GitHub...');
            if (!fs.existsSync(path.join(projectPath, '.git'))) {
                execSync('git init -b main', {
                    cwd: projectPath,
                    stdio: 'ignore',
                });
            }
            execSync('git add .', { cwd: projectPath, stdio: 'ignore' });
            const status = execSync('git status --porcelain', {
                cwd: projectPath,
                encoding: 'utf-8',
            }).trim();
            if (status) {
                execSync(`git commit -m "docs: update portfolio ${slug}"`, {
                    cwd: projectPath,
                    stdio: 'ignore',
                });
            }

            await ensureGithubRepo(
                slug,
                description,
                ['portfolio', category, ...stacks.slice(0, 5)],
                linkDemo || undefined,
            );

            const remoteUrl = GITHUB_TOKEN
                ? `https://${GITHUB_USERNAME}:${GITHUB_TOKEN}@github.com/${GITHUB_USERNAME}/${slug}.git`
                : `https://github.com/${GITHUB_USERNAME}/${slug}.git`;

            try {
                execSync('git remote get-url origin', {
                    cwd: projectPath,
                    stdio: 'ignore',
                });
                execSync(`git remote set-url origin ${remoteUrl}`, {
                    cwd: projectPath,
                    stdio: 'ignore',
                });
            } catch {
                execSync(`git remote add origin ${remoteUrl}`, {
                    cwd: projectPath,
                    stdio: 'ignore',
                });
            }
            execSync('git push -u origin main', {
                cwd: projectPath,
                stdio: 'inherit',
            });
        } else {
            console.log('⏭️ 2/4 Push GitHub dilewati.');
        }

        let uploadedImagePath: string | null = null;
        if (!flags.dryRun && localImagePath && fs.existsSync(localImagePath)) {
            console.log('🖼️ 3/4 Mengunggah thumbnail ke Laravel Storage...');
            uploadedImagePath = await uploadImageToLaravel(
                slug,
                localImagePath,
            );
        } else {
            console.log('⏭️ 3/4 Upload gambar dilewati.');
        }

        if (!flags.dryRun) {
            console.log(
                `🚀 4/4 Mengirim proyek ke Laravel (${LARAVEL_BASE_URL})...`,
            );
            await pushProjectToLaravel({
                title: name,
                slug,
                description,
                content: readme,
                image_path: uploadedImagePath,
                link_demo: linkDemo || null,
                link_github: linkGithub,
                stacks,
                category,
                source_repo: `${GITHUB_USERNAME}/${slug}`,
                force_overwrite: Boolean(flags.forceOverwrite),
            });
        } else {
            console.log('🧪 Mode dry-run selesai.');
        }
    } finally {
        rl.close();
    }
}

run().catch((err: unknown) => {
    const message = err instanceof Error ? err.message : String(err);
    console.error('❌ Automation Studio error:', message);
    process.exit(1);
});
