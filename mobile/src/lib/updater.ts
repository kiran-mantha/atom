/** GitHub Releases update source for ATOM Mobile. */

export const LATEST_RELEASE_API = 'https://api.github.com/repos/kiran-mantha/atom/releases/latest';
export const RELEASES_URL = 'https://github.com/kiran-mantha/atom/releases';
/** Automatic check cadence: twice a day, well inside the 6-12h requirement. */
export const UPDATE_CHECK_INTERVAL_MS = 8 * 60 * 60 * 1000;

const SKIPPED_VERSION_KEY = 'atom.updates.skippedVersion';
const LAST_CHECKED_KEY = 'atom.updates.lastCheckedAt';

export interface UpdateAsset {
  name: string;
  url: string;
  size: number | null;
}

export interface UpdateInfo {
  version: string;
  tag: string;
  name: string;
  notes: string;
  publishedAt: string | null;
  htmlUrl: string;
  apkUrl: string | null;
  assets: UpdateAsset[];
}

export interface UpdateCheckOutcome {
  update: UpdateInfo | null;
  latestVersion: string | null;
  checkedAt: string;
}

export type UpdateErrorKind = 'offline' | 'rate-limit' | 'http' | 'parse' | 'unknown';

export class UpdateError extends Error {
  readonly kind: UpdateErrorKind;

  constructor(kind: UpdateErrorKind, message: string) {
    super(message);
    this.kind = kind;
    this.name = 'UpdateError';
  }
}

/** Trims a tag/version, drops a single leading `v`, and removes build metadata. */
export function normalizeVersion(value: string): string {
  if (typeof value !== 'string') return '';
  const cleaned = value.trim().replace(/^[vV]/, '').split('+')[0]?.trim() ?? '';
  return /[0-9]/.test(cleaned) ? cleaned : '';
}

function parseVersion(value: string): { core: number[]; pre: string } | null {
  const cleaned = normalizeVersion(value);
  if (!cleaned) return null;
  const [corePart, ...preParts] = cleaned.split('-');
  const core = corePart.split('.').map((segment) => Number(segment));
  if (core.length === 0 || core.some((segment) => Number.isNaN(segment))) return null;
  return { core, pre: preParts.join('-') };
}

/**
 * Clean semver comparison: numeric cores padded with zeros, a release outranks
 * its own prerelease, and separate prereleases compare lexically.
 */
export function isNewerVersion(latest: string, current: string): boolean {
  const next = parseVersion(latest);
  const previous = parseVersion(current);
  if (!next || !previous) return false;

  const length = Math.max(next.core.length, previous.core.length);
  for (let i = 0; i < length; i += 1) {
    const left = next.core[i] ?? 0;
    const right = previous.core[i] ?? 0;
    if (left !== right) return left > right;
  }

  if (!next.pre && previous.pre) return true;
  if (next.pre && !previous.pre) return false;
  if (next.pre === previous.pre) return false;
  return next.pre > previous.pre;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** Coerces a GitHub release payload into the shape the UI consumes. */
export function parseRelease(raw: unknown): UpdateInfo {
  const record = (raw ?? {}) as Record<string, unknown>;
  const tag = asString(record.tag_name);
  const name = asString(record.name);
  const htmlUrl = asString(record.html_url) || RELEASES_URL;
  const publishedAt = asString(record.published_at) || null;

  const assets: UpdateAsset[] = Array.isArray(record.assets)
    ? record.assets.map((asset) => {
        const item = (asset ?? {}) as Record<string, unknown>;
        const size = item.size;
        return {
          name: asString(item.name),
          url: asString(item.browser_download_url),
          size: typeof size === 'number' ? size : null
        };
      })
    : [];

  const apk = assets.find(
    (asset) => asset.name.toLowerCase().endsWith('.apk') && asset.url.length > 0
  );

  return {
    version: normalizeVersion(tag) || normalizeVersion(name) || '0.0.0',
    tag,
    name,
    notes: asString(record.body).trim(),
    publishedAt,
    htmlUrl,
    apkUrl: apk?.url ?? null,
    assets
  };
}

/** Fetches the latest published release, mapping failures onto UpdateError kinds. */
export async function fetchLatestRelease(): Promise<UpdateInfo> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new UpdateError('offline', "You're offline. Connect to the internet and try again.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    let response: Response;
    try {
      response = await fetch(LATEST_RELEASE_API, {
        headers: { Accept: 'application/vnd.github+json' },
        cache: 'no-store',
        signal: controller.signal
      });
    } catch {
      if (controller.signal.aborted) {
        throw new UpdateError('offline', 'The update check timed out. Try again.');
      }
      throw new UpdateError('offline', "Couldn't reach GitHub. Check your connection and try again.");
    }

    if (response.status === 403 || response.status === 429) {
      throw new UpdateError(
        'rate-limit',
        'GitHub is rate-limiting update checks. Try again in a little while.'
      );
    }
    if (response.status === 404) {
      throw new UpdateError('http', 'No published release was found yet.');
    }
    if (!response.ok) {
      throw new UpdateError('http', `GitHub returned HTTP ${response.status}.`);
    }

    let json: unknown;
    try {
      json = await response.json();
    } catch {
      throw new UpdateError('parse', 'GitHub returned an unexpected response.');
    }
    return parseRelease(json);
  } finally {
    clearTimeout(timeout);
  }
}

/** Fetches the latest release and reports whether it beats the installed version. */
export async function checkForUpdate(currentVersion: string): Promise<UpdateCheckOutcome> {
  const latest = await fetchLatestRelease();
  const checkedAt = new Date().toISOString();
  setLastCheckedAt(checkedAt);
  const newer = isNewerVersion(latest.version, currentVersion);
  return { update: newer ? latest : null, latestVersion: latest.version, checkedAt };
}

export function getSkippedVersion(): string {
  try {
    return localStorage.getItem(SKIPPED_VERSION_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setSkippedVersion(version: string): void {
  try {
    localStorage.setItem(SKIPPED_VERSION_KEY, version);
  } catch {
    // Non-fatal: the prompt just reappears next launch.
  }
}

export function getLastCheckedAt(): string | null {
  try {
    return localStorage.getItem(LAST_CHECKED_KEY);
  } catch {
    return null;
  }
}

export function setLastCheckedAt(iso: string): void {
  try {
    localStorage.setItem(LAST_CHECKED_KEY, iso);
  } catch {
    // Non-fatal: checks still work, they just aren't throttled across launches.
  }
}

export function isCheckDue(now = Date.now(), intervalMs = UPDATE_CHECK_INTERVAL_MS): boolean {
  const last = getLastCheckedAt();
  if (!last) return true;
  const lastMs = new Date(last).getTime();
  if (!Number.isFinite(lastMs)) return true;
  return now - lastMs >= intervalMs;
}

export function formatReleaseDate(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function describeUpdateError(err: unknown): string {
  if (err instanceof UpdateError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Could not check for updates.';
}

/** The APK when the release ships one, otherwise the release page. */
export function downloadUrlFor(update: UpdateInfo): string {
  return update.apkUrl ?? update.htmlUrl;
}

/** Opens a URL outside the app; stays on the anchor path so the WebView handles it. */
export function openExternal(url: string): void {
  const target = url.trim();
  if (!target) return;
  try {
    const anchor = document.createElement('a');
    anchor.href = target;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } catch {
    window.open(target, '_blank', 'noopener,noreferrer');
  }
}
