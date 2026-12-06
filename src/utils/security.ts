/**
 * Client-side security & input sanitization helpers.
 * Prevents XSS via javascript:/data:text/html URLs and strips control bytes.
 */

export function safeExternalUrl(rawUrl: string | undefined | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function safeImageSrc(rawSrc: string | undefined | null): string {
  if (!rawSrc || typeof rawSrc !== 'string') return '';
  const trimmed = rawSrc.trim();
  if (!trimmed) return '';

  // Allow safe local/bundled relative paths and Vite assets
  if (trimmed.startsWith('/') || trimmed.startsWith('blob:')) {
    return trimmed;
  }

  // Allow strictly raster data URIs (never data:image/svg+xml to prevent embedded script XSS)
  if (/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }

  // Allow safe HTTPS image URLs only
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }

  return '';
}

export function sanitizeTextInput(raw: string | undefined | null, maxLength = 300): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/<\s*\/?\s*script[^>]*>/gi, '')
    .replace(/javascript\s*:/gi, '')
    .trim()
    .slice(0, maxLength);
}
