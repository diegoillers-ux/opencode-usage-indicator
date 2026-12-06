# Roadmap

Estado actual: **v0.3.0**. Indicador para ChatGPT / Codex, Claude y OpenRouter en la cabecera de OpenCode Desktop (logos, barras, porcentajes y tarjeta de detalle) y en la barra lateral de la terminal. Probado en Linux con OpenCode 2.4.5.

## v0.3 — Terminal (OpenCode CLI) ✓

- [x] Sección **Cuotas** en la barra lateral de la TUI, debajo de Context y MCP: proveedor, plan, barras de texto, porcentaje restante y reinicio.
- [x] Plegable como MCP, con una línea de resumen y el estado recordado.
- [x] Reutiliza el servidor y el contrato RPC; `format.js` comparte el formato con Desktop.
- [x] Documentación de la terminal en el README.
- [ ] Valorar un indicador corto en el pie del prompt (`prompt.footer.status`) para cuando la barra lateral está oculta.

## v0.4 — Lista para compartir

- Licencia MIT.
- Ocultar los proveedores que no estén conectados, en lugar de mostrar un aviso permanente.
- Interfaz en inglés y español según el idioma de la app (`Catalog`).
- README en inglés, con capturas de Desktop y de la terminal; versión en español aparte.
- Explicar las limitaciones: API experimental de plugins, rutas internas (`wham/usage`, `oauth/usage`) y la sesión de Claude en el llavero de macOS.
- Publicar en GitHub Releases y anunciar en los foros de OpenCode.

## v0.5 — Windows y macOS

- Arrancar Codex CLI en Windows (`codex.cmd`, `shell` o ruta resuelta).
- Comprobar las rutas de credenciales de Claude en Windows (`%USERPROFILE%\.claude`).
- macOS: leer la sesión de Claude desde el llavero (`security find-generic-password`) o documentar la alternativa.
- Probar en máquinas reales de cada sistema antes de anunciar la compatibilidad.

## v0.6 — Actualización configurable

- Opción `refreshMinutes` para el intervalo de la interfaz y `cacheMinutes` para la caché del servidor (hoy: 1 y 5 minutos; 10 tras un 429).
- Botón “Actualizar ahora” en la tarjeta, respetando un intervalo mínimo para no saturar a los proveedores.
- Mostrar la antigüedad de la lectura cuando supere el intervalo previsto.

## Ideas posteriores

- Más proveedores: GitHub Copilot, Gemini, OpenCode Zen y otros que expongan cuotas.
- Avisos cuando una cuota baje del 20 % o se agote.
- Elegir qué proveedores mostrar y en qué orden.
- Pruebas automáticas del servidor con respuestas simuladas de cada proveedor.
