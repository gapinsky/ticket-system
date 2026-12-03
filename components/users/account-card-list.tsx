import Link from "next/link"

import { UserAvatar } from "@/components/shared/user-avatar"
import { AccountStatusBadge } from "@/components/users/account-status-badge"
import { RoleBadge } from "@/components/users/role-badge"
import type { AccountListItem } from "@/lib/users/types"

// The account list on a phone: the whole card opens the account. AccountTable is the computer version.
export function AccountCardList({ accounts }: { accounts: AccountListItem[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {accounts.map((account) => (
        <li key={account.id}>
          <Link
            href={`/admin/konta/${account.id}`}
            className="flex items-center gap-3 rounded-xl border bg-card p-3.5 active:bg-accent"
          >
            <UserAvatar name={account.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{account.name}</p>
              <p className="truncate text-xs text-muted-foreground">{account.email}</p>
              <p className="text-xs text-muted-foreground">
                {[account.positionName, account.departmentName].filter(Boolean).join(" · ") || "—"}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <RoleBadge role={account.role} />
              <AccountStatusBadge isActive={account.isActive} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
