import { getSessionCookie } from "better-auth/cookies"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Optimistic check only: it looks at whether a session cookie is present, not whether it is valid.
// The real check (database, 12 h limit, deactivated accounts) happens in pages and endpoints.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // `/` redirects on its own and `/login` has to stay reachable.
  if (pathname === "/" || pathname === "/login") return NextResponse.next()

  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url))
  }
  return NextResponse.next()
}

export const config = {
  // Not for API routes (they answer 401 as JSON), build output and files with an extension (icons, images).
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
}
