# Contribuir a Zoraq

Gracias por tu interés. Estas son las reglas básicas.

## Antes de empezar

- Usa Node.js 20 o superior y npm.
- No subas claves de API reales, archivos `.env`, `providers.json` ni certificados.
- Prueba tus cambios en local con `npm start`.
- Ejecuta `npm run check` antes de abrir un pull request.

## Estilo

- Código y comentarios claros; interfaz y textos en castellano.
- Mantén la estética: negro profundo, gris oscuro y rojo carmesí.
- No añadas dependencias nuevas sin una razón clara.
- No cambies la estructura de carpetas sin actualizar la documentación.

## Proveedores nuevos

Los adaptadores están en `src/main/providers/`. Un adaptador nuevo debe implementar `chatStream`, `listModels`, `transcribeAudio` y `synthesizeSpeech`, y registrarse en `providers/index.cjs` y en `secure-store.cjs`.

## Pull requests

1. Haz un fork o una rama nueva.
2. Explica qué cambia y cómo lo has probado.
3. Adjunta captura si cambias la interfaz.
4. Comprueba que `npm run check` pasa.

## Seguridad

No publiques vulnerabilidades en issues públicas. Sigue [SECURITY.md](SECURITY.md).
