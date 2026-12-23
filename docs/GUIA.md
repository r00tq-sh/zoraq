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
- **Atajos**: pulsa `Ctrl/Cmd + K` para ver el panel de atajos (`Enter` enviar, `Shift+Enter` nueva línea, `Ctrl/Cmd + Shift + N` nuevo chat, `Ctrl/Cmd + 1/2/3` cambiar de pestaña, `Esc` cerrar ventanas emergentes).

## 4.1 Acciones del sistema, permisos y soporte

- En **Ajustes → Acciones del sistema** puedes activar o desactivar: abrir aplicaciones, cambiar el volumen, hacer capturas y ejecutar comandos. Empiezan todas desactivadas.
- Cada acción pide confirmación antes de ejecutarse. Si intentas usarla desactivada, el chat te indica cómo activarla.
- Cuando hay alguna activa, la cabecera muestra un indicador con el número de acciones activas.
- **Datos y soporte** permite **exportar** e **importar configuración** (siempre sin API Keys), **copiar un diagnóstico** sanitizado y **abrir el asistente**.
- La importación ignora cualquier clave que venga en el archivo y conserva la que ya tengas guardada cifrada.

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
- Las claves se cifran con el almacén del sistema cuando está disponible (`safeStorage`).
- Los registros están en `logs/zoraq.log` y las claves se ocultan antes de escribir. El diagnóstico copiado no incluye claves, URLs ni rutas del equipo.
- La configuración exportada nunca incluye API Keys.
- Con Ollama, las conversaciones no salen de tu equipo.

## 8. Problemas frecuentes

- **No aparecen modelos de Ollama**: comprueba que Ollama está abierto y que tienes modelos con `ollama list`.
- **Error de clave**: revisa que la clave corresponde al proveedor elegido y que la URL base es correcta. Usa **Probar conexión**.
- **No se oye la voz**: en Windows se usa la voz neuronal de Gemini si hay clave o la voz del sistema; revisa el volumen y la voz instalada.
- **Linux no abre la AppImage**: ejecuta `chmod +x Zoraq-*.AppImage` y, si usas Wayland, prueba `./Zoraq-*.AppImage --ozone-platform=x11`.
