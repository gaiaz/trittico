FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.ts shared.ts ./
ENV HOST=0.0.0.0
ENV PORT=2567
USER node
EXPOSE 2567
CMD ["node", "server.ts"]
