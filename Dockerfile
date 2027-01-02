FROM node:26.15.1-bookworm-slim AS build
WORKDIR /source
RUN npm install --global npm@12.2.3
COPY .npmrc package.json package-lock.json ./
RUN npm ci
COPY index.html tsconfig.json vite.config.ts ./
COPY public/ public/
COPY src/ src/
# The release number and day for the menu. Without them the app shows that it is a local build.
ARG APP_BUILD=
ARG APP_DATE=
RUN APP_BUILD="$APP_BUILD" APP_DATE="$APP_DATE" npm run build

FROM caddy:2.11.9-alpine
RUN chown -R 10001:10001 /data /config
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /source/dist/ /srv/
USER 10001:10001
EXPOSE 8080
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
