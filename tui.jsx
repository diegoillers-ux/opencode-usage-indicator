import { Plugin } from "@opencode/plugin/tui"
import { For, Show, createSignal, onCleanup } from "solid-js"
import { Usage } from "./rpc.js"
import { lowest, pct, routerAmount, routerLabel, time, tone, until } from "./format.js"

const barWidth = 10
const eighths = ["", "▏", "▎", "▍", "▌", "▋", "▊", "▉"]
const providers = [
  { key: "codex", glyph: "◎", name: "ChatGPT" },
  { key: "claude", glyph: "✻", name: "Claude" },
]

// A bar of block characters with eighth-cell precision, so 3% still shows a sliver.
function blocks(value) {
  const cells = Math.min(100, Math.max(0, value ?? 0)) / 100 * barWidth
  let full = Math.floor(cells)
  let part = eighths[Math.round((cells - full) * 8)] ?? ""
  if (Math.round((cells - full) * 8) === 8) { full += 1; part = "" }
  if (value > 0 && full === 0 && !part) part = "▏"
  const filled = "█".repeat(full) + part
  return { filled, empty: "░".repeat(Math.max(0, barWidth - [...filled].length)) }
}

function UsageSidebar(props) {
  const theme = () => props.context.theme
  const [view, setView] = props.context.storage.store("view", { initial: { open: true } })
  const toggle = () => setView((draft) => { draft.open = !draft.open })
    .catch((error) => console.error("Failed to persist usage sidebar state", error))
  const [usage, setUsage] = createSignal()
  const [offline, setOffline] = createSignal(false)
  const [now, setNow] = createSignal(Date.now())
  let sequence = 0
  const controller = new AbortController()

  const location = () => {
    const data = props.context.data
    return data.session.get(props.sessionID)?.location ?? props.context.location ?? data.location.default()
  }
  async function refresh() {
    setNow(Date.now())
    const version = ++sequence
    try {
      const data = await props.context.client.rpc(Usage).get({}, { location: location(), signal: controller.signal })
      if (version !== sequence || controller.signal.aborted) return
      setUsage(data)
      setOffline(false)
    } catch {
      if (version === sequence && !controller.signal.aborted) setOffline(true)
    }
  }
  void refresh()
  const interval = setInterval(refresh, 60_000)
  const stop = props.context.data.on("credential.switched", () => void refresh())
  onCleanup(() => {
    controller.abort()
    clearInterval(interval)
    stop()
  })

  const color = (value) => {
    const feedback = theme().text.feedback
    const level = tone(value)
    if (level === "danger") return feedback.error.base
    if (level === "warning") return feedback.warning.base
    if (level === "success") return feedback.success.base
    return theme().text.muted
  }

  function Row(row) {
    const bar = () => blocks(row.window?.remaining)
    return (
      <text fg={theme().text.muted} wrapMode="none">
        {row.label.padEnd(7)}
        <span style={{ fg: color(row.window?.remaining) }}>{bar().filled}</span>
        <span style={{ fg: theme().text.muted }}>{bar().empty}</span>
        <span style={{ fg: color(row.window?.remaining) }}>{` ${pct(row.window?.remaining).padStart(4)}`}</span>
        {row.window?.reset ? `  ${until(row.window.reset, now(), true)}` : ""}
      </text>
    )
  }

  return (
    <box>
      <box flexDirection="row" gap={1} onMouseDown={toggle}>
        <text fg={theme().text.base}>{view.open ? "▼" : "▶"}</text>
        <text fg={theme().text.base} wrapMode="none">
          <b>Cuotas</b>
          <Show when={!view.open}>
            <For each={providers}>
              {(provider) => (
                <span style={{ fg: color(lowest(usage()?.[provider.key])) }}>
                  {`  ${provider.glyph} ${pct(lowest(usage()?.[provider.key]))}`}
                </span>
              )}
            </For>
            <span style={{ fg: theme().text.muted }}>{`  ⌬ ${routerAmount(usage()?.router) ?? "—"}`}</span>
          </Show>
        </text>
      </box>
      <Show when={view.open}>
      <For each={providers}>
        {(provider) => {
          const data = () => usage()?.[provider.key]
          return (
            <box>
              <text fg={theme().text.base} wrapMode="none">
                <span style={{ fg: data()?.note ? theme().text.feedback.warning.base : color(lowest(data())) }}>{provider.glyph} </span>
                {provider.name}
                <Show when={data()?.plan}><span style={{ fg: theme().text.muted }}>{` · ${data().plan}`}</span></Show>
              </text>
              <Row label="5 h" window={data()?.short} />
              <Row label="Semana" window={data()?.week} />
              <Show when={data()?.note}>
                <text fg={theme().text.feedback.warning.base}>{data().note}</text>
              </Show>
            </box>
          )
        }}
      </For>
      <text fg={theme().text.base} wrapMode="none">
        <span style={{ fg: usage()?.router?.note ? theme().text.feedback.warning.base : theme().text.muted }}>⌬ </span>
        {"OpenRouter "}
        <span style={{ fg: theme().text.muted }}>{`${routerLabel(usage()?.router)} `}</span>
        {routerAmount(usage()?.router) ?? "—"}
      </text>
      <Show when={usage()?.router?.note}>
        <text fg={theme().text.feedback.warning.base}>{usage().router.note}</text>
      </Show>
      <Show when={offline()} fallback={
        <Show when={usage()?.claude?.checked ?? usage()?.codex?.checked}>
          {(checked) => <text fg={theme().text.muted}>{`Actualizado ${time.format(checked())}`}</text>}
        </Show>
      }>
        <text fg={theme().text.feedback.warning.base}>Servidor no disponible.</text>
      </Show>
      </Show>
    </box>
  )
}

export default Plugin.define({
  id: "local-usage-indicator.tui",
  setup(context) {
    return context.ui.slot({
      append: "sidebar.content",
      render: (input) => <UsageSidebar context={context} sessionID={input.sessionID} />,
    })
  },
})
