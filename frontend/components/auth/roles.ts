import { Menu, Shield, User, type LucideIcon } from "lucide-react"

export type Role = {
  name: string
  description: string
  icon: LucideIcon
}

export const roles: Role[] = [
  { name: "Użytkownik", description: "Zgłasza problem i śledzi jego realizację", icon: User },
  { name: "Agent", description: "Pobiera zgłoszenie wskazane przez algorytm", icon: Menu },
  { name: "Administrator", description: "Zarządza kontami i nadzoruje kolejkę", icon: Shield },
]
