# The docs as a static site on unprivileged nginx, port 8080. About 20 MB to download (76 MB on disk).
# Adapted from an earlier docs image.
#   docker build -t my-docs .
#   docker run -p 8080:8080 my-docs
# To build another site in this repo, such as the example:
#   docker build --build-arg DRIFTLESS_ROOT=examples/open-webui -t my-docs .
# To include internal tabs (for a docs team), add --build-arg DRIFTLESS_INTERNAL=1.
FROM node:24-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG DRIFTLESS_ROOT=.
ARG DRIFTLESS_INTERNAL=
ARG SITE_URL=
ENV DRIFTLESS_ROOT=$DRIFTLESS_ROOT DRIFTLESS_INTERNAL=$DRIFTLESS_INTERNAL SITE_URL=$SITE_URL
RUN npm run build && cp -r "$DRIFTLESS_ROOT/dist" /out

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /out /usr/share/nginx/html
EXPOSE 8080
