FROM node:22-slim

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --no-audit --no-fund

COPY . .
RUN rm -rf /app/src/assets /app/src/App.tsx && mv /app/src/src/* /app/src/ && rmdir /app/src/src
RUN cp /app/data/store.json /app/seed-store.json
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["sh", "-c", "mkdir -p /app/data/uploads && if [ ! -f /app/data/.seeded67 ]; then cp /app/seed-store.json /app/data/store.json && touch /app/data/.seeded67; fi && npm start"]
