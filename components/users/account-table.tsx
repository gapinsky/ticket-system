import Link from "next/link"

import { UserAvatar } from "@/components/shared/user-avatar"
import { buttonVariants } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AccountStatusBadge } from "@/components/users/account-status-badge"
import { RoleBadge } from "@/components/users/role-badge"
import type { AccountListItem } from "@/lib/users/types"

// The account list on a computer. AccountCardList shows the same data on a phone.
export function AccountTable({ accounts }: { accounts: AccountListItem[] }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="text-xs text-muted-foreground">
            <TableHead className="pl-4">Imię i nazwisko</TableHead>
            <TableHead>E-mail</TableHead>
            <TableHead>Stanowisko</TableHead>
            <TableHead>Dział</TableHead>
            <TableHead>Rola</TableHead>
            <TableHead>Status konta</TableHead>
            <TableHead className="pr-4">Akcja</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {accounts.map((account) => (
            <TableRow key={account.id}>
              <TableCell className="pl-4">
                <div className="flex items-center gap-2.5">
                  <UserAvatar name={account.name} size="sm" />
                  <span className="font-medium">{account.name}</span>
                </div>
              </TableCell>
              <TableCell>{account.email}</TableCell>
              <TableCell>{account.positionName ?? "—"}</TableCell>
              <TableCell>{account.departmentName ?? "—"}</TableCell>
              <TableCell>
                <RoleBadge role={account.role} />
              </TableCell>
              <TableCell>
                <AccountStatusBadge isActive={account.isActive} />
              </TableCell>
              <TableCell className="pr-4">
                <Link
                  href={`/admin/konta/${account.id}`}
                  aria-label={`Edytuj konto: ${account.name}`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Edytuj
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
