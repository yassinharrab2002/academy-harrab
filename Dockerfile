FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends qrencode python3-reportlab fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY server/ server/
COPY migrations/ migrations/
COPY academy.enc ./
ENV NODE_ENV=production PORT=3000
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=6s --retries=3 --start-period=45s CMD ["node","-e","fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node","server/start.mjs"]
