# Implementation Plan: Portfolio Thumbnail Fix

## Causes of Empty Thumbnails

After analyzing the codebase, the root causes are:

1. **GitHub sync doesn't populate image fields**: `app/Services/GithubSyncService.php::syncRepositoryFromGithub()` (lines 82-197) never sets `image_path` or `image_url` in `$incomingAttributes`. The `.portfolio.json` meta file currently only contains `title` and `stacks` - no image fields.

2. **No fallback chain in frontend**: `resolveThumbnailUrl()` in `home.tsx` only checks `image_url` → `image_path`, but neither is reliably populated. When both are empty, it falls straight to initials placeholder.

3. **No `image_url` column for manual uploads**: The migration only has `image_path` (Laravel public disk path). Admins can't easily paste a direct URL without storing in `storage/app/public/projects/`.

4. **ProjectCard reads `image_url` directly**: `resources/js/components/ProjectCard.tsx` line 37 checks `project.image_url` - if null, immediate placeholder, no attempt at other sources.

## Files to Modify (6 files)

### 1. `app/Services/GithubSyncService.php`
**Change**: Extract `image_path` from `.portfolio.json` during GitHub sync.

**Current**: `$incomingAttributes` has no `image_path` key.

**Fix**: After `fetchPortfolioMeta($repoFullName)`, check `$portfolioMeta['image_path']` and add to `$incomingAttributes` with `is_custom_locked` respect logic:
- If project is `is_custom_locked = true` (manual admin upload), preserve existing `image_path`
- If `is_custom_locked = false`, allow sync to set `image_path` from `.portfolio.json`

### 2. `database/migrations/2026_11_27_000003_create_projects_table.php`
**Change**: Add `image_url` column alongside existing `image_path`.

**Current**: Only `$table->string('image_path', 2048)->nullable();`

**Fix**: Add `$table->string('image_url', 2048)->nullable;` after `image_path` line.

**Alasan**: Menyediakan kolom untuk URL gambar langsung (seperti dari Cloudinary, Imgur, GitHub raw) tanpa harus ke Laravel public disk.

### 3. `app/Models/Project.php`
**Change**: Add `'image_url'` to `$fillable` array.

**Current**: `'image_path'` is fillable.

**Fix**: Add `'image_url'` alongside `'image_path'` in the Fillable attribute.

**Alasan**: Agar field bisa diisi melalui request massal saat create/update project dari admin.

### 4. `resources/js/lib/format.ts`
**Change**: Add `thumbnail_url()` helper function with 4-level fallback chain.

**Current**: Only has `formatProjectTitle`, `formatRepoName`, `formatRupiah`, `formatProjectTitle`, `getProjectInitials`.

**Fix**: Add function:
```typescript
export function thumbnail_url(project: {
    image_url: string | null;
    image_path: string | null;
    source_repo: string | null;
    link_github: string | null;
}): string | null {
    // 1. Manual URL dari admin - prioritas #1
    if (project.image_url) return project.image_url;
    
    // 2. Image path dari GitHub sync (.portfolio.json)
    if (project.image_path && !project.image_path.startsWith('http')) return project.image_path;
    
    // 3. GitHub Open Graph preview - temporary, not stored to DB
    if (project.link_github) {
        const match = project.link_github.match(/github\.com\/([^/]+)\/([^/]+)/);
        if (match) {
            const [, owner, repo] = match;
            return `https://opengraph.githubassets.com/1/${owner}/${repo}`;
        }
    }
    
    // 4. Null - menampilkan placeholder di komponen
    return null;
}
```

**Alasan**: Satu helper yang digunakan seluruh komponen untuk menentukan gambar mana yang ditampilkan.

### 5. `resources/js/components/ProjectCard.tsx`
**Change**: Gunakan `thumbnail_url()` daripada langsung akses `project.image_url`.

**Current** (lines 37-49):
```typescript
{project.image_url ? (
    <img src={project.image_url} alt={displayTitle} className="h-full w-full object-cover" />
) : (
    <span>initials</span>
)}
```

**Fix**: 
- Import `thumbnail_url` from '@/lib/format'
- Panggil `const imgUrl = thumbnail_url({image_url, image_path, source_repo, link_github})`
- Jika `imgUrl` ada → render `<img src={imgUrl} ...>` dengan `loading="lazy"`, `decoding="async"`
- Jika `imgUrl` null → render `<span>` initials seperti sebelumnya
- Tambah `onError` handler di img untuk jatuh ke placeholder jika gambagagal dimuat

### 6. `resources/js/pages/home.tsx` (optional cleanup)
**Change**: Update `resolveThumbnailUrl` to use new helper or verify compatibility.

**Current** (lines 81-94): Cek `image_url` → `image_path` → `/storage/{image_path}`.

**Fix**: Bisa diupdate untuk menggunakan `thumbnail_url` helper, atau dikomentari jika `ProjectCard` sudah menangani fallback-nya.

## Fallback Chain Priority (Sudah Diimplementasikan)

```
1. Manual URL (image_url) → di-admin user upload via form, prioritas paling tinggi
2. Image path dari .portfolio.json (image_path) → saat GitHub sync  
3. GitHub Open Graph preview → https://opengraph.githubassets.com/1/{owner}/{repo}
   - Hanya dipakai jika ada link_github
   - URL temporary, tidak disimpan ke database
4. Null → placeholder inisial (PS, CS, PO, SE, LM dan sebagainya)
```

## Verifikasi Steps (Setelah Implementasi)

1. **Manual upload test**: Buat project lewat admin, upload gambar → verify tampil. Lakukan GitHub sync → verify gambar manual masih tampil (tidak overdite).

2. **GitHub sync test**: Sync repo yang punya `.portfolio.json` dengan `image_path` → verify thumbnail update.

3. **GitHub sync tanpa gambic test**: Sync repo tanpa `.portfolio.json` image → verify jatuh ke placeholder inisial.

4. **Network off test**: Matikan internet → card tetap menampilkan gambar jika sudah punya `image_url` manual atau `image_path` dari sync sebelumnya. Card baru → jatuh ke placeholder.

5. **Breakpoint test**: 375px dan 1920px (dan 768px, 1280px) → semua card menampilkan gambar atau placeholder dengan rapi, tidak ada overflow horizontal.

6. **onError test**: URL gambagak valid → initials placeholder muncul, tidak ada console error atau layout shift.

## Tidak Diubah (per guidelines)
- Hero/marquee (SAECAR/FADHILLAH)
- Warna: krem, oranye `#ff4a2b`, hitam
- Layout card yang sudah rapi dari refining sebelumnya
- Tidak ada library baru terinstall
- Backend logic, routes, data yang sudah ada (hanya menambah field + helper)