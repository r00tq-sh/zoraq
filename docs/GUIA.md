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
- **Ajustes**: proveedores, modelo, voz, atajos, actualizaciones, apariencia y datos.

Si no hay ninguna IA configurada, Zoraq te pide una clave de API. Puedes usar:

- Una clave de **Gemini**, **ChatGPT** o **Claude**.
- **Ollama** con modelos locales, sin clave.
- Un **endpoint compatible con OpenAI** con su URL y clave.

## 3. Configurar la IA

1. Abre **Ajustes → Proveedores de IA**.
2. Elige el proveedor activo en la lista.
3. Rellena sus datos:
   - **API Key**: tu clave del proveedor. En Ollama es opcional.
   - **URL base**: normalmente ya viene rellena; cámbiala si usas un proxy o servidor propio.
   - **Modelo**: puedes pulsar **Probar** y **Guardar proveedor** para cargar la lista de modelos disponibles.
   - **Temperatura**, **Tono** e **Idioma**: personalizan las respuestas.
4. Pulsa **Guardar proveedor**.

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
4. En **Ajustes → Proveedores de IA**, elige **Ollama (modelos locales)**.
5. Deja la URL `http://127.0.0.1:11434` y pulsa **Probar** o **Guardar proveedor**.
6. Elige el modelo en el selector de modelo del chat.

## 4. Usar el chat

- Escribe en el cuadro de texto y pulsa **Enviar** o `Enter`.
- Puedes adjuntar archivos o imágenes si el proveedor lo admite.
- Los botones de cada respuesta permiten copiar, guardar como `.md` o escuchar la respuesta.
- El historial se guarda en local si está activado en Ajustes.
- El botón **Nuevo chat** crea una conversación nueva.

## 5. Voz, Live y palmadas

- **Dictado**: pulsa el micrófono del chat para hablar y enviar el texto.
- **Modo Live**: abre **Live** en el dock para hablar con Zoraq. Zoraq escucha, responde y puede leer la respuesta en voz alta.
- **Palmadas**: si están activadas, una palmada abre el dictado por voz en el chat.
- **Atajo global**: `Ctrl+Shift+Space` abre el chat desde cualquier ventana.
- El atajo de texto seleccionado permite enviar texto marcado en otra aplicación.

> Ollama solo admite chat. El modo Live y el dictado necesitan Gemini o ChatGPT.

## 6. Actualizaciones

Abre **Ajustes → Actualizaciones**:

- Muestra la **versión actual**.
- Puedes dejar vacía la URL para usar el repositorio configurado o escribir otra.
- Pulsa **Buscar actualizaciones**: verás la versión nueva y el changelog.
- Pulsa **Descargar y aplicar** para bajar el archivo de tu sistema y abrirlo.

Fuentes admitidas:

- **GitHub Releases**: `https://api.github.com/repos/r00tq-sh/zoraq/releases/latest`.
- **Manifiesto JSON propio**: un archivo con `version`, `notes` y `assets`.

## 7. Privacidad y datos

- La configuración se guarda en la carpeta de datos del usuario:
  - Windows: `%APPDATA%\Zoraq`
  - Linux: `~/.config/Zoraq`
  - macOS: `~/Library/Application Support/Zoraq`
- Las claves se cifran con el almacén del sistema cuando está disponible.
- Los registros están en `logs/zoraq.log` y las claves se ocultan antes de escribir.
- Con Ollama, las conversaciones no salen de tu equipo.

## 8. Problemas frecuentes

- **No aparecen modelos de Ollama**: comprueba que Ollama está abierto y que tienes modelos con `ollama list`.
- **Error de clave**: revisa que la clave corresponde al proveedor elegido y que la URL base es correcta.
- **No se oye la voz**: en Windows se usa la voz neuronal de Gemini si hay clave o la voz del sistema; revisa el volumen y la voz instalada.
- **Linux no abre la AppImage**: ejecuta `chmod +x Zoraq-*.AppImage` y, si usas Wayland, prueba `./Zoraq-*.AppImage --ozone-platform=x11`.
- **Actualización no disponible**: indica la URL correcta del repositorio o del manifiesto en Ajustes.
