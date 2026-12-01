import { Shield, User, type LucideIcon } from "lucide-react";

export type Role = {
  name: string;
  description: string;
  icon: LucideIcon;
};

export const roles: Role[] = [
  {
    name: "Pracownik",
    description: "Zgłasza problem i śledzi jego realizację",
    icon: User,
  },
  {
    name: "Administrator",
    description: "Pobiera zgłoszenie wskazane przez algorytm",
    icon: Shield,
  },
];
