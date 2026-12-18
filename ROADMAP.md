# Roadmap

Estado actual: **v0.4.1**. Indicador para ChatGPT / Codex, Claude y OpenRouter en la cabecera de OpenCode Desktop 2.6+ (Rune, plugin Psychoscript) y en la barra lateral de la terminal. La versión v0.3.1 conserva la cabecera para OpenCode Desktop 2.4.5 (Electron).

## v0.4 — Cabecera Psychoscript y publicación ✓

- [x] Portar la cabecera a Psychoscript (`rune/plugin.toml`, `rune/init.js`, `rune/format.js`): logos, porcentaje de la ventana más ajustada, saldo de OpenRouter, forma compacta y tarjeta con plan, barras, reinicio y actualización.
- [x] Reutilizar el servidor y el contrato RPC; formatear con `I18n` porque el motor Psychoscript no expone `Intl`.
- [x] Licencia MIT.
- [x] Publicar releases en GitHub (v0.3.1 para Electron y v0.4.0/v0.4.1 para Rune).
- [ ] Ocultar los proveedores que no estén conectados, en lugar de mostrar un aviso permanente.
- [ ] Interfaz en inglés y español según el idioma de la app (`I18n.T` y catálogos `locales/`).
- [ ] README en inglés, con capturas de Desktop y de la terminal; versión en español aparte.
- [ ] Anunciar en los foros de OpenCode.

## v0.5 — Windows y macOS

- [ ] Arrancar Codex CLI en Windows (`codex.cmd`, `shell` o ruta resuelta).
- [ ] Comprobar las rutas de credenciales de Claude en Windows (`%USERPROFILE%\.claude`).
- [ ] macOS: leer la sesión de Claude desde el llavero (`security find-generic-password`) o documentar la alternativa.
- [ ] Probar en máquinas reales de cada sistema antes de anunciar la compatibilidad.

## v0.6 — Actualización configurable

- [ ] Opción `refreshMinutes` para el intervalo de la interfaz y `cacheMinutes` para la caché del servidor (hoy: 1 y 5 minutos; 15 segundos de reintento tras error).
- [ ] Botón “Actualizar ahora” en la tarjeta, respetando un intervalo mínimo para no saturar a los proveedores.
- [ ] Mostrar la antigüedad de la lectura cuando supere el intervalo previsto.

## Ideas posteriores

- Más proveedores: GitHub Copilot, Gemini, OpenCode Zen y otros que expongan cuotas.
- Avisos cuando una cuota baje del 20 % o se agote.
- Elegir qué proveedores mostrar y en qué orden.
- Pruebas automáticas del servidor con respuestas simuladas de cada proveedor.
