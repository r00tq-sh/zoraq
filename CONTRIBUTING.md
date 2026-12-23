# Contribuir a Zoraq

Gracias por tu interés. Estas son las reglas básicas.

## Antes de empezar

- Usa Node.js 20 o superior y npm.
- No subas claves de API reales, archivos `.env`, `providers.json` ni certificados.
- Prueba tus cambios en local con `npm start`.
- Ejecuta `npm run check` antes de abrir un pull request.

## Estilo

- Código y comentarios claros; interfaz y textos en castellano.
- Mantén el diseño minimalista actual: dock superior fijo y centrado, modo oscuro/claro, acentos personalizables y panel con Chat, Live y Ajustes. Evita añadir ruido visual.
- No añadas dependencias nuevas sin una razón clara.
- No cambies la estructura de carpetas sin actualizar la documentación.

## Seguridad y privacidad

- Las claves siguen cifradas en local con `safeStorage`; no las guardes en `localStorage` ni las escribas en registros o diagnósticos.
- La exportación e importación de configuración no deben incluir API Keys.
- Las acciones sensibles del sistema deben seguir desactivadas por defecto y pedir confirmación explícita.
- Los mensajes de registro pasan por `sanitizeLog`; si añades información nueva, no escribas secretos ni rutas personales.
- Sigue [SECURITY.md](SECURITY.md) para vulnerabilidades.

## Proveedores nuevos

Los adaptadores están en `src/main/providers/`. Un adaptador nuevo debe implementar `chatStream`, `listModels`, `transcribeAudio` y `synthesizeSpeech`, y registrarse en `providers/index.cjs` y en `secure-store.cjs`.

## Pull requests

1. Haz un fork o una rama nueva.
2. Explica qué cambia y cómo lo has probado.
3. Adjunta captura si cambias la interfaz.
4. Comprueba que `npm run check` pasa y que no hay claves en el diff.
