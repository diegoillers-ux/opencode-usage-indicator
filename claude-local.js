import { readFile } from "node:fs/promises"
import { homedir } from "node:os"
import { join } from "node:path"

const plans = { pro: "Pro", max: "Max", team: "Team", enterprise: "Enterprise", free: "Free" }

// Claude Code owns this login and rotates its refresh token, so the plugin only reads the access token.
export async function readClaudeLogin() {
  const directory = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude")
  let login
  try {
    login = JSON.parse(await readFile(join(directory, ".credentials.json"), "utf8")).claudeAiOauth
  } catch {
    return { note: "No se encontró la sesión de Claude Code en este equipo." }
  }
  if (!login?.accessToken) return { note: "Inicia sesión en Claude Code con tu suscripción." }
  const plan = plans[login.subscriptionType] ?? login.subscriptionType
  if (Number.isFinite(login.expiresAt) && login.expiresAt <= Date.now()) {
    return { plan, note: "La sesión de Claude Code caducó. Abre Claude Code para renovarla." }
  }
  return { token: login.accessToken, plan }
}
