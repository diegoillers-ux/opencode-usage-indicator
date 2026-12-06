# OpenCode Usage Indicator

Indicador para **OpenCode Desktop** que muestra la cuota restante de ChatGPT / Codex y de Claude, y el saldo prepago de OpenRouter, en la cabecera de cada sesión. Cada proveedor aparece con su logo, dos barras finas (arriba la ventana de 5 horas y abajo la semanal) y el porcentaje restante de la ventana más ajustada. OpenRouter muestra su saldo en USD. Los colores siguen el tema: verde por encima del 50 %, ámbar entre el 20 y el 50 % y rojo por debajo del 20 %.

Pasa el cursor sobre el indicador, o enfócalo con el teclado, para ver una tarjeta con el plan de cada cuenta, una barra por ventana, cuánto falta para el reinicio y cuándo se actualizó la lectura. Si falta espacio, cada proveedor se reduce a su logo y un punto de color. Un guion indica que no hay lectura; `0%` indica que se ha agotado la cuota. Un logo en ámbar señala un aviso, que se explica en la tarjeta.

## En la terminal

En la TUI de OpenCode, el plugin añade una sección **Cuotas** a la barra lateral de cada sesión, debajo de Context y MCP:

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

Las barras y los porcentajes usan los colores de estado del tema, con los mismos umbrales que Desktop. Haz clic en el título para plegar la sección; plegada, muestra una línea de resumen (`▶ Cuotas  ◎ 60%  ✻ 48%  ⌬ 12,50 $`) y recuerda tu elección. La barra lateral aparece cuando la terminal tiene más de 120 columnas, o al mostrarla con **Show sidebar** en `ctrl+p`.

## Instalar desde GitHub

Probado con **OpenCode 2.4.5** (Desktop y terminal) en Linux. La cabecera de Desktop usa la API experimental de plugins de Desktop; la barra lateral de la terminal usa la API de plugins de la TUI.

```sh
opencode plugin add 'github:diegoillers-ux/opencode-usage-indicator#v0.3.0'
```

Abre una sesión de Desktop y busca el indicador en la fila del título, o una sesión en la terminal y busca **Cuotas** en la barra lateral. En **Ajustes → Extensiones → Plugins** aparecerá con el identificador `local-usage-indicator`. El paquete incluye la interfaz compilada; no necesitas clonar el repositorio ni ejecutar Vite.

Para seguir el desarrollo, puedes instalar `github:diegoillers-ux/opencode-usage-indicator#main` **en lugar de** la versión etiquetada. Para desinstalarlo, ejecuta `opencode plugin remove` seguido de la misma referencia que instalaste. Si ya lo tenías como plugin local, usa una sola entrada en `opencode.jsonc`.

## Conectar los proveedores

- **ChatGPT / Codex.** Usa la conexión OAuth de ChatGPT en OpenCode. Si usas el método de tokens compartidos, instala [Codex CLI](https://github.com/openai/codex) y conéctalo con la misma cuenta. El plugin comprueba que los correos coincidan y pide las cuotas al cliente oficial con `account/rateLimits/read`. Para los demás métodos OAuth de ChatGPT, consulta `wham/usage`, una ruta interna que puede cambiar. Solo muestra las ventanas de 5 horas y 7 días que el proveedor devuelve.
- **Claude.** Conecta Claude en OpenCode con la integración **Claude Agent** (inicio de sesión de Claude Code). El plugin lee el token de acceso que Claude Code guarda en `~/.claude/.credentials.json` (o en `$CLAUDE_CONFIG_DIR`), sin renovarlo nunca, y consulta `api.anthropic.com/api/oauth/usage`, una ruta interna que puede cambiar. Muestra el plan (Pro, Max…) y las ventanas de 5 horas y 7 días. Si la sesión caducó, abre Claude Code para que la renueve. En macOS, Claude Code guarda el token en el llavero y el plugin no puede leerlo.
- **OpenRouter.** Conecta tu clave de consumo en OpenCode. El plugin consulta [`/credits`](https://openrouter.ai/docs/api/api-reference/credits/get-credits) y muestra **Saldo**: créditos comprados menos consumo de la cuenta, en USD. Si la clave no tiene permiso, puedes proporcionar una clave de gestión de esa misma cuenta mediante `OPENROUTER_MANAGEMENT_KEY` en el entorno del servidor de OpenCode. Sin acceso a `/credits`, el plugin consulta [`/key`](https://openrouter.ai/docs/api/api-reference/api-keys/get-current-key): si la clave tiene un límite propio, muestra **Cupo**; si no, deja el saldo sin dato. El coste de la sesión no interviene en el cálculo.

Si Desktop no encuentra `codex` en su `PATH`, localiza el ejecutable con `command -v codex` y añade la opción a la **entrada existente** del plugin en `~/.config/opencode/opencode.jsonc`:

```jsonc
{
  "plugins": [{
    "package": "github:diegoillers-ux/opencode-usage-indicator#v0.3.0",
    "options": { "codexPath": "/ruta/absoluta/a/codex" }
  }]
}
```

Las consultas se realizan en el servidor. La cabecera recibe cifras, fechas y mensajes de estado, nunca claves ni tokens. Comprueba los datos cada minuto mientras esté visible; el servidor reutiliza las lecturas correctas durante cinco minutos. Si falla un proveedor, los demás siguen funcionando. Un aviso junto al indicador explica el fallo al pasar el cursor.

## Desarrollo local

```sh
git clone https://github.com/diegoillers-ux/opencode-usage-indicator.git
cd opencode-usage-indicator
npm ci --legacy-peer-deps
npm run build:gui
```

Para probar cambios, configura la ruta absoluta del clon como `package` en lugar de la referencia a GitHub. `gui.jsx` contiene la cabecera y la tarjeta de Desktop; `tui.jsx`, la sección de la barra lateral de la terminal; `format.js`, el formato que comparten; `styles.css` y `icons/` su aspecto; `server.js` consulta los proveedores y mantiene la caché; `codex-local.js` se comunica con Codex CLI; `claude-local.js` lee la sesión de Claude Code; `rpc.js` define los datos compartidos. Al cambiar la interfaz, los estilos, los iconos o el contrato RPC, compila de nuevo e incluye `dist/gui-experimental.cjs` en el commit para que las instalaciones desde GitHub reciban el cambio.

La terminal carga `tui.jsx` directamente, sin compilar. Si cambias los `exports` de `package.json` en un clon local, reinicia el servicio con `opencode service restart` para que los detecte; para probar sin reiniciarlo, abre la terminal con `opencode --standalone`.

Para comprobar la instalación sin abrir la interfaz:

```sh
opencode plugin list
opencode api post /api/rpc/local-usage-indicator/get --data '{"input":{}}'
```

La segunda orden devuelve las lecturas de **tu cuenta**. No hace falta incluir su salida en un informe de error.

Los logos proceden de [Simple Icons](https://simpleicons.org) (CC0) y pertenecen a sus respectivas marcas.
