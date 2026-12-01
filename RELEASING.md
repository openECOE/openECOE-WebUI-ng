# Publicación de versiones

La versión es común a los tres repositorios (`openECOE-API`, `openECOE-WebUI-ng` y `docker`). La próxima es `v1.1.0`.
Las imágenes se publican en Docker Hub desde la CI al hacer push de ramas o tags:

| Evento | Etiquetas publicadas (`openecoe/webui`) |
|---|---|
| push a `main` (durante la transición, también `develop`) | `:develop` y `:sha-<7>` |
| tag `vX.Y.Z-rc.N` | `:X.Y.Z-rc.N` y `:uat` |
| tag `vX.Y.Z` | `:X.Y.Z` y `:latest` |
| pull request | nada (solo build) |

Tras publicar, la WebUI lanza el workflow de la imagen one-for-all en `openECOE/docker` con la misma versión.

## 1. Candidata a UAT

Con `main` al día y la CI en verde, en **cada uno de los tres repos**:

```
git checkout main && git pull
git tag -a v1.1.0-rc.1 -m "v1.1.0-rc.1"
git push origin v1.1.0-rc.1
```

Comprueba que en Docker Hub existen `openecoe/webui:1.1.0-rc.1` y que `:uat` apunta a ella (igual con `api` y `one-for-all`). UAT la recoge de `:uat`.
Si hay que corregir algo, arregla en `main` y crea `v1.1.0-rc.2`.

## 2. Publicación en producción

Con la candidata validada, crea el tag final **sobre el mismo commit** que la candidata, en los tres repos:

```
git tag -a v1.1.0 -m "v1.1.0" v1.1.0-rc.1^{commit}
git push origin v1.1.0
```

Se publican `:1.1.0` y `:latest`; producción recoge `:latest`. Actualiza `CHANGELOG.md` (mueve `[Unreleased]` a la versión) antes de la candidata.

## 3. Corrección urgente

Si hay que corregir una versión ya publicada sin llevar lo nuevo de `main`:

```
git checkout -b release/1.1 v1.1.0
# aplica la corrección (cherry-pick desde main si ya está allí)
git push origin release/1.1
git tag -a v1.1.1-rc.1 -m "v1.1.1-rc.1"   # y luego v1.1.1 tras validar
git push origin v1.1.1-rc.1
```

Después lleva la corrección a `main` mediante PR si aún no está.
