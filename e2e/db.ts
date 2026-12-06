import { execFileSync } from "node:child_process"

import { DB_CONTAINER } from "./env"

// Direct access to the throwaway database, for what the application does not offer:
// preparing a state (an old session, many tickets) and checking what was saved.
export function sql(query: string): string {
  return execFileSync(
    "docker",
    ["exec", "-i", DB_CONTAINER, "psql", "-qtA", "-U", "postgres", "-d", "ticket_e2e", "-v", "ON_ERROR_STOP=1"],
    { input: query },
  )
    .toString()
    .trim()
}
