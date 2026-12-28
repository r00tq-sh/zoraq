# Anuncio de Zoraq 3.0.0 en Discord

Copia el JSON de abajo en un webhook de Discord (por ejemplo con la URL de webhook y `POST` con `Content-Type: application/json`). También sirve la parte que empieza por `{"embeds"` si lo pegas en un mensaje mediante un bot.

```json
{
  "username": "Zoraq",
  "embeds": [
    {
      "title": "Zoraq 3.0.0 ya está disponible",
      "url": "https://github.com/r00tq-sh/zoraq/releases/tag/v3.0.0",
      "description": "La nueva versión de Zoraq trae dos funciones grandes: el **Asistente del equipo** para controlar tu PC con la voz o el chat, y la integración con **Google Workspace**. Sigue siendo gratis y de código abierto.",
      "color": 3718648,
      "fields": [
        {
          "name": "Asistente del equipo",
          "value": "Zoraq puede mirar tu pantalla, mover el ratón y usar el teclado para hacer tareas. También busca en internet y lee páginas por su cuenta. Funciona en el chat y en modo Live hablando. Cada tarea pide confirmación y puedes pararla con Esc o con «Detener y volver al chat»."
        },
        {
          "name": "Google Workspace",
          "value": "Conecta tu cuenta de Google desde Ajustes → Integraciones → Google. Zoraq puede usar **Calendar**, **Gmail**, **Tasks**, **Drive**, **Docs**, **Sheets** y **Contacts**. Cada permiso tiene su interruptor (todos empiezan desactivados) y las acciones que crean, editan, envían o borran siempre piden confirmación."
        },
        {
          "name": "Seguridad",
          "value": "La conexión con Google usa OAuth 2.0 con servidor local temporal y PKCE. Los tokens se guardan cifrados con `safeStorage`. «Desconectar» revoca el acceso y borra los tokens. Las credenciales nunca se suben al repositorio."
        },
        {
          "name": "Apariencia más simple",
          "value": "El color de acento se elige entre los seis colores de Zoraq y se quitaron los colores propios. La pestaña Ajustes desaparece del panel: se abre con la rueda dentada del dock. El panel queda con Chat y Live."
        },
        {
          "name": "Mejoras y correcciones",
          "value": "Las imágenes adjuntas se envían como imagen también a ChatGPT/OpenAI, Claude y proveedores compatibles. Con Gemini se usa la búsqueda de Google cuando «Buscar en internet» está activado; con el resto se usa DuckDuckGo."
        },
        {
          "name": "Descargar",
          "value": "Windows: `Zoraq-3.0.0-portable.exe` (no necesita instalación).\nLinux: `.AppImage`, `.deb` o `.tar.gz`.\n\n[Descargar Zoraq 3.0.0](https://github.com/r00tq-sh/zoraq/releases/tag/v3.0.0)\n[Únete al Discord](https://discord.gg/X3aDcdk9c3)"
        }
      ],
      "footer": {
        "text": "Zoraq · Asistente de IA de escritorio"
      },
      "timestamp": "2026-12-28T12:00:00.000Z"
    }
  ]
}
```

Notas:

- El color `3718648` es el azul cielo de Zoraq (`#38bdf8`).
- Cambia `timestamp` por la fecha del anuncio si quieres que Discord muestre la hora exacta.
- Si publicas el anuncio otro día, actualiza también el enlace de la release si cambia el tag.
