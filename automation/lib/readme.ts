import type { ProjectCategory } from './detect';

export interface ReadmeOptions {
    name: string;
    slug: string;
    category: ProjectCategory;
    stacks: string[];
    descriptionHint?: string;
    linkGithub: string;
    linkDemo?: string;
    sourceCodeSnippet?: string;
}

function buildFallbackReadme(options: ReadmeOptions): {
    description: string;
    readme: string;
} {
    const stackList =
        options.stacks.length > 0
            ? options.stacks.map((s) => `\`${s}\``).join(' • ')
            : '`Open Source`';

    const description =
        options.descriptionHint?.trim() ||
        `${options.name} — Proyek ${options.category.toUpperCase()} modern dengan arsitektur rapi dan siap produksi.`;

    const iotSection =
        options.category === 'iot'
            ? `\n## Diagram Rangkaian & Pinout\n\n\`\`\`mermaid\ngraph LR\n  MCU["ESP32 / Mikrokontroler"] --> Sensor["Sensor & Aktuator"]\n  MCU --> Cloud["MQTT / REST API"]\n\`\`\`\n`
            : '';

    const demoBadge = options.linkDemo
        ? `[![Live Demo](https://img.shields.io/badge/Demo-Live-emerald.svg)](${options.linkDemo})\n`
        : '';

    const readme = `# ${options.name}

> ${description}

[![Kategori](https://img.shields.io/badge/Kategori-${encodeURIComponent(options.category)}-blue.svg)](#)
${demoBadge}
## Tech Stack

${stackList}
${iotSection}
## Cara Menjalankan

\`\`\`bash
git clone ${options.linkGithub}.git
cd ${options.slug}
\`\`\`

## Lisensi

Proyek ini dirilis di bawah lisensi MIT.
`;

    return { description, readme };
}

export async function generateReadmeWithGemini(
    options: ReadmeOptions,
): Promise<{ description: string; readme: string }> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_gemini_api_key') {
        return buildFallbackReadme(options);
    }

    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const prompt = `Anda adalah Technical Writer & Software Architect senior.
Buatlah README.md profesional berbahasa Indonesia dalam format Markdown murni untuk proyek berikut:
- Nama Proyek: ${options.name}
- Slug: ${options.slug}
- Kategori: ${options.category}
- Tech Stack: ${options.stacks.join(', ')}
- Catatan: ${options.descriptionHint || '-'}
- GitHub URL: ${options.linkGithub}
${options.linkDemo ? `- Live Demo: ${options.linkDemo}` : ''}
${options.sourceCodeSnippet ? `\nSnippet Kode:\n${options.sourceCodeSnippet.slice(0, 8000)}` : ''}

Aturan:
1. Awali dengan heading "# ${options.name}" diikuti blockquote "> ringkasan 1 kalimat".
2. Sertakan bagian Fitur Utama, Tech Stack, Cara Instalasi/Menjalankan, dan Struktur Proyek.
3. Jika kategori IoT, sertakan diagram wiring Mermaid yang valid.
4. Jangan bungkus seluruh output dengan triple backticks \`\`\`markdown.`;

    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        temperature: 0.35,
                        maxOutputTokens: 3000,
                    },
                }),
                signal: AbortSignal.timeout(25000),
            },
        );

        if (!response.ok) {
            return buildFallbackReadme(options);
        }

        const json = (await response.json()) as {
            candidates?: Array<{
                content?: { parts?: Array<{ text?: string }> };
            }>;
        };
        let text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
        if (!text.trim()) {
            return buildFallbackReadme(options);
        }

        text = text
            .replace(/^```markdown\s*/i, '')
            .replace(/^```\s*/, '')
            .replace(/```\s*$/g, '')
            .trim();

        const blockquoteLine = text
            .split('\n')
            .map((l) => l.trim())
            .find((l) => l.startsWith('>'));
        const description =
            blockquoteLine?.replace(/^>\s*/, '').trim() ||
            options.descriptionHint ||
            `${options.name} — Proyek ${options.category.toUpperCase()}.`;

        return { description, readme: text };
    } catch {
        return buildFallbackReadme(options);
    }
}
