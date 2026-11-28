# Implementation Plan: Fix Portfolio Thumbnail Display

## Root Cause Analysis

The portfolio project thumbnails are showing only placeholders (initials) because:

1. **GitHub sync does not populate image fields**: In `app/Services/GithubSyncService.php`, the `syncRepositoryFromGithub()` method (lines 82-197) does NOT set `image_path` or `image_url` in the `$incomingAttributes` array. The `.portfolio.json` meta file currently only contains `title` and `stacks` - no image fields.

2. **No fallback chain for thumbnail sources**: The frontend `resolveThumbnailUrl()` in `home.tsx` checks `image_url` → `image_path`, but neither is being populated by the sync process.

3. **Manual uploads may also be empty**: The `image_path` column exists in the migration and model, but if projects were created via GitHub sync without `.portfolio.json` containing image data, or via the admin without uploading images, they remain empty.

## Files to Modify

### 1. `app/Services/GithubSyncService.php`

**Change**: Extract `image_path` from `.portfolio.json` during GitHub sync and populate the project's `image_path` field.

**Current behavior** (lines 150-165): `$incomingAttributes` includes title, description, link_demo, link_github, stacks, category, etc. but NOT image_path.

**Fix**: After `fetchPortfolioMeta($repoFullName)`, check if `$portfolioMeta` contains `image_path` or `image_url`, and add to `$incomingAttributes`:

```php
'image_path' => $portfolioMeta['image_path'] ?? null,
```

Also add logic to prefer `image_path` over `image_url`, and ensure manually-set `image_path` is not overwritten when `is_custom_locked` is true.

**Fallback for GitHub Open Graph**: If no `.portfolio.json` image, try to fetch GitHub's Open Graph image using `https://opengraph.githubassets.com/1/{owner}/{repo}` as a last resort before initials placeholder.

### 2. `resources/js/lib/format.ts` (or create helper)

**Change**: Add `thumbnail_url` accessor function that implements the fallback chain:

- `project.thumbnail_url` (new computed property)
- Priority: manual `image_url` → `image_path` (if not GitHub-synced) → GitHub OG preview → null

**Format**: Return URL string or null. The function should distinguish between:

- Manually uploaded images (should not be overwritten by sync)
- GitHub-synced images (can be refreshed)
- GitHub OG preview (temporary, for display only)

### 3. `resources/js/components/ProjectCard.tsx`

**Change**: Use `thumbnail_url` instead of direct `project.image_url` access.

**Current** (line 37-49): Checks `project.image_url` directly.

**Fix**: Use the new `thumbnail_url` helper that implements the fallback chain. Also add `onError` handler to img element to fall back to initials placeholder if image fails to load.

**CSS**: Ensure `aspect-[16/10]`, `object-cover`, `border border-black/[0.08]`, radius 12px are maintained. Add `loading="lazy"` and `decoding="async"` to img elements.

### 4. `resources/js/pages/home.tsx`

**Change**: Update `resolveThumbnailUrl` to use the new priority system, or import and use the `thumbnail_url` helper.

**Current** (lines 81-94): Checks `image_url` first, then `image_path`, then returns `/storage/{image_path}`.

**Fix**: Reorder to: manual `image_url` (if user directly uploaded) → GitHub synced `image_path` → GitHub OG preview → initials placeholder.

### 5. `database/migrations/2026_11_27_000003_create_projects_table.php`

**Change**: Add `image_url` column alongside existing `image_path` to support manual URL uploads without requiring storage folder access.

**Current**: Only has `image_path` (nullable string, 2048).

**Fix**: Add `$table->string('image_url', 2048)->nullable();` after `image_path` line. This allows admins to paste a direct URL (e.g., from Cloudinary, Imgur, or GitHub raw) without storing in Laravel's public disk.

### 6. `.portfolio.json` schema (documentation)

**Change**: Update the expected format to include optional image fields.

**Current**: `{ title, stacks }`

**Suggested**: `{ title, stacks, image_path, image_url }` - either path (stored in public/assets/projects/) or full URL.

## Fallback Chain Priority (to be implemented)

```
1. Manual upload via admin: image_url (full URL) or image_path (stored in public/assets/projects/)
   - THIS MUST NOT BE OVERWRITTEN by GitHub sync when is_custom_locked = true

2. GitHub synced: image_path from .portfolio.json (if present)
   - Will be set during sync, but respects is_custom_locked lock

3. GitHub Open Graph preview: https://opengraph.githubassets.com/1/{owner}/{repo}
   - Fetched on-demand, cached, used as temporary fallback
   - Does NOT persist to database

4. Initials placeholder: first 2 letters of project name, cream background
   - Always works, never breaks
```

## WCAG & Quality

- **Contrast**: Placeholder initials on cream background (#efe9df) with #4a4540 text = WCAG AA
- **Image loading**: `loading="lazy"`, `decoding="async"`, `onError` handler to prevent layout shift
- **No horizontal overflow**: `aspect-[16/10]` with `object-cover` ensures consistent ratios
- **Alt text**: `alt={projectTitle}` on img elements

## Verification Steps (after implementation)

1. **Manual upload test**: Create a project via admin with a custom image → verify it shows (and is NOT overwritten by subsequent GitHub sync)
2. **GitHub sync test**: Sync a repo with `.portfolio.json` containing `image_path` → verify thumbnail updates
3. **GitHub sync test**: Sync a repo WITHOUT `.portfolio.json` → verify it falls through to OG preview or initials
4. **Network off test**: Disable internet → card falls to initials placeholder without breaking layout
5. **Breakpoint test**: 375px, 768px, 1280px, 1920px → all cards show images or placeholders correctly, no overflow
6. **onError test**: Corrupt image URL → initials placeholder appears, no console errors or layout shift
