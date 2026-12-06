import { Plugin, Slot } from "@opencode/plugin/gui"
import { createEffect, createSignal, onCleanup } from "solid-js"
import { Usage } from "./rpc.js"

const percent = new Intl.NumberFormat("es", { maximumFractionDigits: 1 })
const money = new Intl.NumberFormat("es", { style: "currency", currency: "USD" })
const date = new Intl.DateTimeFormat("es", { dateStyle: "short", timeStyle: "short" })

function quota(window) {
  return window ? `${percent.format(window.remaining)}%` : "—"
}

function routerLabel(router) {
  if (router?.balance != null) return `Saldo ${money.format(router.balance)}`
  if (router?.allowance != null) return `Cupo ${money.format(router.allowance)}`
  return "Saldo —"
}

function UsageIndicator(props) {
  const [usage, setUsage] = createSignal()
  const [offline, setOffline] = createSignal(false)
  createEffect(() => {
    const session = props.session
    const location = session.location
    if (!props.active || !location) return
    const server = session.server
    const api = server.client.rpc(Usage)
    const controller = new AbortController()
    let sequence = 0
    setUsage(undefined)
    setOffline(false)
    async function refresh() {
      if (document.hidden) return
      const version = ++sequence
      try {
        const data = await api.get({}, { location, signal: controller.signal })
        if (version !== sequence || controller.signal.aborted) return
        setUsage(data)
        setOffline(false)
      } catch {
        if (version === sequence && !controller.signal.aborted) setOffline(true)
      }
    }
    void refresh()
    const interval = setInterval(refresh, 60_000)
    const stop = server.data.on("credential.switched", refresh)
    document.addEventListener("visibilitychange", refresh)
    onCleanup(() => {
      controller.abort()
      clearInterval(interval)
      stop()
      document.removeEventListener("visibilitychange", refresh)
    })
  })

  const codex = () => usage()?.codex
  const router = () => usage()?.router
  const summary = () => `Codex restante: 5 h ${quota(codex()?.short)} · semana ${quota(codex()?.week)}`
  const detail = () => {
    const lines = [summary()]
    for (const [label, window] of [["5 h", codex()?.short], ["Semana", codex()?.week]]) {
      if (window?.reset) lines.push(`${label}: se reinicia el ${date.format(window.reset)}`)
    }
    if (codex()?.checked) lines.push(`Codex actualizado: ${date.format(codex().checked)}`)
    if (codex()?.note) lines.push(codex().note)
    lines.push(`OpenRouter: ${routerLabel(router())}`)
    if (router()?.checked) lines.push(`OpenRouter actualizado: ${date.format(router().checked)}`)
    if (router()?.note) lines.push(router().note)
    if (offline()) lines.push("Servidor no disponible. No se han actualizado los datos.")
    return lines.join("\n")
  }
  const warning = () => offline() || !!codex()?.note || !!router()?.note
  return (
    <span title={detail()} aria-label={detail()} style={{
      "font-family": "inherit",
      "font-size": "13px",
      "font-weight": 530,
      "line-height": "16px",
      "letter-spacing": "-0.04px",
      "font-variant-numeric": "tabular-nums",
      "white-space": "nowrap",
      color: "var(--color-v2-text-text-base, currentColor)",
      cursor: "help",
    }}>
      {props.compact ? "Cuotas" : `${summary()}  |  OR: ${routerLabel(router())}`}
      {warning() ? " ⚠" : ""}
    </span>
  )
}

export default Plugin.define({
  setup(ctx) {
    ctx.add(Slot, {
      at: "session.header",
      order: -10,
      render: (input) => <UsageIndicator session={input.session} active={input.active} compact={input.compact} />,
    })
  },
})
