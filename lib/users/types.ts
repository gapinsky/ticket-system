import type { AppRole } from "@/lib/roles"

// A row of the account list. Never holds anything about the password.
export type AccountListItem = {
  id: string
  name: string
  email: string
  positionName: string | null
  departmentName: string | null
  role: AppRole
  isActive: boolean
}
