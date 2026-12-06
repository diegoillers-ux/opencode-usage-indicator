# OpenCode Usage Indicator

Indicador para **OpenCode Desktop** que muestra la cuota restante de Codex y el saldo prepago de OpenRouter en la cabecera de cada sesión. Usa la tipografía del título y adapta el color al tema. Ejemplo con cifras ficticias:

```text
Codex restante: 5 h 80% · semana 60%  |  OR: Saldo 12,50 US$
```

Pasa el cursor sobre el indicador para ver cuándo se reinicia cada ventana y cuándo se actualizó la lectura. Si falta espacio, se reduce a **Cuotas** y conserva el detalle. Un guion indica que no hay lectura; `0%` indica que se ha agotado la cuota.

## Instalar desde GitHub

Probado con **OpenCode Desktop 2.4.5** en Linux. La interfaz usa la API experimental de plugins de Desktop; no añade un indicador a la terminal.

```sh
opencode plugin add 'github:diegoillers-ux/opencode-usage-indicator#v0.1.1'
```

Abre una sesión de Desktop y busca el indicador en la fila del título. En **Ajustes → Extensiones → Plugins** aparecerá con el identificador `local-usage-indicator`. El paquete incluye la interfaz compilada; no necesitas clonar el repositorio ni ejecutar Vite.

Para seguir el desarrollo, puedes instalar `github:diegoillers-ux/opencode-usage-indicator#main` **en lugar de** la versión etiquetada. Para desinstalarlo, ejecuta `opencode plugin remove` seguido de la misma referencia que instalaste. Si ya lo tenías como plugin local, usa una sola entrada en `opencode.jsonc`.

## Conectar los proveedores

- **ChatGPT / Codex.** Usa la conexión OAuth de ChatGPT en OpenCode. Si usas el método de tokens compartidos, instala [Codex CLI](https://github.com/openai/codex) y conéctalo con la misma cuenta. El plugin comprueba que los correos coincidan y pide las cuotas al cliente oficial con `account/rateLimits/read`. Para los demás métodos OAuth de ChatGPT, consulta `wham/usage`, una ruta interna que puede cambiar. Solo muestra las ventanas de 5 horas y 7 días que el proveedor devuelve.
- **OpenRouter.** Conecta tu clave de consumo en OpenCode. El plugin consulta [`/credits`](https://openrouter.ai/docs/api/api-reference/credits/get-credits) y muestra **Saldo**: créditos comprados menos consumo de la cuenta, en USD. Si la clave no tiene permiso, puedes proporcionar una clave de gestión de esa misma cuenta mediante `OPENROUTER_MANAGEMENT_KEY` en el entorno del servidor de OpenCode. Sin acceso a `/credits`, el plugin consulta [`/key`](https://openrouter.ai/docs/api/api-reference/api-keys/get-current-key): si la clave tiene un límite propio, muestra **Cupo**; si no, deja el saldo sin dato. El coste de la sesión no interviene en el cálculo.

Si Desktop no encuentra `codex` en su `PATH`, localiza el ejecutable con `command -v codex` y añade la opción a la **entrada existente** del plugin en `~/.config/opencode/opencode.jsonc`:

```jsonc
{
  "plugins": [{
    "package": "github:diegoillers-ux/opencode-usage-indicator#v0.1.1",
    "options": { "codexPath": "/ruta/absoluta/a/codex" }
  }]
}
```

Las consultas se realizan en el servidor. La cabecera recibe cifras, fechas y mensajes de estado, nunca claves ni tokens. Comprueba los datos cada minuto mientras esté visible; el servidor reutiliza las lecturas correctas durante cinco minutos. Si falla un proveedor, el otro sigue funcionando. Un aviso junto al indicador explica el fallo al pasar el cursor.

## Desarrollo local

```sh
git clone https://github.com/diegoillers-ux/opencode-usage-indicator.git
cd opencode-usage-indicator
npm ci --legacy-peer-deps
npm run build:gui
```

Para probar cambios, configura la ruta absoluta del clon como `package` en lugar de la referencia a GitHub. `gui.jsx` contiene la cabecera; `server.js` consulta los proveedores y mantiene la caché; `codex-local.js` se comunica con Codex CLI; `rpc.js` define los datos compartidos. Al cambiar la interfaz o el contrato RPC, compila de nuevo e incluye `dist/gui-experimental.cjs` en el commit para que las instalaciones desde GitHub reciban el cambio.

Para comprobar la instalación sin abrir la interfaz:

```sh
opencode plugin list
opencode api post /api/rpc/local-usage-indicator/get --data '{"input":{}}'
```

La segunda orden devuelve las lecturas de **tu cuenta**. No hace falta incluir su salida en un informe de error.
