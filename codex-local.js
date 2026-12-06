import { spawn } from "node:child_process"
import { homedir } from "node:os"
import { createInterface } from "node:readline"

// Ask the official client for its own account snapshot; it owns its authentication.
export async function readLocalLimits(expectedEmail, executable) {
  if (!expectedEmail) return { note: "OpenCode no identifica la cuenta de ChatGPT." }
  const child = spawn(executable, ["app-server", "--stdio"], {
    cwd: homedir(),
    stdio: ["pipe", "pipe", "ignore"],
  })
  const lines = createInterface({ input: child.stdout })
  const replies = lines[Symbol.asyncIterator]()
  let failure
  child.on("error", (error) => { failure = error; lines.close() })
  child.stdin.on("error", () => lines.close())
  const timer = setTimeout(() => child.kill("SIGKILL"), 15_000)
  function send(message) {
    child.stdin.write(JSON.stringify(message) + "\n")
  }
  async function call(id, method, params) {
    send({ id, method, params })
    for (;;) {
      const { value, done } = await replies.next()
      if (done) throw failure ?? new Error("Codex no respondió")
      const reply = JSON.parse(value)
      if (reply.id !== id) continue
      if (reply.error) throw new Error("Codex rechazó la consulta")
      return reply.result
    }
  }
  try {
    await call(1, "initialize", { clientInfo: { name: "usage_indicator", version: "1" } })
    send({ method: "initialized" })
    const { account } = await call(2, "account/read", { refreshToken: false })
    if (!account?.email || account.email.toLowerCase() !== expectedEmail.toLowerCase()) {
      return { note: "Codex CLI debe estar conectado con la misma cuenta de ChatGPT que OpenCode." }
    }
    const { rateLimits } = await call(3, "account/rateLimits/read", {})
    return { windows: [rateLimits?.primary, rateLimits?.secondary].filter(Boolean).map(window => ({
      used_percent: window.usedPercent,
      limit_window_seconds: window.windowDurationMins * 60,
      reset_at: window.resetsAt,
    })) }
  } finally {
    clearTimeout(timer)
    lines.close()
    child.stdin.destroy()
    child.kill()
  }
}
