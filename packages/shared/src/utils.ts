/** Time as `m:ss`, or `h:mm:ss` for long projects. */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** Human timestamp for draft lists and save status. */
export function formatRelativeTime(timestamp: number, now: number = Date.now()): string {
  const delta = Math.max(0, now - timestamp);
  const minute = 60_000;
  const hour = 3_600_000;
  const day = 86_400_000;

  if (delta < 45_000) return 'just now';
  if (delta < hour) return `${Math.round(delta / minute)} min ago`;
  if (delta < day) return `${Math.round(delta / hour)} hr ago`;
  if (delta < 2 * day) return 'yesterday';
  if (delta < 7 * day) return `${Math.round(delta / day)} days ago`;

  return new Date(timestamp).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

/** Indian mobile numbers: 10 digits starting 6–9. */
export function isValidPhoneIN(value: string): boolean {
  return /^[6-9]\d{9}$/.test(value.replace(/\D/g, ''));
}

export function isValidPassword(value: string): boolean {
  return value.length >= 6;
}

/** Initials for avatar placeholders: "Keshav Rao" → "KR". */
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}
