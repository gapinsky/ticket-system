// CSRF PROTECTION OF OUR OWN ENDPOINTS (BetterAuth checks only its routes)
// A request that changes something must come from our own pages.
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"])

export function isAllowedOrigin(request: Request): boolean {
  if (SAFE_METHODS.has(request.method)) return true

  const expected = new URL(process.env.BETTER_AUTH_URL ?? request.url).origin
  return request.headers.get("origin") === expected
}
