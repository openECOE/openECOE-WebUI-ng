# Guía de contribución

Gracias por contribuir a openECOE WebUI.

> **Transición:** hasta que `master` pase a llamarse `main`, abre los PR contra `develop`.

## Flujo de trabajo

1. Haz un *fork* del repositorio y clónalo.
2. Crea una rama desde `main` (durante la transición, desde `develop`), con un nombre descriptivo: `feature/...` o `fix/...`.
3. Abre una *issue* antes de empezar algo grande, para acordar el enfoque.
4. Haz commits concisos, en español y en imperativo.
5. Abre un PR contra `main` (durante la transición, contra `develop`) usando la plantilla del repositorio.

Reglas del PR:

- Un PR por funcionalidad y por repositorio. Si el cambio afecta también a `openECOE-API` o a `openECOE-release`, abre un PR en cada uno y enlaza los otros en la descripción.
- No incluyas secretos (contraseñas, tokens, `.env` reales). La URL del backend sale de `BACKEND_URL`.
- No introduzcas dependencias nuevas sin necesidad: Angular 11 limita las versiones compatibles.
- Los textos de la interfaz y la documentación van en español. Se dice «estudiante/estudiantado», no «alumno/alumnado».
- Los cambios de contrato de la API se hacen en `openECOE-API`; no inventes campos.

## Construir y probar en local

```
yarn install --frozen-lockfile
export NODE_OPTIONS=--openssl-legacy-provider
yarn build --configuration=production   # lo mismo que ejecuta la CI en cada PR
yarn test --watch=false --browsers=ChromeHeadless   # necesita Chrome
yarn lint
```

La CI de cada PR (Node 22) solo ejecuta `yarn install --frozen-lockfile` y el build de producción.

**Deuda conocida:** Karma no arranca con Angular 11 + Node 22, y `yarn lint` falla hoy (~1.280 avisos de estilo ya existentes), por lo que ninguno de los dos entra en la CI. Aun así, ejecuta los tests en local cuando sea posible y no añadas avisos de lint nuevos en los ficheros que toques.

Las versiones y la publicación de imágenes se describen en [RELEASING.md](RELEASING.md).

## Título del PR y commits

Los PR se fusionan solo con *squash*: el **título del PR es el mensaje del commit en `main`**, y de él sale la versión y el registro de cambios. Debe seguir
[Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/): `tipo(ámbito opcional): descripción en español`. Lo comprueba el workflow
`pr-title.yml` y, si falla, explica el formato.

| Tipo | Uso | Efecto en la versión |
|---|---|---|
| `feat` | funcionalidad nueva | sube la menor (`1.1.0` → `1.2.0`) |
| `fix` | corrección de un error | sube el parche (`1.1.0` → `1.1.1`) |
| `perf` | mejora de rendimiento | sube el parche |
| `refactor`, `docs`, `test`, `build`, `ci`, `chore`, `revert` | sin cambio de comportamiento | no suben por sí solos |

Un cambio incompatible se marca con `!` tras el tipo (`feat(api)!: ...`) o con `BREAKING CHANGE:` en la descripción, y sube la mayor.

Ejemplos:

```
feat(planificador): elegir el orden de la autoasignación
fix(evaluacion): mostrar el motivo del 409 al archivar una ECOE
docs: actualizar la guía de contribución
```

Los commits intermedios del PR pueden ser libres (en español e imperativo), porque el squash los resume en el título.

## Firma DCO

Todos los commits deben llevar la línea `Signed-off-by: Nombre <correo>`, que se añade con:

```
git commit -s -m "feat(planificador): elegir el orden de la autoasignación"
```

Con ella certificas el [Developer Certificate of Origin 1.1](https://developercertificate.org/): que escribiste el cambio o tienes derecho a aportarlo con la
licencia del proyecto, y que aceptas que la contribución sea pública. Una app comprueba la firma en cada PR.

Para firmar commits que ya hiciste:

```
git rebase --signoff origin/main     # firma todos los commits de la rama
git push --force-with-lease
```

## Un PR por funcionalidad

Cada PR debe contener una sola funcionalidad o corrección, y es una unidad de revisión y de entrada en el registro de cambios. Si tu rama mezcla varias cosas,
sepáralas en PR distintos. Si la funcionalidad toca varios repositorios, abre un PR por repositorio y enlázalos entre sí.

---

# Configuración del entorno

## Requisitos
- [Visual Studio Code](https://code.visualstudio.com/)
- [node 16.20.2](https://nodejs.org/en/download/package-manager)
- [yarn](https://classic.yarnpkg.com/lang/en/docs/install/)

## Instalación
```
yarn install
```

## Lanzamiento
```
yarn run start
```

O si se quiere utilizar el modo debug en Visual Studio Code utilizar `Run and Debug (CTRL + Shift + D)` y lanzar `ng serve`

> Si se quiere utilizar otro navegador que no sea Google Chrome con el modo debug, cambiar la propiedad `"type"` en [launch.json](./.vscode/launch.json)

## Construir imágen de la Web

En el caso de haber realizado cambios y querer tener estos actualizados en el contenedor habrá que construir la imágen de la Web utilizando el script [build.sh](.docker/build.sh) o bien utilizando el comando manualmente:

```docker
docker build -t "openecoe/webui:<NOMBRE_TAG>" .
```
