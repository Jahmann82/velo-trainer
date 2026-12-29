FROM node:24-alpine
WORKDIR /app
COPY server/server.js /app/server/server.js
COPY index.html sw.js manifest.json INSTALL.md README.md CHANGELOG.md /app/
COPY icons /app/icons
COPY vendor /app/vendor
COPY assets /app/assets
ENV DATA_DIR=/data PORT=8787 APP_DIR=/app
RUN mkdir -p /data && chown node:node /data
VOLUME /data
EXPOSE 8787
USER node
HEALTHCHECK --interval=60s --timeout=5s CMD wget -qO- http://127.0.0.1:8787/api/health || exit 1
CMD ["node", "/app/server/server.js"]
