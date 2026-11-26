# AGENTS.md — openECOE-WebUI-ng

Interfaz web de openECOE (Universidad Miguel Hernández de Elche). SPA Angular que consume
la API REST de `openECOE-API`.

## Stack

- **Angular 11.2** y TypeScript 4.0, RxJS 6.6, estilos en LESS.
- **Node 22** y **yarn**. El Dockerfile y el CI compilan con Node 22 y `NODE_OPTIONS=--openssl-legacy-provider` (Angular 11 lo necesita con OpenSSL 3); sin esa variable el build falla. El lockfile válido es `yarn.lock` (`yarn install --frozen-lockfile`); no hay `package-lock.json`.
- Tests unitarios con Karma/Jasmine; e2e con Protractor (`e2e/`).

## Estructura (`src/app/`)

- `modules/`: módulos funcionales por área; `components/`: componentes compartidos.
- `services/`, `models/`, `guards/`, `interceptors/`, `pipes/`, `constants/`, `core/`.
- `app.resources.ts`: recursos de la API (cliente Potion). `app-routing.module.ts`: rutas.
- `src/environments/`: configuración por entorno. La URL del backend sale de `BACKEND_URL`.

## Comandos

```
yarn install --frozen-lockfile
export NODE_OPTIONS=--openssl-legacy-provider
yarn build --configuration=production   # lo que hace el CI
yarn lint                                           # hoy falla en develop (~1.280 avisos de estilo ya existentes)
yarn test --watch=false --browsers=ChromeHeadless   # necesita Chrome; el CI no lo ejecuta
yarn start                                          # ng serve en http://localhost:4200
```

## Reglas de código

- Seguir `tslint.json` y `.editorconfig`. No reformatear ficheros que no se tocan.
- Un modelo o servicio nuevo va en `models/` / `services/`; las llamadas a la API pasan siempre por los recursos de `app.resources.ts` y los servicios, no directamente desde los componentes.
- Los cambios de contrato de la API vienen de `openECOE-API`: no inventar campos; si falta uno, indicarlo como bloqueo.
- No introducir dependencias nuevas sin necesidad: Angular 11 limita las versiones compatibles.
- Textos de la interfaz y documentación en español. Decir «estudiante/estudiantado», no «alumno/alumnado».

## Git y CI

- Ramas: `master` (estable), `develop`, `uat`.
- Mensajes de commit en español, concisos, en imperativo.
- El CI (`.github/workflows/openecoe-webui-actions.yml`) compila en producción y publica la imagen `openecoe/webui`.
