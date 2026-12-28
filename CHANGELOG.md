# Changelog

## 3.0.0 — Asistente del equipo y Google Workspace

- **Asistente del equipo** en Ajustes (desactivado por defecto): Zoraq puede mirar la pantalla principal, usar el ratón y el teclado (mover, clic, arrastrar, rueda, teclas y texto), y buscar o leer páginas en internet. Funciona también en modo Live, hablando.
- Las acciones del asistente piden confirmación una vez por tarea (se puede desactivar) y se pueden parar con Esc o con «Detener y volver al chat» en Live.
- La búsqueda de Google de Gemini se activa cuando «Buscar en internet» está activado; para los demás proveedores Zoraq busca en DuckDuckGo y lee las páginas por su cuenta.
- Corregido: las imágenes adjuntas en el chat se envían como imagen también a ChatGPT/OpenAI, Claude y proveedores compatibles.
- Apariencia más simple: el color de acento se elige solo entre los seis colores de Zoraq (Cielo, Carmesí, Esmeralda, Violeta, Ámbar y Rosa). Se quitaron el selector de color propio y los colores propios del fondo del chat y de las burbujas.
- La pestaña **Ajustes** desaparece del panel: **Ajustes** se abre solo con la rueda dentada del dock. El panel queda con las pestañas **Chat** y **Live**.
- **Google Workspace** en Ajustes → Integraciones → Google (desactivado por defecto): conexión OAuth 2.0 con Google mediante servidor local temporal y PKCE; los tokens se guardan cifrados solo con `safeStorage` y **Desconectar** revoca el acceso y los borra. Permisos incrementales según los interruptores activos: Calendar, Gmail, Tasks, Drive, Docs (notas) y Contacts. El asistente (Chat y Live) puede listar/crear/editar/borrar eventos, buscar/leer correos, crear borradores y enviar correos, ver/crear/completar tareas, buscar y leer archivos de Drive, crear notas en Google Docs y buscar contactos para resolver correos. Las acciones que crean, editan, envían o borran siempre piden confirmación. Se puede importar `credentials.json` o escribir el Client ID. El diagnóstico solo muestra si está conectado y qué interruptores están activos.

## 2.0.0 — primera versión pública estable

- **Idioma mejorado**: el idioma de respuesta elegido en Ajustes o en el asistente inicial se aplica de verdad. Zoraq responde siempre en el idioma seleccionado (español, valencià, English, français, português o Deutsch), aunque el mensaje llegue en otro idioma.
- **Órdenes del sistema en varios idiomas**: abrir aplicaciones, volumen, capturas y comandos se entienden en castellano, valencià, inglés, francés, portugués y alemán. Aceptan cortesías como «¿puedes abrir spotify?» o «can you open chrome please».
- **Abrir aplicaciones arreglado**: ya no depende de `cmd.exe`. Usa el Shell de Windows (`shell.openPath`, `shell.openExternal` y `Start-Process`) y funciona sin permisos de administrador.
- Incluye todo lo de la versión 1.0.0: interfaz minimalista, asistente inicial, personalidad, acciones del sistema con confirmación, multi-IA, Ollama, empaquetado para Windows y Linux y publicación automática.

## 1.0.2

- Corregido: las órdenes para abrir aplicaciones se entienden también en inglés, valencià, francés, portugués y alemán (por ejemplo «open spotify»), y aceptan cortesías como «¿puedes abrir …?» o «… por favor».
- Corregido: abrir aplicaciones usa el Shell de Windows (`shell.openPath` / `shell.openExternal` / `Start-Process`) en lugar de `cmd.exe`. Ya no depende de permisos de administrador.

## 1.0.1

- Corregido: el **idioma de respuesta** elegido en Ajustes o en el asistente inicial ahora se aplica de verdad. Zoraq responde siempre en el idioma seleccionado, aunque el mensaje esté en otro idioma.

## 1.0.0 — primera versión pública

- Interfaz minimalista: dock flotante, panel con Chat, Live y Ajustes, y botones con animaciones y brillo al pasar el ratón.
- Apariencia personalizable en Ajustes: colores de acento (Cielo, Carmesí, Esmeralda, Violeta, Ámbar y Rosa o uno propio), modo claro/oscuro, colores propios del chat y de las burbujas, e icono de aplicación propio.
- Ajustes en una sola columna: apariencia, proveedor de IA, idioma, tono, temperatura, voz automática, historial, palmadas y dock.
- **Asistente inicial** integrado y automático en el primer arranque: aspecto, idioma, proveedor u Ollama, prueba de conexión y opciones finales; se puede omitir y reabrir desde Ajustes. La API Key se guarda cifrada con `safeStorage` y nunca en `localStorage`. Incluye tarjeta guiada cuando falta la clave.
- Personalidad con presets de instrucciones (Código, Traducción, Resumen y Correo) y panel de atajos con `Ctrl/Cmd + K`; búsqueda rápida en la conversación con `Ctrl/Cmd + F`.
- Acciones del sistema (abrir aplicaciones, volumen, capturas y comandos) desactivadas por defecto, con confirmación explícita e indicador de acciones activas.
- Exportar e importar configuración sin API Keys, y botón para copiar un informe de diagnóstico sanitizado.
- Soporte multi-IA: Gemini (Google), ChatGPT (OpenAI), Claude (Anthropic), Ollama (modelos locales) y APIs compatibles con OpenAI (endpoint propio).
- Proveedor **Ollama**: usa los modelos instalados en tu equipo sin API Key, con URL local configurable (`http://127.0.0.1:11434`).
- Claves de proveedor cifradas en local con `safeStorage` de Electron; nunca se guardan en el repositorio.
- Empaquetado para Windows (portable) y Linux (AppImage, `.deb`, `.tar.gz`). Configuración preparada también para macOS (`.dmg`/`.zip`, Intel y Apple Silicon).
- Integración continua con GitHub Actions: compila Windows y Linux y publica la release al subir un tag `v*`.
- Documentación en español: instalación, uso, proveedores, Ollama, actualizaciones y publicación de versiones.
