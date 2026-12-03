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

export type Option = { id: string; name: string }

// Lists to choose from in the account form.
export type AccountFormOptions = { departments: Option[]; positions: Option[] }

// An account on its edit page.
export type AccountDetails = {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  officeNumber: string | null
  departmentId: string | null
  positionId: string | null
  role: AppRole
  isActive: boolean
  // Tickets this administrator started and has not closed. They block deactivation and a role change.
  openTickets: number
}
