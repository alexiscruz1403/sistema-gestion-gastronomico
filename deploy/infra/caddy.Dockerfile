# syntax=docker/dockerfile:1.7
# Caddy estático con DNS de Cloudflare. Scratch evita conservar otro binario de Caddy en una capa.
FROM caddy:2-builder AS builder
ENV CGO_ENABLED=0
# Un override reemplaza TODOS los flags por defecto de xcaddy: conservar stripping y los tags.
# Las zonas horarias embebidas evitan copiar el árbol de tzdata al runtime.
ENV XCADDY_GO_BUILD_FLAGS="-ldflags '-w -s' -trimpath -tags nobadger,nomysql,nopgx,timetzdata"
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    xcaddy build --with github.com/caddy-dns/cloudflare

FROM alpine:3.23 AS files
RUN apk add --no-cache ca-certificates mailcap \
  && mkdir -p /config/caddy /data/caddy /etc/caddy /srv \
  && chmod 1777 /config/caddy /data/caddy

FROM scratch AS runtime
ENV PATH=/usr/bin XDG_DATA_HOME=/data XDG_CONFIG_HOME=/config
COPY --from=files /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
COPY --from=files /etc/mime.types /etc/mime.types
COPY --from=files /config /config
COPY --from=files /data /data
COPY --from=files /etc/caddy /etc/caddy
COPY --from=files /tmp /tmp
COPY --from=builder /usr/bin/caddy /usr/bin/caddy
WORKDIR /srv
EXPOSE 80 443 443/udp 2019
CMD ["/usr/bin/caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
