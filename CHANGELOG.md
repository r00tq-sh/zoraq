# Changelog

## 1.0.0 — primera versión pública

- Interfaz minimalista: dock flotante, panel con Chat, Live y Ajustes, y botones con animaciones y brillo al pasar el ratón.
- Apariencia personalizable en Ajustes: colores de acento (Cielo, Carmesí, Esmeralda, Violeta, Ámbar y Rosa o uno propio), modo claro/oscuro, colores propios del chat y de las burbujas, e icono de aplicación propio.
- Ajustes en una sola columna: apariencia, proveedor de IA, idioma, tono, temperatura, voz automática, historial, palmadas y dock.
- Soporte multi-IA: Gemini (Google), ChatGPT (OpenAI), Claude (Anthropic), Ollama (modelos locales) y APIs compatibles con OpenAI (endpoint propio).
- Proveedor **Ollama**: usa los modelos instalados en tu equipo sin API Key, con URL local configurable (`http://127.0.0.1:11434`).
- Claves de proveedor cifradas en local con `safeStorage` de Electron; nunca se guardan en el repositorio.
- Empaquetado para Windows (portable) y Linux (AppImage, `.deb`, `.tar.gz`). Configuración preparada también para macOS (`.dmg`/`.zip`, Intel y Apple Silicon).
- Integración continua con GitHub Actions: compila Windows y Linux y publica la release al subir un tag `v*`.
- Documentación en español: instalación, uso, proveedores, Ollama, actualizaciones y publicación de versiones.
