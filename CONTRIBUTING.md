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

- Un PR por funcionalidad y por repositorio. Si el cambio afecta también a `openECOE-API` o a `docker`, abre un PR en cada uno y enlaza los otros en la descripción.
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
