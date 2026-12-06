import type { AppRole } from "@/lib/roles"

// Where each role lands after signing in.
export function homePath(role: AppRole): string {
  return role === "ADMIN" ? "/admin/zgloszenia" : "/moje-zgloszenia"
}

export function notificationsPath(role: AppRole): string {
  return role === "ADMIN" ? "/admin/powiadomienia" : "/powiadomienia"
}
