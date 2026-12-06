// Formatting shared by the Desktop header and the terminal sidebar.
const percent = new Intl.NumberFormat("es", { maximumFractionDigits: 0 })
const money = new Intl.NumberFormat("es", { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol" })

export const date = new Intl.DateTimeFormat("es", { dateStyle: "short", timeStyle: "short" })
export const time = new Intl.DateTimeFormat("es", { timeStyle: "short" })

export function tone(remaining) {
  if (remaining == null) return "none"
  if (remaining < 20) return "danger"
  if (remaining < 50) return "warning"
  return "success"
}

export function lowest(usage) {
  const values = [usage?.short?.remaining, usage?.week?.remaining].filter(value => value != null)
  return values.length ? Math.min(...values) : undefined
}

export function pct(value) {
  return value == null ? "—" : `${percent.format(value)}%`
}

export function until(target, now, compact = false) {
  const minutes = Math.max(0, Math.round((target - now) / 60_000))
  const sep = compact ? "" : " "
  if (minutes < 60) return `${minutes}${sep}min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return compact ? `${hours}h${minutes % 60}m` : `${hours} h ${minutes % 60} min`
  return compact ? `${Math.floor(hours / 24)}d${hours % 24}h` : `${Math.floor(hours / 24)} d ${hours % 24} h`
}

export function routerAmount(router) {
  if (router?.balance != null) return money.format(router.balance)
  if (router?.allowance != null) return money.format(router.allowance)
}

export function routerLabel(router) {
  return router?.balance == null && router?.allowance != null ? "Cupo" : "Saldo"
}
