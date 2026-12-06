import { Plugin, Slot, Style } from "@opencode/plugin/gui"
import { For, Show, createEffect, createSignal, onCleanup } from "solid-js"
import { Usage } from "./rpc.js"
import { date, lowest, pct, routerAmount, routerLabel, time, tone, until } from "./format.js"
import css from "./styles.css?inline"
import openai from "./icons/openai.svg?raw"
import claude from "./icons/claude.svg?raw"
import openrouter from "./icons/openrouter.svg?raw"

function Bar(props) {
  const width = () => `${Math.min(100, Math.max(0, props.value ?? 0))}%`
  return (
    <span class={`oui-bar ${props.wide ? "oui-bar-wide" : ""}`} data-tone={tone(props.value)}>
      <span class="oui-fill" style={{ width: width() }} />
    </span>
  )
}

function QuotaPill(props) {
  const min = () => lowest(props.usage)
  return (
    <span class="oui-pill" data-tone={props.usage?.note ? "warning" : "none"}>
      <props.ui.Icon name={props.icon} size="small" class="oui-icon" />
      <Show when={!props.compact} fallback={<span class="oui-dot" data-tone={tone(min())} />}>
        <span class="oui-stack">
          <Bar value={props.usage?.short?.remaining} />
          <Bar value={props.usage?.week?.remaining} />
        </span>
        <span class="oui-value" data-tone={tone(min())}>{pct(min())}</span>
      </Show>
    </span>
  )
}

function RouterPill(props) {
  const amount = () => routerAmount(props.usage)
  return (
    <span class="oui-pill" data-tone={props.usage?.note ? "warning" : "none"}>
      <props.ui.Icon name={props.icon} size="small" class="oui-icon" />
      <Show when={!props.compact}>
        <span class="oui-value">{amount() ?? "—"}</span>
      </Show>
    </span>
  )
}

function Status(props) {
  return (
    <>
      <Show when={props.usage?.checked}>
        <div class="oui-muted">Actualizado a las {time.format(props.usage.checked)}</div>
      </Show>
      <Show when={props.usage?.note}>
        <div class="oui-note">{props.usage.note}</div>
      </Show>
    </>
  )
}

function QuotaSection(props) {
  const rows = () => [["5 h", props.usage?.short], ["Semana", props.usage?.week]]
  return (
    <div class="oui-section">
      <div class="oui-title">
        <props.ui.Icon name={props.icon} size="small" />
        <span>{props.name}</span>
        <Show when={props.usage?.plan}><span class="oui-plan">{props.usage.plan}</span></Show>
      </div>
      <For each={rows()}>
        {([label, window]) => (
          <div class="oui-row">
            <span class="oui-label">{label}</span>
            <Bar value={window?.remaining} wide />
            <span class="oui-value" data-tone={tone(window?.remaining)}>{pct(window?.remaining)}</span>
            <span class="oui-reset" title={window?.reset ? date.format(window.reset) : undefined}>
              {window?.reset ? `reinicio en ${until(window.reset, props.now)}` : ""}
            </span>
          </div>
        )}
      </For>
      <Status usage={props.usage} />
    </div>
  )
}

function RouterSection(props) {
  return (
    <div class="oui-section">
      <div class="oui-title">
        <props.ui.Icon name={props.icon} size="small" />
        <span>OpenRouter</span>
      </div>
      <div class="oui-row">
        <span class="oui-label">{routerLabel(props.usage)}</span>
        <span class="oui-amount">{routerAmount(props.usage) ?? "—"}</span>
      </div>
      <Status usage={props.usage} />
    </div>
  )
}

function summary(usage, offline) {
  const quota = (name, data) => `${name}: 5 h ${pct(data?.short?.remaining)}, semana ${pct(data?.week?.remaining)}`
  const parts = [
    quota("Codex", usage?.codex),
    quota("Claude", usage?.claude),
    `OpenRouter: ${routerAmount(usage?.router) ?? "sin saldo"}`,
  ]
  if (offline) parts.push("servidor no disponible")
  return `Cuotas restantes. ${parts.join(". ")}.`
}

function UsageIndicator(props) {
  const [usage, setUsage] = createSignal()
  const [offline, setOffline] = createSignal(false)
  const [now, setNow] = createSignal(Date.now())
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
      setNow(Date.now())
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

  const { ui, icons } = props.ctx
  const card = (
    <div class="oui-card">
      <QuotaSection ui={ui} icon={icons.openai} name="ChatGPT / Codex" usage={usage()?.codex} now={now()} />
      <QuotaSection ui={ui} icon={icons.claude} name="Claude" usage={usage()?.claude} now={now()} />
      <RouterSection ui={ui} icon={icons.openrouter} usage={usage()?.router} />
      <Show when={offline()}>
        <div class="oui-note">Servidor no disponible. No se han actualizado los datos.</div>
      </Show>
    </div>
  )
  return (
    <ui.Tooltip value={card} placement="bottom">
      <span class="oui-root" classList={{ "oui-offline": offline() }} tabindex="0" role="status"
        aria-label={summary(usage(), offline())}>
        <QuotaPill ui={ui} icon={icons.openai} usage={usage()?.codex} compact={props.compact} />
        <QuotaPill ui={ui} icon={icons.claude} usage={usage()?.claude} compact={props.compact} />
        <RouterPill ui={ui} icon={icons.openrouter} usage={usage()?.router} compact={props.compact} />
      </span>
    </ui.Tooltip>
  )
}

export default Plugin.define({
  icons: { openai, claude, openrouter },
  setup(ctx) {
    ctx.add(Style, css)
    ctx.add(Slot, {
      at: "session.header",
      order: -10,
      render: (input) => <UsageIndicator ctx={ctx} session={input.session} active={input.active} compact={input.compact} />,
    })
  },
})
