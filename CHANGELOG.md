> Desde la versión 1.1.0 este fichero lo actualiza automáticamente un PR del bot tras cada versión publicada (git-cliff, ver `cliff.toml`).

# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]
### Added
- Autoasignación de estudiantado que lee todas las páginas, asigna en lotes y se protege ante doble ejecución (F1).
- Muestra el motivo del 409 al archivar o pasar a borrador una ECOE con cronómetros (F4).
- Muestra el resultado y los errores de la importación de planificadores (F8).
- Errores visibles en resultados e informes, y nota sobre imágenes incrustadas en la plantilla (F7).
- Flujo de contribución: `CONTRIBUTING.md`, plantilla de PR, `RELEASING.md` y CI con versiones por tags (F12).

### Changed
- Los puntos 0 son válidos en preguntas, opciones e importación CSV (F5).
- El nombre de la ECOE es único: validador normalizado y paginado, y 409 visible al crear, clonar, importar y renombrar (F6).
- Se guarda la plantilla antes de generar informes (F7).
- La pantalla de evaluación omite `ecoe/jobs` en sus cargas (F3).
- Actualizados `socket.io-client` (4), `mammoth` y resoluciones de dependencias vulnerables; compilación con Node 22 (F9).
- La CI publica `:develop` desde `main`, `:uat` desde tags `vX.Y.Z-rc.N` y `:latest` desde tags `vX.Y.Z` (F12).

## [0.1.0] - 2020-06-09
### Added
- Questions reorder with Drag and Drop items
- Allow to change question type between Unique Response and Multiple Response without lost options

### Changed
- Fix question order error when edit question

## [0.0.8] - 2020-03-04
### Changed
- Visual redesign
- Components reorder
- Hotfix problem with Property 'questionTypeOptions' is private

## [0.0.1] - 2019-06-04
### Added
- Angular UI initial version
