# Publicación de versiones

La versión es común a los tres repositorios (`openECOE-API`, `openECOE-WebUI-ng` y `openECOE-release`). **Las versiones se preparan y publican desde
[openECOE/openECOE-release](https://github.com/openECOE/openECOE-release); ver su `RELEASING.md`.**

Qué hace este repositorio (imagen `openecoe/webui`):

| Evento | Resultado |
|---|---|
| push a `main` (durante la transición, también `develop`) | publica `:develop` y `:sha-<7>` |
| tag `vX.Y.Z-rc.N` | compila y publica `:X.Y.Z-rc.N` y mueve `:uat` |
| tag `vX.Y.Z` (final) | **no compila ni publica nada**: `openECOE-release` retiqueta por digest la candidata como `:X.Y.Z` y `:latest` |
| pull request | nada (solo build) |

Cada imagen lleva las etiquetas OCI `org.opencontainers.image.version` y `org.opencontainers.image.revision`, y la variable de entorno `OPENECOE_VERSION`.
Tras publicar, el workflow lanza la construcción de la imagen one-for-all en `openECOE/openECOE-release` con la misma versión.
