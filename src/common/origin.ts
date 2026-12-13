export function parseAllowedOrigins(raw = process.env.WEB_ORIGINS): string[] {
  return (raw ?? 'http://localhost:3000')
    .split(',')
    .map((entry) => entry.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

export function isOriginAllowed(
  origin: string | undefined,
  options?: { rawAllowed?: string; nodeEnv?: string; allowVercelPreviews?: string },
): boolean {
  if (!origin) return true;
  const normalized = origin.trim().replace(/\/$/, '');
  const nodeEnv = options?.nodeEnv ?? process.env.NODE_ENV;
  if (nodeEnv !== 'production') {
    if (
      /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/i.test(
        normalized,
      )
    ) {
      return true;
    }
  }

  const allowed = parseAllowedOrigins(options?.rawAllowed);
  if (allowed.includes(normalized)) return true;

  const previews = (options?.allowVercelPreviews ?? process.env.ALLOW_VERCEL_PREVIEWS) === 'true';
  if (previews && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)) {
    return true;
  }

  return false;
}
