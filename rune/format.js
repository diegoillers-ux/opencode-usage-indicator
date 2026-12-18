// Formato compartido por la cabecera Psychoscript (CommonJS, sin Intl: el motor no lo expone).
function tone(remaining) {
  if (remaining == null) return "none"
  if (remaining < 20) return "danger"
  if (remaining < 50) return "warning"
  return "success"
}

function lowest(usage) {
  const values = [usage?.short?.remaining, usage?.week?.remaining].filter((value) => value != null)
  return values.length ? Math.min(...values) : undefined
}

function pct(value, i18n) {
  if (value == null) return "—"
  return i18n.Number(value / 100, { style: "percent", maxFraction: 0 })
}

function until(target, now = Date.now()) {
  const minutes = Math.max(0, Math.round((target - now) / 60_000))
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ${minutes % 60} min`
  return `${Math.floor(hours / 24)} d ${hours % 24} h`
}

function routerAmount(router, i18n) {
  const value = router?.balance ?? router?.allowance
  if (value == null) return undefined
  return i18n.Number(value, { style: "currency", currency: "USD", maxFraction: 2, localePattern: true })
}

function routerLabel(router) {
  return router?.balance == null && router?.allowance != null ? "Cupo" : "Saldo"
}

module.exports = { tone, lowest, pct, until, routerAmount, routerLabel }
