# Seguridad

## Claves y datos

- Zoraq no incluye claves de API reales.
- Las claves de los proveedores se guardan cifradas en local con `safeStorage` de Electron, en la carpeta de datos del usuario (`providers.json`). Nunca se escriben en `localStorage` ni en el archivo de configuración del renderer; si una versión anterior dejó una clave ahí, se elimina al arrancar.
- El asistente inicial guarda la clave solo a través del puente nativo cifrado y marca la finalización con `zoraq_onboarded_v1` y un archivo local `onboarding.json` (sin secretos).
- La exportación de configuración (`Ajustes → Datos y soporte → Exportar configuración`) **nunca incluye API Keys**. La importación tampoco acepta claves: si un archivo trae una, se ignora y se conserva la clave cifrada que ya tenías para ese proveedor.
- No subas nunca `providers.json`, `.env`, archivos de registro ni certificados al repositorio.
- Antes de hacer commit, ejecuta `npm run check`: falla si detecta claves con formato real.

## Registros y diagnóstico

- Los registros (`logs/zoraq.log`) pasan por un filtro que oculta claves con formato de Google (`AIza…`), OpenAI (`sk-…`), Anthropic (`sk-ant-…`), cabeceras `Authorization: Bearer`, `x-goog-api-key`, parámetros `key=`, `api_key=`, `apikey` y `token=`.
- Nunca se escriben en el registro las claves completas ni el contenido de tus conversaciones o archivos.
- El botón **Copiar diagnóstico** genera un informe para incidencias con versión, sistema operativo, proveedor, modelo, estado de la clave (solo «configurada» o «no configurada»), última prueba de conexión, interfaz y acciones activas. No incluye claves, URLs ni rutas del equipo.

## Acciones del sistema

- Abrir aplicaciones, cambiar el volumen, hacer capturas y ejecutar comandos están **desactivadas por defecto**.
- Cada uso pide una confirmación explícita en el momento; los comandos piden además la confirmación del sistema operativo.
- Los ajustes muestran qué acciones están activas y la cabecera del panel incluye un indicador cuando hay alguna habilitada.

## Informar de una vulnerabilidad

No publiques vulnerabilidades en issues públicos. Abre un aviso privado en la pestaña **Security → Advisories** del repositorio o escribe al responsable del proyecto indicando:

- Versión afectada.
- Pasos para reproducirlo.
- Impacto y posible solución.

Se responderá lo antes posible y se publicará una actualización cuando esté corregido. Adjunta el informe de diagnóstico solo si no contiene datos personales.
