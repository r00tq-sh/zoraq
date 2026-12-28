<div align="center">

# Zoraq

**Asistente de IA de escritorio con voz, chat, modo Live y modelos locales.**

Oscuro suave · Azul cielo · Temas a tu gusto

[Únete a la comunidad en Discord](https://discord.gg/X3aDcdk9c3)

</div>

<p align="center">
  <img src="docs/captura-chat.png" alt="Chat de Zoraq" width="49%">
  <img src="docs/captura-ajustes.png" alt="Ajustes de Zoraq" width="49%">
</p>

Zoraq es una aplicación de escritorio ligera para Windows y Linux. Tiene un dock superior fijo y centrado desde el que puedes abrir el chat, el modo Live por voz y los ajustes. Funciona con **Gemini (Google)**, **ChatGPT (OpenAI)**, **Claude (Anthropic)**, **Ollama (modelos locales)** y cualquier **API compatible con OpenAI**.

## Quick Start

1. Descarga el archivo de tu sistema desde [Releases](https://github.com/r00tq-sh/zoraq/releases) y ábrelo.
2. En la primera apertura se muestra el **Asistente inicial** en 3 pasos: aspecto e idioma, proveedor u **Ollama (local)** con prueba de conexión, y opciones finales. Puedes omitirlo y reabrirlo desde **Ajustes → Datos y soporte → Asistente inicial**.
3. Escribe en el chat. Pulsa **Ctrl/Cmd + K** para ver todos los atajos y **Ctrl/Cmd + F** para buscar en la conversación.

Si aún no hay clave, el chat muestra una tarjeta con acceso directo a Ajustes y a Ollama local, sin errores secos.

## Descargar Zoraq

Las versiones listas para usar están en la página de **Releases**:

> https://github.com/r00tq-sh/zoraq/releases

Sustituye `r00tq-sh` por el usuario real donde se publique el proyecto.

### Windows

1. Descarga `Zoraq-<versión>-portable.exe` de la última release.
2. Ábrelo con doble clic. No necesita instalación.
3. Si Windows SmartScreen muestra un aviso (el ejecutable no está firmado), pulsa **Más información → Ejecutar de todas formas**.

### Linux

Descarga el archivo que prefieras de la release:

| Formato | Para qué sirve | Cómo abrirlo |
| --- | --- | --- |
| `.AppImage` | Cualquier distribución Linux (recomendado) | `chmod +x Zoraq-*.AppImage` y ejecútalo |
| `.deb` | Ubuntu, Debian, Linux Mint… | `sudo apt install ./zoraq_*.deb` |
| `.tar.gz` | Cualquier distribución | Descomprime y ejecuta `Zoraq-*/zoraq` |

Guía detallada de instalación y uso: [docs/GUIA.md](docs/GUIA.md).

## Primeros pasos

1. Abre Zoraq. Verás el dock en la parte superior central.
2. Pulsa la **rueda dentada** del dock para abrir **Ajustes** y elige el **Proveedor de IA**.
3. Rellena su clave, modelo, URL base si hace falta, temperatura, tono e idioma. Pulsa **Probar conexión** y **Guardar**.
4. Vuelve al **Chat** y escribe tu pregunta. También puedes usar **Live** para hablar, el micrófono para dictar o una palmada si está activada.

No hacen falta conocimientos técnicos para usar Gemini, ChatGPT o Claude: solo una clave de API del proveedor elegido.

### Compatibilidad de proveedores

| Proveedor | API Key | URL base por defecto | Chat | Dictado | Lectura en voz alta | Notas |
| --- | --- | --- | --- | --- | --- | --- |
| **Gemini (Google)** | Sí | La de Google | Sí | Sí | Sí (voz neuronal) | Recomendado para Live y voz |
| **ChatGPT (OpenAI)** | Sí | `https://api.openai.com/v1` | Sí | Sí (Whisper) | Voz del sistema | Modelos GPT y Whisper |
| **Claude (Anthropic)** | Sí | `https://api.anthropic.com/v1` | Sí | No | Voz del sistema | Sin audio propio |
| **Ollama (modelos locales)** | No | `http://127.0.0.1:11434` | Sí | No | No | Chat local, sin nube |
| **Compatible OpenAI** | Sí | La de tu servidor | Sí | Depende del servidor | Depende del servidor | Necesita `/chat/completions` |

Cada proveedor guarda su propia configuración. Las claves se cifran en tu equipo con `safeStorage` de Electron y se guardan en la carpeta de datos del usuario, nunca en el repositorio.

### Usar modelos locales con Ollama

1. Instala Ollama desde <https://ollama.com> y descarga un modelo:

```bash
ollama pull llama3.2
ollama list
```

2. Deja Ollama abierto o ejecuta `ollama serve`.
3. En Zoraq abre **Ajustes → Proveedor de IA** y elige **Ollama (Local)**, o pulsa **Usar Ollama local** en la tarjeta del chat.
4. Deja la URL base `http://127.0.0.1:11434`, escribe el modelo instalado (por ejemplo `llama3.2`) y pulsa **Guardar**.

Con Ollama el chat funciona en local y no necesita clave. El modo Live y el dictado necesitan Gemini o ChatGPT porque Ollama no transcribe audio de forma estándar.

## Funciones

- Dock superior fijo y centrado, con estética oscura y acentos suaves.
- Chat con respuestas en streaming, historial local con búsqueda, adjuntar archivos e imágenes y acciones del sistema con confirmación.
- Modo Live con voz, dictado por micrófono y lectura de respuestas.
- Palmadas configurables para abrir el dictado.
- Atajo global `Ctrl+Shift+Space` para abrir el chat y atajo para enviar el texto seleccionado.
- Interfaz minimalista: un dock flotante y un panel con dos pestañas (Chat y Live). Los Ajustes se abren con la rueda dentada del dock. Los botones tienen animaciones y brillo al pasar el ratón.
- **Asistente inicial** automático en el primer arranque (aspecto, idioma, proveedor, prueba de conexión y opciones) y tarjeta guiada cuando falta la API Key, con acceso directo a Ajustes y a Ollama local. La API Key solo se guarda cifrada con `safeStorage`, nunca en `localStorage`.
- Ajustes sencillos en una sola columna: apariencia, proveedor de IA, personalidad (presets Código, Traducción, Resumen y Correo), idioma, tono, temperatura, voz automática, historial, palmadas, dock, acciones del sistema y soporte.
- Acciones del sistema (abrir aplicaciones, volumen, capturas y comandos) desactivadas por defecto: cada una pide confirmación y se muestra un indicador de las que están activas.
- **Asistente del equipo** (en **Ajustes → Asistente del equipo**, desactivado por defecto): Zoraq puede ver tu pantalla, usar el ratón y el teclado, y buscar o leer páginas en internet cuando se lo pides, también hablando en modo Live. Cada tarea pide confirmación antes de actuar y puedes parar con Esc o con «Detener y volver al chat».
  - Con Gemini también puede usar la búsqueda de Google al responder; con el resto de proveedores usa la búsqueda web propia de Zoraq (DuckDuckGo).
  - Solo actúa en la pantalla principal. En Linux el control de ratón y teclado necesita `xdotool`; en macOS solo están disponibles la búsqueda y la lectura de páginas.
  - En **Live** puedes hablar con naturalidad: Zoraq escucha, mira la pantalla, actúa y te cuenta lo que hace en voz alta.
- **Google Workspace** (en **Ajustes → Integraciones → Google**, desactivado por defecto): conecta tu cuenta con OAuth 2.0 (servidor local temporal y PKCE) e importa `credentials.json` o escribe el Client ID. Los tokens se guardan cifrados con `safeStorage` y **Desconectar** revoca el acceso. Con interruptores independientes (todos desactivados al empezar) Zoraq puede usar Calendar, Gmail, Tasks, Google Drive/Docs/Sheets y Contacts desde el chat y desde Live, pidiendo confirmación en cada acción que crea, edita, envía o borra.
- Exportar e importar configuración sin API Keys; búsqueda en el historial; panel de atajos con `Ctrl/Cmd + K`; informe de diagnóstico sanitizado para soporte.
- Apariencia personalizable: colores de acento (Cielo, Carmesí, Esmeralda, Violeta, Ámbar y Rosa), modo claro/oscuro e icono de la aplicación propio (PNG, JPG o WebP).
- Multiplataforma: Windows (portable), Linux (AppImage, `.deb`, `.tar.gz`) y configuración lista para macOS.

## Actualizaciones

Las versiones nuevas se publican en la página de **Releases**:

> https://github.com/r00tq-sh/zoraq/releases

Descarga el archivo de tu sistema y sustituye el anterior. Tus claves y ajustes se conservan porque se guardan en la carpeta de datos de Zoraq.

## Desarrollo

Requisitos: Node.js 20 o superior y npm.

```bash
cd zoraq
npm install
npm run check
npm start
```

Otros comandos:

```bash
npm run dist:win        # Windows portable
npm run dist:linux      # Linux AppImage + deb + tar.gz
npm run dist:mac        # macOS dmg + zip (Intel y Apple Silicon, requiere macOS)
npm run pack            # descomprimido de la plataforma actual (pruebas)
```

Antes de publicar tu propia copia, cambia `r00tq-sh` por tu usuario real de GitHub en `package.json`, `electron-builder.yml`, `src/main/updater.cjs`, `README.md` y `docs/GUIA.md`. En Git Bash o Linux:

```bash
sed -i 's/r00tq-sh/TU_USUARIO_REAL/g' package.json electron-builder.yml src/main/updater.cjs README.md docs/GUIA.md
```

## Publicar una versión

El flujo [.github/workflows/build.yml](.github/workflows/build.yml) comprueba el proyecto, empaqueta Windows y Linux en cada push o pull request, y crea una **release** con todos los binarios cuando subes un tag `v*`.

```bash
git init -b main
git add .
git commit -m "chore: primera version publica de Zoraq 1.0.0"
git remote add origin https://github.com/r00tq-sh/zoraq.git
git push -u origin main

git tag -a v1.0.0 -m "Zoraq 1.0.0"
git push origin v1.0.0
```

En pocos minutos la release aparece en GitHub con el `.exe` de Windows y los archivos `.AppImage`, `.deb` y `.tar.gz` de Linux. Guía paso a paso: [docs/PUBLICAR.md](docs/PUBLICAR.md).

## Estructura del proyecto

```
zoraq/
├─ .github/
│  ├─ ISSUE_TEMPLATE/           Plantillas para errores y mejoras
│  └─ workflows/build.yml       CI: check + build Windows/Linux + release en tags v*
├─ build/
│  ├─ icon.ico                  Icono de Windows
│  └─ icon.png                  Icono de Linux/macOS
├─ docs/
│  ├─ GUIA.md                   Instalación y uso paso a paso
│  ├─ PUBLICAR.md               Cómo subir y publicar versiones
│  ├─ captura-chat.png
│  └─ captura-ajustes.png
├─ scripts/
│  ├─ build.cjs                 Empaquetado por plataforma
│  ├─ check.mjs                 Comprueba estructura y busca claves reales
│  └─ make-manifest.mjs         Genera release/latest.json para el actualizador
├─ src/
│  ├─ main/
│  │  ├─ main.cjs               Ventanas, voz, IPC, proveedores y actualizador
│  │  ├─ preload.cjs            Puente seguro renderer ↔ main
│  │  ├─ secure-store.cjs       Guardado cifrado de proveedores
│  │  ├─ updater.cjs            Comprobación, descarga y aplicación de updates
│  │  └─ providers/
│  │     ├─ index.cjs           Registro y API común de proveedores
│  │     ├─ gemini.cjs          Google Gemini
│  │     ├─ openai.cjs          ChatGPT, Ollama y APIs compatibles
│  │     ├─ anthropic.cjs       Claude (Anthropic)
│  │     └─ common.cjs
│  ├─ renderer/
│  │  ├─ index.html             Panel minimalista (chat, Live, Ajustes) con sus estilos
│  │  ├─ app.js                 Lógica de chat, voz, proveedores y apariencia
│  │  ├─ widget.html / widget.js / widget.css   Dock flotante
│  │  ├─ capture.html / capture.js
│  │  ├─ fonts/ y logos
├─ .gitignore
├─ CHANGELOG.md
├─ CONTRIBUTING.md
├─ LICENSE                      MIT
├─ SECURITY.md
├─ README.md
├─ electron-builder.yml
└─ package.json
```

## Seguridad

- No hay claves reales en el repositorio.
- `.gitignore` excluye `node_modules`, `release`, `.env`, `providers.json`, certificados y registros.
- `npm run check` falla si detecta claves con formato real de Google, OpenAI, Anthropic, GitHub o claves privadas.
- Los registros ocultan las claves antes de escribir `logs/zoraq.log`.

Más información: [SECURITY.md](SECURITY.md).

## Comunidad

¿Tienes dudas, ideas o quieres compartir tu experiencia? Únete al servidor de Discord de Zoraq:

> https://discord.gg/X3aDcdk9c3

## Contribuir

Las ideas y errores son bienvenidos. Abre un issue con las plantillas del repositorio o envía un pull request siguiendo [CONTRIBUTING.md](CONTRIBUTING.md).

## Donaciones

Si te gusta Zoraq y quieres apoyar el proyecto, puedes invitarme a un café con Bitcoin. ¡Gracias!

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-%E2%98%95-ffdd00?style=for-the-badge)](https://mempool.space/address/bc1q6tfvkz9kx662sk5dlzuhryu8snrfjah874v6pw)

**Bitcoin (BTC):** `bc1q6tfvkz9kx662sk5dlzuhryu8snrfjah874v6pw`

## Licencia

MIT. Consulta [LICENSE](LICENSE).
