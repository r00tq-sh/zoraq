# Guía de instalación y uso de Zoraq

Esta guía explica cómo instalar Zoraq en Windows y Linux, configurar la IA, usar el chat, el modo Live, el dictado, las palmadas y las actualizaciones.

## 1. Descargar Zoraq

Las versiones publicadas están en la página de **Releases** del repositorio:

```
https://github.com/r00tq-sh/zoraq/releases
```

Sustituye `r00tq-sh` por la cuenta real donde esté publicado el proyecto.

### Windows

1. Descarga el archivo `Zoraq-<versión>-portable.exe`.
2. Ábrelo con doble clic. Es una versión portable: no necesita instalación.
3. Windows puede mostrar un aviso de SmartScreen porque el ejecutable no está firmado. Pulsa **Más información → Ejecutar de todas formas**.

### Linux

Elige uno de los archivos de la release:

- **AppImage** (recomendado para cualquier distribución):

```bash
chmod +x Zoraq-*.AppImage
./Zoraq-*.AppImage
```

- **Debian / Ubuntu (`.deb`)**:

```bash
sudo apt install ./zoraq_*.deb
```

- **Archivo comprimido (`.tar.gz`)**:

```bash
tar -xzf Zoraq-*.tar.gz
./Zoraq-*/zoraq
```

En Wayland o si el icono de bandeja no aparece, prueba a iniciar la AppImage con `--ozone-platform=x11`.

## 2. Primer inicio

Al abrir Zoraq aparece el **dock superior centrado**. Desde ahí puedes abrir:

- **Chat**: conversación con la IA.
- **Live**: conversación por voz en tiempo real.
- **Ajustes**: apariencia, proveedor de IA, modelo, voz, idioma y comportamiento.

En la primera apertura se muestra el **Asistente inicial** en 3 pasos: aspecto e idioma, proveedor u Ollama con prueba de conexión, y opciones finales. Puedes cerrarlo con **Omitir** (o `Esc`) sin bloquear el uso local con Ollama, y reabrirlo cuando quieras desde **Ajustes → Datos y soporte → Asistente inicial**. Al guardarlo se aplican el tema, el acento, el idioma, el proveedor y el modelo al dock, y la API Key se guarda cifrada con `safeStorage`.

Si no hay ninguna IA configurada, el chat muestra una tarjeta clara con botones para **Ir a Ajustes**, **Usar Ollama local** o **Escribir ejemplo**. Puedes usar:

- Una clave de **Gemini**, **ChatGPT** o **Claude**.
- **Ollama** con modelos locales, sin clave.
- Un **endpoint compatible con OpenAI** con su URL y clave.

## 3. Configurar la IA

1. Abre **Ajustes** y busca la sección **Proveedor de IA**.
2. Elige el proveedor activo en la lista.
3. Rellena sus datos:
   - **API Key**: tu clave del proveedor. En Ollama es opcional.
   - **URL base**: normalmente ya viene rellena; cámbiala si usas un proxy o servidor propio.
   - **Modelo**: escribe el nombre del modelo o deja el que viene por defecto.
   - **Temperatura**, **Tono** e **Idioma**: personalizan las respuestas.
4. Pulsa **Probar conexión** para comprobar la clave y **Guardar** para aplicar los cambios.

Las claves se guardan cifradas en tu equipo, en la carpeta de datos de Zoraq. No se suben al repositorio de GitHub.

### Proveedores disponibles

| Proveedor | Clave | URL base por defecto | Voz / dictado |
| --- | --- | --- | --- |
| Gemini (Google) | Sí | La de Google | Sí (voz neuronal y transcripción) |
| ChatGPT (OpenAI) | Sí | `https://api.openai.com/v1` | Dictado con Whisper; voz del sistema |
| Claude (Anthropic) | Sí | `https://api.anthropic.com/v1` | Voz del sistema; sin dictado |
| Ollama (modelos locales) | No | `http://127.0.0.1:11434` | Solo chat |
| Compatible OpenAI | Sí | La de tu servidor | Depende del servidor |

### Modelos locales con Ollama

1. Instala Ollama desde <https://ollama.com>.
2. Descarga un modelo:

```bash
ollama pull llama3.2
ollama list
```

3. Deja Ollama abierto o ejecuta `ollama serve`.
4. En **Ajustes → Proveedor de IA**, elige **Ollama (Local)**.
5. Deja la URL `http://127.0.0.1:11434` y pulsa **Guardar**.
6. Escribe el nombre del modelo instalado en el campo **Modelo** (por ejemplo `llama3.2`).

## 4. Usar el chat

- Escribe en el cuadro de texto y pulsa el botón de enviar o `Enter`.
- Puedes adjuntar archivos o imágenes con el clip o arrastrándolos a la ventana.
- Si activas **Leer respuestas en voz alta** en Ajustes, Zoraq lee cada respuesta.
- El historial se guarda en local si está activado en Ajustes. Usa la lupa o `Ctrl/Cmd + F` para buscar dentro de la conversación.
- El botón **+** de la cabecera crea una conversación nueva.
- En **Ajustes → Personalidad de Zoraq** puedes elegir los presets **Código**, **Traducción**, **Resumen** o **Correo**, o escribir tus propias instrucciones.
- **Atajos**: pulsa `Ctrl/Cmd + K` para ver el panel de atajos (`Enter` enviar, `Shift+Enter` nueva línea, `Ctrl/Cmd + Shift + N` nuevo chat, `Ctrl/Cmd + 1/2` cambiar entre Chat y Live, `Esc` cerrar ventanas emergentes). Los Ajustes se abren con la rueda dentada del dock.

## 4.1 Acciones del sistema, permisos y soporte

- En **Ajustes → Acciones del sistema** puedes activar o desactivar: abrir aplicaciones, cambiar el volumen, hacer capturas y ejecutar comandos. Empiezan todas desactivadas.
- Cada acción pide confirmación antes de ejecutarse. Si intentas usarla desactivada, el chat te indica cómo activarla.
- Cuando hay alguna activa, la cabecera muestra un indicador con el número de acciones activas.
- **Datos y soporte** permite **exportar** e **importar configuración** (siempre sin API Keys), **copiar un diagnóstico** sanitizado y **abrir el asistente**.
- La importación ignora cualquier clave que venga en el archivo y conserva la que ya tengas guardada cifrada.

## 4.2 Asistente del equipo: pantalla, ratón e internet

En **Ajustes → Asistente del equipo** puedes activar estas opciones (empiezan desactivadas):

- **Ver mi pantalla**: Zoraq recibe una captura de la pantalla principal al empezar cada mensaje y después de cada paso, para saber dónde está cada cosa.
- **Usar ratón y teclado**: Zoraq puede mover el ratón, hacer clic, arrastrar, usar la rueda, pulsar teclas y escribir texto.
- **Buscar en internet**: Zoraq puede buscar en la web (DuckDuckGo), leer el texto de una página y abrir URLs en tu navegador. Con Gemini también puede usar la búsqueda de Google al responder.
- **Pedir confirmación antes de actuar** (activado por defecto): antes de tocar el ratón, el teclado o abrir una URL, Zoraq muestra un aviso con lo que va a hacer y espera a que pulses **Permitir**. Desactívalo solo si te fía de la IA.

Cómo se usa:

1. Escribe o di en **Live** algo como «busca en internet el tiempo de mañana», «abre el bloc de notas y escribe mi lista de la compra» o «mira mi pantalla y explícame qué error sale».
2. Si hace más de un paso, verás en el chat una línea con cada acción (⚙︎) y tu pantalla se vuelve a mirar después de cada paso.
3. Para parar una tarea, pulsa **Esc** con el panel delante o el botón **Detener y volver al chat** si estás en modo Live.

Límites y avisos:

- Zoraq solo ve y controla la **pantalla principal** (el monitor con el escritorio principal).
- El modelo debe entender imágenes: usa Gemini, ChatGPT (GPT-4o o superior), Claude o un modelo local con visión en Ollama. Si no, las capturas darán error.
- En Windows usa PowerShell (ya viene en el sistema). En Linux, el control de ratón y teclado necesita `xdotool`: `sudo apt install xdotool`. En macOS solo funcionan la búsqueda y la lectura de páginas.
- Cada tarea hace como máximo 6 pasos de acciones; si necesita más, pídeselo otra vez.
- Mientras la IA decide, tu texto, tus archivos y las capturas se envían al proveedor de IA elegido, igual que en el chat normal. Las capturas se borran del historial al terminar cada turno.

## 4.3 Google Workspace: Calendar, Gmail, Tasks, Drive, Docs y Contacts

En **Ajustes → Integraciones → Google** puedes conectar Zoraq con tu cuenta de Google. Todos los interruptores empiezan desactivados y los permisos se piden a Google **solo para los que actives**.

### Preparar Google Cloud Console (una sola vez)

1. Entra en <https://console.cloud.google.com/> y crea un proyecto (por ejemplo `Zoraq`).
2. En **APIs y servicios → Biblioteca**, activa estas APIs (busca el nombre exacto):
   - **Google Calendar API**
   - **Gmail API**
   - **Google Tasks API**
   - **Google Drive API**
   - **Google Docs API**
   - **Google Sheets API**
   - **People API** (para Contacts)
3. En **APIs y servicios → Pantalla de consentimiento de OAuth** (OAuth consent screen):
   - Elige tipo **Externo** (External) si usas una cuenta personal de Gmail.
   - Rellena el nombre de la aplicación, el correo de soporte y el correo del desarrollador.
   - En **Usuarios de prueba** (Test users), pulsa **Añadir usuarios** y escribe tu propio correo de Gmail. Mientras la app esté en modo **Testing**, Google solo deja entrar a las cuentas de esa lista.
   - Guarda. No hace falta publicar la app para usarla tú.
4. En **APIs y servicios → Credenciales**, pulsa **Crear credenciales → ID de cliente de OAuth** y elige **Aplicación de escritorio** (Desktop app).
5. Pulsa **Descargar JSON**. Ese archivo es tu `credentials.json`.

### Conectar Zoraq

1. En Zoraq abre **Ajustes → Integraciones → Google**.
2. Pulsa **Importar credentials.json** y elige el archivo descargado, o escribe a mano el **Client ID** (y el **Client Secret** si tu cliente lo tiene).
3. Activa solo los interruptores que quieras usar y pulsa **Conectar con Google**.
4. Se abre el navegador. Inicia sesión con tu cuenta y acepta los permisos. Al terminar, la página avisa de que ya puedes cerrarla.
5. Vuelve a Zoraq: verás **Conectado como tu-correo@gmail.com**.

Si activas un interruptor nuevo estando conectado, vuelve a pulsar **Conectar con Google** para conceder el permiso nuevo (se añade al permiso que ya tenías).

### Interruptores y permisos que pide cada uno

| Interruptor | Permiso de Google | Acciones del asistente |
| --- | --- | --- |
| Leer calendario | `calendar.readonly` | `calendar_list_events` |
| Crear y editar eventos | `calendar.events` | `calendar_create_event`, `calendar_update_event`, `calendar_delete_event` |
| Leer correos | `gmail.readonly` | `gmail_search_emails`, `gmail_read_email` |
| Redactar borradores y enviar correos | `gmail.compose`, `gmail.send` | `gmail_create_draft`, `gmail_send_email` |
| Google Tasks (ver y crear tareas) | `tasks` | `tasks_list`, `tasks_create`, `tasks_complete` |
| Google Drive (buscar y leer archivos) | `drive.readonly` | `drive_search_files`, `drive_read_file` |
| Crear notas en Google Docs | `drive.file` | `docs_create_note` |
| Buscar contactos (para autocompletar correos) | `contacts.readonly` | `contacts_search` |

Las acciones de lectura se hacen directamente si el interruptor está activo. Las que crean, editan, envían o borran algo (incluidos borradores, tareas, eventos y notas) **siempre piden confirmación** antes de ejecutarse.

### Seguridad y desconexión

- El **access token** y el **refresh token** se guardan cifrados solo con `safeStorage` en `%APPDATA%\Zoraq\google.json` (Linux: `~/.config/Zoraq`, macOS: `~/Library/Application Support/Zoraq`). El Client Secret también se guarda cifrado.
- Zoraq usa un servidor local temporal en `http://127.0.0.1:<puerto>` y PKCE para recibir la respuesta de Google. No hay ningún servidor externo intermedio.
- **Desconectar** revoca el acceso en Google y borra los tokens del equipo. El Client ID se conserva para volver a conectar sin buscar el archivo.
- El informe de diagnóstico solo indica si Google está conectado y qué interruptores están activos; nunca incluye tokens, correo ni contenido.
- `credentials.json` y `google.json` están en `.gitignore` y `scripts/check.mjs` falla si encuentra credenciales o tokens en el repositorio.

### Límites

- `drive_read_file` lee Google Docs, hojas de cálculo (en CSV), presentaciones y archivos de texto. Un PDF se puede buscar, pero no extraer su texto.
- Las respuestas y los correos se envían al proveedor de IA que tengas elegido en Ajustes.
- El modelo debe devolver las acciones en JSON. Los modelos locales pequeños de Ollama pueden fallar al encadenar varias; con Gemini, ChatGPT o Claude funciona mejor.

## 5. Voz, Live y palmadas

- **Dictado**: pulsa el micrófono del chat para hablar y enviar el texto.
- **Modo Live**: abre **Live** en el dock para hablar con Zoraq. Zoraq escucha, responde y puede leer la respuesta en voz alta.
- **Palmadas**: si están activadas, una palmada abre el dictado por voz en el chat.
- **Atajo global**: `Ctrl+Shift+Space` abre el chat desde cualquier ventana.
- El atajo de texto seleccionado permite enviar texto marcado en otra aplicación.

> Ollama solo admite chat. El modo Live y el dictado necesitan Gemini o ChatGPT.

## 6. Actualizaciones

Las versiones nuevas se publican en la página de **Releases** del repositorio:

```
https://github.com/r00tq-sh/zoraq/releases
```

Descarga el archivo de tu sistema y sustituye el anterior. Tus claves y ajustes se conservan en la carpeta de datos de Zoraq.

## 7. Privacidad y datos

- La configuración se guarda en la carpeta de datos del usuario:
  - Windows: `%APPDATA%\Zoraq`
  - Linux: `~/.config/Zoraq`
  - macOS: `~/Library/Application Support/Zoraq`
- Las claves de IA y los tokens de Google se cifran con el almacén del sistema cuando está disponible (`safeStorage`).
- Los registros están en `logs/zoraq.log` y las claves se ocultan antes de escribir. El diagnóstico copiado no incluye claves, URLs ni rutas del equipo.
- La configuración exportada nunca incluye API Keys.
- Con Ollama, las conversaciones no salen de tu equipo.

## 8. Problemas frecuentes

- **No aparecen modelos de Ollama**: comprueba que Ollama está abierto y que tienes modelos con `ollama list`.
- **Error de clave**: revisa que la clave corresponde al proveedor elegido y que la URL base es correcta. Usa **Probar conexión**.
- **No se oye la voz**: en Windows se usa la voz neuronal de Gemini si hay clave o la voz del sistema; revisa el volumen y la voz instalada.
- **Linux no abre la AppImage**: ejecuta `chmod +x Zoraq-*.AppImage` y, si usas Wayland, prueba `./Zoraq-*.AppImage --ozone-platform=x11`.
