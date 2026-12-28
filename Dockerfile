FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends qrencode python3-reportlab fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --chown=node:node package*.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY --chown=node:node server/ server/
COPY --chown=node:node migrations/ migrations/
COPY --chown=node:node academy.enc ./
ENV NODE_ENV=production PORT=3000
USER node
# Assert the production UID can read the whole shipped application, even
# when the Git checkout was created with umask 077.
RUN node -e "const fs=require('node:fs');const path=require('node:path');function walk(p){fs.accessSync(p,fs.constants.R_OK);if(fs.statSync(p).isDirectory())for(const n of fs.readdirSync(p))walk(path.join(p,n))}for(const p of ['server','migrations','academy.enc','package.json'])walk(p);console.log('ACADEMY_IMAGE_RUNTIME_READABLE')"
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=6s --retries=3 --start-period=45s CMD ["node","-e","fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node","server/start.mjs"]
