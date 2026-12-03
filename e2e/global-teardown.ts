import { execFileSync } from "node:child_process"

import { DB_CONTAINER } from "./env"

export default function globalTeardown() {
  execFileSync("docker", ["rm", "-fv", DB_CONTAINER], { stdio: "ignore" })
}
