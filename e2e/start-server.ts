// Started by Playwright: a fresh database, migrations, seed, production build and the server.
import { execFileSync, spawn } from "node:child_process"
import { cpSync } from "node:fs"
import { setTimeout as sleep } from "node:timers/promises"

import { DB_CONTAINER, PORT, dockerRunArgs, serverEnv } from "./env"

const env = { ...process.env, ...serverEnv }
const run = (command: string, args: string[]) => execFileSync(command, args, { env, stdio: "inherit" })

async function main() {
  execFileSync("docker", ["rm", "-fv", DB_CONTAINER], { stdio: "ignore" })
  run("docker", dockerRunArgs)

  // Over TCP: the first start of the image also listens on the local socket before it is ready.
  for (let attempt = 0; ; attempt++) {
    try {
      execFileSync("docker", ["exec", DB_CONTAINER, "pg_isready", "-q", "-h", "127.0.0.1", "-U", "postgres"])
      break
    } catch (error) {
      if (attempt > 120) throw error
      await sleep(500)
    }
  }

  run("npx", ["prisma", "migrate", "deploy"])
  run("npx", ["prisma", "db", "seed"])
  run("npx", ["next", "build"])

  // The server that gets deployed (output: "standalone"); it expects the static files next to it.
  cpSync(".next/static", ".next/standalone/.next/static", { recursive: true })
  const server = spawn("node", [".next/standalone/server.js"], {
    env: { ...env, NODE_ENV: "production", HOSTNAME: "localhost", PORT: String(PORT) },
    stdio: "inherit",
  })
  server.on("exit", (code) => process.exit(code ?? 0))
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
