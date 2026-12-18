const plugin = require("@opencode/plugin")
const ui = require("@opencode/ui")
const format = require("./format")

const RPC_ID = "local-usage-indicator"
const REFRESH_SECONDS = 60
const RETRY_SECONDS = 15
const BAR_WIDTH = 10
const EIGHTHS = ["", "▏", "▎", "▍", "▌", "▋", "▊", "▉"]

const PROVIDERS = [
  { key: "codex", icon: "openai", name: "Codex" },
  { key: "claude", icon: "claude", name: "Claude" },
]

const ROW = Object.freeze({ align: "center", gap: 6 })
const HEAD_TEXT = Object.freeze({ size: 13, weight: "medium", color: "text-base", noWrap: true })
const MUTED_TEXT = Object.freeze({ size: 12, color: "text-weak" })
const WARN_TEXT = Object.freeze({ size: 12, color: "status-warning" })
const BAR_TEXT = Object.freeze({ size: 12, noWrap: true })

function ink(remaining) {
  const level = format.tone(remaining)
  if (level === "danger") return "status-danger"
  if (level === "warning") return "status-warning"
  if (level === "success") return "status-success"
  return "text-weak"
}

function providerInk(data) {
  if (data?.note) return "status-warning"
  return ink(format.lowest(data))
}

// Barra de bloques con precisión de un octavo de celda.
function blocks(value) {
  const cells = (Math.min(100, Math.max(0, value ?? 0)) / 100) * BAR_WIDTH
  let full = Math.floor(cells)
  let part = EIGHTHS[Math.round((cells - full) * 8)] ?? ""
  if (Math.round((cells - full) * 8) === 8) {
    full += 1
    part = ""
  }
  if (value > 0 && full === 0 && !part) part = "▏"
  const filled = "█".repeat(full) + part
  return { filled, empty: "░".repeat(Math.max(0, BAR_WIDTH - [...filled].length)) }
}

function barRow(label, window, now, i18n) {
  const value = window?.remaining
  const bar = blocks(value)
  const color = ink(value)
  return ui.row({ key: `bar-${label}`, align: "center", gap: 5 }, [
    ui.text(label, { ...MUTED_TEXT, w: 46 }),
    ui.row({ key: "blocks", gap: 0, align: "center" }, [
      ui.text(bar.filled, { ...BAR_TEXT, color }),
      ui.text(bar.empty, { ...BAR_TEXT, color: "text-weaker" }),
    ]),
    ui.text(format.pct(value, i18n), { ...HEAD_TEXT, size: 12, tabular: true, w: 44, textAlign: "end" }),
    ui.text(window?.reset ? `reinicia en ${format.until(window.reset, now)}` : "", {
      ...MUTED_TEXT,
      color: "text-weaker",
    }),
  ])
}

function providerCard(provider, data, now, i18n) {
  const heading = ui.row({ key: "heading", ...ROW, gap: 5 }, [
    ui.icon(provider.icon, { size: 15, color: providerInk(data) }),
    ui.text(provider.name, HEAD_TEXT),
    data?.plan ? ui.text(`· ${data.plan}`, MUTED_TEXT) : null,
  ].filter(Boolean))
  const rows = [heading]
  if (data?.short) rows.push(barRow("5 h", data.short, now, i18n))
  if (data?.week) rows.push(barRow("Semana", data.week, now, i18n))
  if (data?.note) rows.push(ui.text(data.note, WARN_TEXT))
  return ui.col({ key: provider.key, gap: 4 }, rows)
}

function routerCard(router, now, i18n) {
  const amount = format.routerAmount(router, i18n)
  const heading = ui.row({ key: "heading", ...ROW, gap: 5 }, [
    ui.icon("openrouter", { size: 15, color: router?.note ? "status-warning" : "text-base" }),
    ui.text("OpenRouter", HEAD_TEXT),
    ui.text(`· ${format.routerLabel(router)}`, MUTED_TEXT),
  ])
  const rows = [heading]
  rows.push(ui.text(amount ?? "Sin dato", { ...HEAD_TEXT, tabular: true }))
  if (router?.note) rows.push(ui.text(router.note, WARN_TEXT))
  return ui.col({ key: "router", gap: 4 }, rows)
}

function trigger(state, compact, i18n, onHover) {
  const usage = state.usage
  const groups = []
  for (const provider of PROVIDERS) {
    const data = usage?.[provider.key]
    const value = format.lowest(data)
    const color = providerInk(data)
    if (compact) {
      groups.push(ui.icon(provider.icon, { key: provider.key, size: 14, color }))
    } else {
      groups.push(ui.row({ key: provider.key, ...ROW, gap: 3 }, [
        ui.icon(provider.icon, { size: 14, color }),
        ui.text(format.pct(value, i18n), {
          ...HEAD_TEXT,
          tabular: true,
          color: data?.note && value == null ? "status-warning" : "text-base",
        }),
      ]))
    }
  }
  const router = usage?.router
  const amount = format.routerAmount(router, i18n)
  const routerColor = router?.note ? "status-warning" : "text-base"
  if (compact) {
    groups.push(ui.icon("openrouter", { key: "router", size: 14, color: routerColor }))
  } else {
    groups.push(ui.row({ key: "router", ...ROW, gap: 3 }, [
      ui.icon("openrouter", { size: 14, color: routerColor }),
      ui.text(amount ?? "—", {
        ...HEAD_TEXT,
        tabular: true,
        color: router?.note && amount == null ? "status-warning" : "text-base",
      }),
    ]))
  }
  return ui.row({
    key: "usage-trigger",
    onHover,
    gap: 8,
    align: "center",
    cursor: "pointer",
    label: "Cuotas de Codex y Claude, y saldo de OpenRouter",
  }, groups)
}

function details(state, now, i18n) {
  const rows = []
  const usage = state.usage
  if (usage) {
    for (const provider of PROVIDERS) rows.push(providerCard(provider, usage[provider.key], now, i18n))
    rows.push(routerCard(usage.router, now, i18n))
  }
  const checked = Math.max(
    usage?.codex?.checked ?? 0,
    usage?.claude?.checked ?? 0,
    usage?.router?.checked ?? 0,
  )
  if (state.offline) {
    rows.push(ui.text("Servidor no disponible.", WARN_TEXT))
  } else if (checked) {
    rows.push(ui.text(`Actualizado ${i18n.Date(checked, "time")}`, { size: 12, color: "text-weaker" }))
  } else {
    rows.push(ui.text("Consultando cuotas…", MUTED_TEXT))
  }
  return ui.col({ gap: 10, w: 320 }, rows)
}

function header(state, compact, i18n, open, onHover) {
  return ui.tooltip({ key: "usage-details", open, side: "bottom", align: "end", gap: 8 }, [
    trigger(state, compact, i18n, onHover),
    details(state, Date.now(), i18n),
  ])
}

module.exports = plugin.defineWindow((ctx) => {
  const Server = ctx.GetService("Server")
  const I18n = ctx.GetService("I18n")
  const changed = ctx.CreateSignal()
  let hoveredSession
  let state = { loading: true, offline: false, usage: undefined }
  let disposed = false
  let running = false
  let timer

  async function refresh() {
    if (disposed) return
    if (timer) {
      task.cancel(timer)
      timer = undefined
    }
    if (running) return
    running = true
    try {
      const response = await Server.RpcAsync(RPC_ID, "get", {})
      const output = response?.json?.output ?? response?.json?.data?.output
      if (!response?.ok || !output) throw new Error("Respuesta no válida")
      state = { loading: false, offline: false, usage: output }
    } catch {
      if (!disposed) state = { ...state, loading: false, offline: true }
    } finally {
      running = false
      if (!disposed) {
        changed.Fire()
        timer = task.delay(state.offline ? RETRY_SECONDS : REFRESH_SECONDS, () => {
          timer = undefined
          refresh()
        })
      }
    }
  }

  task.spawn(refresh)
  Server.OnEvent("credential.").Connect(() => task.spawn(refresh))
  Server.Connected.Connect((connected) => {
    if (disposed) return
    if (!connected) {
      state = { ...state, offline: true }
      changed.Fire()
      return
    }
    task.spawn(refresh)
  })
  ctx.Disposing.Connect(() => {
    disposed = true
    if (timer) task.cancel(timer)
  })

  ctx.AddSlot({
    id: "usage",
    at: "session.header",
    render(view, props) {
      const session = props.sessionId ?? "current"
      if (props.active === false) {
        if (hoveredSession === session) hoveredSession = undefined
        return null
      }
      const compact = props.compact === true ? "compact" : "full"
      const open = hoveredSession === session
      return view.Memo("usage-header", `${changed.Version()}:${session}:${compact}:${open}`, () => {
        const onHover = view.Handler((event) => {
          if (disposed || !event.entered && hoveredSession !== session) return
          hoveredSession = event.entered ? session : undefined
          changed.Fire()
        })
        return header(state, props.compact === true, I18n, open, onHover)
      })
    },
  })
})
