# Changelog

## 1.0.0 — primera versión pública

- Interfaz en negro profundo, gris oscuro y rojo carmesí: dock superior fijo centrado, chat, modo Live con voz y ajustes.
- Apariencia personalizable en Ajustes: temas suaves (Cielo, Menta, Lavanda, Melocotón, Coral y Carmesí), modo claro/oscuro, colores propios del chat y de las burbujas, e icono de aplicación propio.
- Interfaz más simple: Ajustes con las opciones avanzadas plegables y efectos al pasar el ratón por los botones.
- Soporte multi-IA: Gemini (Google), ChatGPT (OpenAI), Claude (Anthropic), Ollama (modelos locales) y APIs compatibles con OpenAI (endpoint propio).
- Proveedor **Ollama**: usa los modelos instalados en tu equipo sin API Key, con URL local configurable (`http://127.0.0.1:11434`).
- Claves de proveedor cifradas en local con `safeStorage` de Electron; nunca se guardan en el repositorio.
- Actualizador: comprueba GitHub Releases o un manifiesto JSON propio, muestra versión actual, versión nueva, changelog y permite descargar y aplicar la actualización.
- Empaquetado para Windows (portable) y Linux (AppImage, `.deb`, `.tar.gz`). Configuración preparada también para macOS (`.dmg`/`.zip`, Intel y Apple Silicon).
- Integración continua con GitHub Actions: compila Windows y Linux y publica la release al subir un tag `v*`.
- Documentación en español: instalación, uso, proveedores, Ollama, actualizaciones y publicación de versiones.
