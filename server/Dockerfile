FROM node:26-slim
WORKDIR /app
RUN mkdir /data && chown node:node /data
COPY server.js ranking.js names.js admin.js ./
ENV HOST=0.0.0.0 PORT=3000 DB_PATH=/data/ranking.sqlite
VOLUME ["/data"]
USER node
CMD ["node", "server.js"]
