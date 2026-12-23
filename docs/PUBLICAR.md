# Cómo publicar Zoraq en GitHub

Esta guía explica cómo subir el proyecto por primera vez y publicar una versión descargable para Windows y Linux.

## 1. Crear el repositorio

Crea un repositorio vacío en GitHub llamado `zoraq`. Después, en tu equipo:

```bash
cd zoraq
git init -b main
git add .
git commit -m "chore: primera version publica de Zoraq 1.0.0"
```

Sustituye `tu-usuario` por tu usuario u organización real de GitHub:

```bash
git remote add origin https://github.com/tu-usuario/zoraq.git
git push -u origin main
```

También puedes crear y subir el repositorio con GitHub CLI:

```bash
gh auth login
gh repo create tu-usuario/zoraq --public --source=. --remote=origin --push
```

## 2. Cambiar el usuario en los archivos del proyecto

Antes de publicar la release, sustituye `tu-usuario` por tu usuario real en:

- `package.json` (`homepage` y `repository`)
- `electron-builder.yml` (`publish.owner`)
- `src/main/updater.cjs` (`DEFAULT_MANIFEST_URL`)
- `README.md` y `docs/GUIA.md` (enlaces de descarga)

En Git Bash o Linux puedes hacerlo con `sed`:

```bash
sed -i 's/tu-usuario/TU_USUARIO_REAL/g' package.json electron-builder.yml src/main/updater.cjs README.md docs/GUIA.md
```

En macOS usa `sed -i ''`.

## 3. Publicar la primera versión (Windows + Linux)

El flujo `.github/workflows/build.yml` se ejecuta al subir un tag que empiece por `v`:

```bash
git tag -a v1.0.0 -m "Zoraq 1.0.0"
git push origin v1.0.0
```

GitHub Actions hará lo siguiente:

1. Comprobar la estructura y que no hay claves reales.
2. Empaquetar Windows (`.exe` portable) y Linux (AppImage, `.deb` y `.tar.gz`).
3. Crear la release `v1.0.0` y adjuntar los binarios.

Puedes seguir el progreso en la pestaña **Actions** del repositorio. Cuando termine, la release aparece en **Releases** y cualquier persona puede descargar los archivos.

## 4. Siguientes versiones

1. Cambia la versión en `package.json` y anota los cambios en `CHANGELOG.md`.
2. Crea un commit y un tag nuevo:

```bash
git add .
git commit -m "feat: mejoras para la version 1.0.1"
git tag -a v1.0.1 -m "Zoraq 1.0.1"
git push origin main
git push origin v1.0.1
```

3. La release se publica sola con los binarios nuevos.
4. Los usuarios verán la versión nueva en la página de **Releases** del repositorio y podrán descargarla.

## 5. Release manual (opcional)

Si no usas GitHub Actions, empaqueta en cada sistema y sube los archivos:

```bash
npm install
npm run dist:win     # en Windows
npm run dist:linux   # en Linux
gh release create v1.0.0 release/Zoraq-1.0.0-portable.exe release/*.AppImage release/*.deb release/*.tar.gz \
  --title "Zoraq 1.0.0" --notes-file CHANGELOG.md
```

## 6. Manifest propio (opcional)

Para publicar un manifiesto de versiones en tu propio servidor:

```bash
node scripts/make-manifest.mjs --base-url=https://tu-servidor.com/zoraq/v1.0.0
```

Sube `release/latest.json` y los binarios a esa URL. La interfaz actual no incluye pantalla de actualizaciones: las versiones se descargan desde Releases o desde ese manifiesto.
