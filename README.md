<div align="center">

# Zoraq

**Asistente de IA de escritorio con voz, chat, modo Live y modelos locales.**

Oscuro suave · Azul cielo · Temas a tu gusto

</div>

<p align="center">
  <img src="docs/captura-chat.png" alt="Chat de Zoraq" width="49%">
  <img src="docs/captura-ajustes.png" alt="Proveedores de IA en Ajustes" width="49%">
</p>

Zoraq es una aplicación de escritorio ligera para Windows y Linux. Tiene un dock superior fijo y centrado desde el que puedes abrir el chat, el modo Live por voz y los ajustes. Funciona con **Gemini (Google)**, **ChatGPT (OpenAI)**, **Claude (Anthropic)**, **Ollama (modelos locales)** y cualquier **API compatible con OpenAI**.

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
2. Pulsa **Ajustes → Proveedores de IA**.
3. Elige un proveedor y rellena su clave, modelo, temperatura, tono e idioma. Pulsa **Probar** y **Guardar proveedor**.
4. Vuelve al **Chat** y escribe tu pregunta. También puedes usar **Live** para hablar, el micrófono para dictar o una palmada si está activado.

No hacen falta conocimientos técnicos para usar Gemini, ChatGPT o Claude: solo una clave de API del proveedor elegido.

### Proveedores de IA

| Proveedor | API Key | URL base por defecto | Notas |
| --- | --- | --- | --- |
| **Gemini (Google)** | Sí | La de Google | Voz neuronal y transcripción |
| **ChatGPT (OpenAI)** | Sí | `https://api.openai.com/v1` | Dictado con Whisper; voz del sistema |
| **Claude (Anthropic)** | Sí | `https://api.anthropic.com/v1` | Sin dictado ni TTS propios |
| **Ollama (modelos locales)** | No | `http://127.0.0.1:11434` | Chat en local, sin nube |
| **Compatible OpenAI** | Sí | La de tu servidor | Cualquier endpoint con `/chat/completions` |

Cada proveedor guarda su propia configuración. Las claves se cifran en tu equipo con `safeStorage` de Electron y se guardan en la carpeta de datos del usuario, nunca en el repositorio.

### Usar modelos locales con Ollama

1. Instala Ollama desde <https://ollama.com> y descarga un modelo:

```bash
ollama pull llama3.2
ollama list
```

2. Deja Ollama abierto o ejecuta `ollama serve`.
3. En Zoraq abre **Ajustes → Proveedores de IA** y elige **Ollama (modelos locales)**.
4. Deja la URL base `http://127.0.0.1:11434` y pulsa **Probar** o **Guardar proveedor**.
5. Elige el modelo local en el selector de modelo del chat.

Con Ollama el chat funciona en local y no necesita clave. El modo Live y el dictado necesitan Gemini o ChatGPT porque Ollama no transcribe audio de forma estándar.

## Funciones

- Dock superior fijo y centrado, con estética oscura y acentos suaves.
- Chat con respuestas en streaming, historial local, adjuntar archivos e imágenes, respuestas rápidas y comandos.
- Modo Live con voz, dictado por micrófono y lectura de respuestas.
- Palmadas configurables para abrir el dictado.
- Atajo global `Ctrl+Shift+Space` para abrir el chat y atajo para enviar el texto seleccionado.
- Ajustes completos: proveedores de IA, modelo, voz, idioma, tono, temperatura, atajos, inicio con Windows, notificaciones y datos.
- Apariencia personalizable: temas suaves (Cielo, Menta, Lavanda, Melocotón, Coral y Carmesí), modo claro/oscuro, colores propios para el acento, el fondo del chat y las burbujas, e icono de la aplicación propio (PNG, JPG o WebP).
- Ajustes sencillos: las opciones básicas quedan a la vista y las avanzadas se pliegan con un clic. Los botones responden al pasar el ratón por encima.
- Actualizador integrado: versión actual, versión nueva, changelog y descarga/aplicación.
- Multiplataforma: Windows (portable), Linux (AppImage, `.deb`, `.tar.gz`) y configuración lista para macOS.

## Actualizaciones

En **Ajustes → Actualizaciones** puedes ver la versión actual y buscar una nueva. Zoraq admite:

- **GitHub Releases**: `https://api.github.com/repos/r00tq-sh/zoraq/releases/latest`.
- **Manifiesto JSON propio** con `version`, `notes` y `assets`.

Al pulsar **Descargar y aplicar**, Zoraq baja el archivo de tu sistema a la carpeta de datos y lo abre para instalar. Si publicas desde este repositorio con el flujo de GitHub Actions, el actualizador detectará cada nueva release automáticamente.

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
npm run web             # servidor local en navegador (requiere Bun)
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
│  │  ├─ index.html             Interfaz (dock, chat, Live, Ajustes)
│  │  ├─ app.js
│  │  ├─ widget.html / widget.js / widget.css
│  │  ├─ capture.html / capture.js
│  │  ├─ zoraq-ui.css / zoraq-app.css / theme.css / styles.css
│  │  ├─ fonts/ y logos
│  └─ server/
│     └─ server.ts              Servidor local opcional (modo navegador)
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

## Contribuir

Las ideas y errores son bienvenidos. Abre un issue con las plantillas del repositorio o envía un pull request siguiendo [CONTRIBUTING.md](CONTRIBUTING.md).

## Licencia

MIT. Consulta [LICENSE](LICENSE).
