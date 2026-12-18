import { Plugin } from "@opencode/plugin"
import { Usage } from "./rpc.js"
import { readLocalLimits } from "./codex-local.js"
import { readClaudeLogin } from "./claude-local.js"

const fiveMinutes = 300_000

async function request(url, token, headers = {}) {
  const response = await fetch(url, {
    headers: { authorization: `Bearer ${token}`, ...headers },
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`)
    error.status = response.status
    throw error
  }
  return response.json()
}

async function codexUsage(credential, executable) {
  if (credential?.type !== "oauth") return { note: "Conecta tu suscripción de ChatGPT." }
  let windows
  if (credential.methodID === "chatgpt-token-sharing") {
    const local = await readLocalLimits(credential.metadata?.email, executable)
    if (local.note) return { note: local.note }
    windows = local.windows
  } else {
    const account = credential.metadata?.accountID
    const data = await request("https://chatgpt.com/backend-api/wham/usage", credential.access,
      account ? { "ChatGPT-Account-ID": account } : {})
    windows = [data.rate_limit?.primary_window, data.rate_limit?.secondary_window]
  }
  const result = {}
  for (const window of windows) {
    if (!Number.isFinite(window?.used_percent) || window.used_percent < 0 || window.used_percent > 100) continue
    const period = { remaining: 100 - window.used_percent }
    if (Number.isFinite(window.reset_at)) period.reset = window.reset_at * 1000
    if (window.limit_window_seconds === 18000) result.short = period
    if (window.limit_window_seconds === 604800) result.week = period
  }
  if (!result.short && !result.week) throw new Error("Ventanas desconocidas")
  return result
}

function claudeWindow(window) {
  if (!Number.isFinite(window?.utilization)) return
  const period = { remaining: Math.min(100, Math.max(0, 100 - window.utilization)) }
  const reset = Date.parse(window.resets_at)
  if (Number.isFinite(reset)) period.reset = reset
  return period
}

async function claudeUsage(credential) {
  if (!credential) return { note: "Conecta Claude en OpenCode." }
  const login = await readClaudeLogin()
  const plan = typeof login.plan === "string" ? { plan: login.plan } : {}
  if (!login.token) return { ...plan, note: login.note }
  let data
  try {
    data = await request("https://api.anthropic.com/api/oauth/usage", login.token,
      { "anthropic-beta": "oauth-2025-04-20" })
  } catch (error) {
    if (error.status !== 401) throw error
    return { ...plan, note: "Claude rechazó la sesión. Abre Claude Code para renovarla." }
  }
  const result = { ...plan }
  const short = claudeWindow(data?.five_hour)
  const week = claudeWindow(data?.seven_day)
  if (short) result.short = short
  if (week) result.week = week
  if (!short && !week) throw new Error("Ventanas desconocidas")
  return result
}

async function routerUsage(credential) {
  const managementKey = process.env.OPENROUTER_MANAGEMENT_KEY
  const key = credential?.type === "key" ? credential.key : undefined
  if (!managementKey && !key) return { note: "Conecta OpenRouter." }
  try {
    const { data } = await request("https://openrouter.ai/api/v1/credits", managementKey || key)
    if (!Number.isFinite(data?.total_credits) || !Number.isFinite(data.total_usage)) {
      throw new Error("Créditos desconocidos")
    }
    return { balance: data.total_credits - data.total_usage }
  } catch (error) {
    if (![401, 403].includes(error.status)) throw error
  }
  const note = managementKey
    ? "OpenRouter rechazó la clave de gestión para consultar el saldo."
    : "Para consultar el saldo de la cuenta, configura OPENROUTER_MANAGEMENT_KEY en el servidor."
  if (!key) return { note }
  const { data } = await request("https://openrouter.ai/api/v1/key", key)
  return Number.isFinite(data?.limit_remaining) ? { allowance: data.limit_remaining, note } : { note }
}

// Each reader keeps only the currently selected connection. Multiple windows share a request.
function reader(ctx, integration, load) {
  let current
  return async () => {
    const connection = await ctx.integration.connection.active(integration)
    const id = JSON.stringify(connection ?? null)
    if (current?.id !== id) current = { id, until: 0 }
    const entry = current
    if (entry.pending) return entry.pending
    if (Date.now() < entry.until) return entry.value
    entry.pending = (async () => {
      try {
        const credential = connection && await ctx.integration.connection.resolve(connection)
        entry.value = { ...await load(credential), checked: Date.now() }
        entry.until = Date.now() + fiveMinutes
      } catch (error) {
        const reason = error.status ? `HTTP ${error.status}` : "sin respuesta válida"
        entry.value = { ...entry.value, note: `No se pudo actualizar (${reason}).` }
        entry.until = Date.now() + (error.status === 429 ? 2 * fiveMinutes : 60_000)
      }
      return entry.value
    })()
    try { return await entry.pending } finally { entry.pending = undefined }
  }
}

export default Plugin.define({
  id: "local-usage-indicator",
  async setup(ctx) {
    const codex = reader(ctx, "openai", credential => codexUsage(credential, ctx.options.codexPath ?? "codex"))
    const claude = reader(ctx, "claude-agent", claudeUsage)
    const router = reader(ctx, "openrouter", routerUsage)
    const unavailable = () => ({ note: "No se pudo leer la conexión activa." })
    await ctx.rpc.register(Usage, {
      async get() {
        const [a, b, c] = await Promise.all([
          codex().catch(unavailable),
          claude().catch(unavailable),
          router().catch(unavailable),
        ])
        return { codex: a, claude: b, router: c }
      },
    })
  },
})
