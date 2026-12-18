# OpenCode Usage Indicator

Indicador para **OpenCode** que muestra la cuota restante de ChatGPT / Codex y de Claude, y el saldo prepago de OpenRouter, tanto en la cabecera de **OpenCode Desktop 2.6+ (Rune)** como en la barra lateral de la **terminal**.

En la cabecera aparecen los logos de cada proveedor con el porcentaje restante de la ventana más ajustada (5 horas o semanal) y el saldo de OpenRouter. Los colores siguen el tema: verde por encima del 50 %, ámbar entre el 20 y el 50 % y rojo por debajo del 20 %. Al pasar el cursor (o enfocar con el teclado) se abre una tarjeta con el plan de cada cuenta, una barra por ventana, cuánto falta para el reinicio y cuándo se actualizó la lectura. Si el título necesita espacio, el slot pide la forma compacta y quedan solo los logos coloreados. Un logo en ámbar señala un aviso, explicado en la tarjeta; un guion indica que no hay lectura y `0 %` que la cuota se agotó.

En la terminal, el plugin añade una sección **Cuotas** a la barra lateral de cada sesión:

```text
▼ Cuotas
◎ ChatGPT
5 h    ████████░░  80%  1h20m
Semana ██████░░░░  60%  5d18h
✻ Claude · Pro
5 h    █████████▏  91%  4h5m
Semana ████▊░░░░░  48%  3d2h
⌬ OpenRouter Saldo 12,50 $
Actualizado 12:44
```

Haz clic en el título de la sección para plegarla; plegada muestra una línea de resumen (`▶ Cuotas  ◎ 60%  ✻ 48%  ⌬ 12,50 $`) y recuerda tu elección. La barra lateral aparece cuando la terminal tiene más de 120 columnas, o al mostrarla con **Show sidebar** en `ctrl+p`.

## Instalar desde GitHub

Probado en Linux con **OpenCode Desktop 2.6.4 (Rune)** y la terminal 2.6.4. El paquete incluye el código fuente del plugin Psychoscript (`rune/`); no necesitas clonar el repositorio ni compilar nada.

```sh
opencode plugin add 'github:diegoillers-ux/opencode-usage-indicator#v0.4.2'
```

Reinicia OpenCode Desktop si ya estaba abierto y abre una sesión: el indicador aparece al final de la cabecera, antes de los datos de uso. En **Ajustes → Extensiones → Plugins** aparecerá como `opencode-usage-indicator` (el servidor lo lista como `local-usage-indicator`). Para seguirlo en desarrollo, instala `github:diegoillers-ux/opencode-usage-indicator#main` **en lugar de** la versión etiquetada. Para desinstalarlo, ejecuta `opencode plugin remove` seguido de la misma referencia que instalaste.

**Compatibilidad.** OpenCode Desktop 2.5.1+ cambió Electron por Rune y dejó de cargar las interfaces `.cjs`. Esta versión publica la cabecera como plugin Psychoscript (`rune/plugin.toml`) y ya no funciona en Electron: si sigues en **OpenCode Desktop 2.4.5**, instala `github:diegoillers-ux/opencode-usage-indicator#v0.3.1`, que conserva la cabecera anterior y la barra lateral de la terminal. El servidor y la terminal usan las mismas lecturas en ambas versiones.

Al activar o actualizar el plugin, Desktop puede pedirte que apruebes el permiso `server-rpc`. La cabecera lo usa para consultar las cuotas y el saldo en el servidor de OpenCode.

## Conectar los proveedores

- **ChatGPT / Codex.** Usa la conexión OAuth de ChatGPT en OpenCode. Si usas el método de tokens compartidos, instala [Codex CLI](https://github.com/openai/codex) y conéctalo con la misma cuenta. El plugin comprueba que los correos coincidan y pide las cuotas al cliente oficial con `account/rateLimits/read`. Para los demás métodos OAuth de ChatGPT, consulta `wham/usage`, una ruta interna que puede cambiar. Solo muestra las ventanas de 5 horas y 7 días que el proveedor devuelve.
- **Claude.** Conecta Claude en OpenCode con la integración **Claude Agent** (inicio de sesión de Claude Code). El plugin lee el token de acceso que Claude Code guarda en `~/.claude/.credentials.json` (o en `$CLAUDE_CONFIG_DIR`), sin renovarlo nunca, y consulta `api.anthropic.com/api/oauth/usage`, una ruta interna que puede cambiar. Muestra el plan (Pro, Max…) y las ventanas de 5 horas y 7 días. Si la sesión caducó, abre Claude Code para que la renueve. En macOS, Claude Code guarda el token en el llavero y el plugin no puede leerlo.
- **OpenRouter.** Conecta tu clave de consumo en OpenCode. El plugin consulta [`/credits`](https://openrouter.ai/docs/api/api-reference/credits/get-credits) y muestra **Saldo**: créditos comprados menos consumo de la cuenta, en USD. Si la clave no tiene permiso, puedes proporcionar una clave de gestión de esa misma cuenta mediante `OPENROUTER_MANAGEMENT_KEY` en el entorno del servidor de OpenCode. Sin acceso a `/credits`, el plugin consulta [`/key`](https://openrouter.ai/docs/api/api-reference/api-keys/get-current-key): si la clave tiene un límite propio, muestra **Cupo**; si no, deja el saldo sin dato. El coste de la sesión no interviene en el cálculo.

Si Desktop no encuentra `codex` en su `PATH`, localiza el ejecutable con `command -v codex` y añade la opción a la **entrada existente** del plugin en `~/.config/opencode/opencode.jsonc`:

```jsonc
{
  "plugins": [{
    "package": "github:diegoillers-ux/opencode-usage-indicator#v0.4.2",
    "options": { "codexPath": "/ruta/absoluta/a/codex" }
  }]
}
```

Las consultas se realizan en el servidor. La interfaz recibe cifras, fechas y mensajes de estado, nunca claves ni tokens. Comprueba los datos cada minuto; el servidor reutiliza las lecturas correctas durante cinco minutos (dos minutos tras un error 429). Si falla un proveedor, los demás siguen funcionando: la cabecera muestra su logo en ámbar y la tarjeta explica el aviso, y la terminal muestra el mensaje bajo el proveedor.

## Desarrollo local

```sh
git clone https://github.com/diegoillers-ux/opencode-usage-indicator.git
cd opencode-usage-indicator
npm ci --legacy-peer-deps
```

`rune/` es un plugin Psychoscript: se carga tal cual, sin compilación, y solo usa CommonJS y los módulos del host (`@opencode/plugin`, `@opencode/ui`). No hay `Intl` en ese motor; los números y fechas se formatean con el servicio `I18n`. `rune/init.js` registra el slot `session.header`, consulta el RPC y mantiene el estado; `rune/format.js` comparte formato y umbrales; `rune/icons/` contiene los logos; `rune/plugin.toml` es el manifiesto. El servidor está en `server.js` (con `codex-local.js` y `claude-local.js`), el contrato en `rpc.js`, la barra lateral de la terminal en `tui.jsx` con `format.js`, y `package.json` exporta `./gui-experimental` como `./rune/plugin.toml`, `./tui` como `./tui.jsx` y `.` como `./server.js`.

Para probar cambios, configura la ruta absoluta del clon como `package` en lugar de la referencia a GitHub y reinicia el servicio (`opencode service restart`) y Desktop si cambias el manifiesto o los `exports`. Un servicio nuevo debe reportar `features.gui: true`:

```sh
opencode api get '/api/plugin/gui?id=local-usage-indicator'
```

El servidor y la terminal se recargan al guardar; si cambias los `exports` de `package.json`, reinicia el servicio. Para comprobar las lecturas sin abrir la interfaz:

```sh
opencode plugin list
opencode api post /api/rpc/local-usage-indicator/get --data '{"input":{}}'
```

La segunda orden devuelve las lecturas de **tu cuenta**. No hace falta incluir su salida en un informe de error.

Los logos proceden de [Simple Icons](https://simpleicons.org) (CC0) y pertenecen a sus respectivas marcas.
