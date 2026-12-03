# Node 22 LTS (node 16 ya no tiene soporte y las dependencias de compilación piden node 18 o posterior).
# El webpack 4 de Angular 11 usa md4: con OpenSSL 3 necesita el proveedor legacy.
FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NODE_OPTIONS=--openssl-legacy-provider

# install and cache app dependencies (exactamente las del yarn.lock)
COPY package.json package.json
COPY yarn.lock yarn.lock

RUN yarn install --frozen-lockfile

COPY . /app

ARG OPENECOE_VERSION=develop
ARG GIT_COMMIT=-
ARG OPENECOE_BUILD_DATE=-

# Fija la versión en el código y en assets/version.json
RUN printf "export const BUILD_VERSION = {version: '%s', commit: '%s', buildDate: '%s'};\n" "$OPENECOE_VERSION" "$GIT_COMMIT" "$OPENECOE_BUILD_DATE" > src/environments/version.ts \
 && printf '{"version": "%s", "commit": "%s", "build_date": "%s"}\n' "$OPENECOE_VERSION" "$GIT_COMMIT" "$OPENECOE_BUILD_DATE" > src/assets/version.json

RUN yarn build --configuration=production --output-path dist

FROM nginx:alpine as ngi

# Versión de la imagen (la pasa la CI desde el tag; develop si se compila a mano).
ARG OPENECOE_VERSION=develop
ENV OPENECOE_VERSION=$OPENECOE_VERSION

COPY --from=build /app/dist /usr/share/nginx/html
COPY .docker/deploy/90-envsubst-on-webui.sh /docker-entrypoint.d/90-envsubst-on-webui.sh
COPY .docker/nginx.conf  /etc/nginx/conf.d/default.conf

EXPOSE 80
