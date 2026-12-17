# Seguridad

## Claves y datos

- Zoraq no incluye claves de API reales.
- Las claves de los proveedores se guardan cifradas en local con `safeStorage` de Electron, en la carpeta de datos del usuario.
- No subas nunca `providers.json`, `.env`, archivos de registro ni certificados al repositorio.
- Antes de hacer commit, ejecuta `npm run check`: falla si detecta claves con formato real.

## Informar de una vulnerabilidad

No publiques vulnerabilidades en issues públicos. Abre un aviso privado en la pestaña **Security → Advisories** del repositorio o escribe al responsable del proyecto indicando:

- Versión afectada.
- Pasos para reproducirlo.
- Impacto y posible solución.

Se responderá lo antes posible y se publicará una actualización cuando esté corregido.
