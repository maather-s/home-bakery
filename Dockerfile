# Stage 1: Build React frontend
FROM node:24-bookworm-slim AS client-build
 
WORKDIR /app/client
 
COPY client/package*.json ./
 
RUN npm ci
 
COPY client/ ./
 
RUN npm run build
 
 
# Stage 2: Prepare Express backend
FROM node:24-bookworm-slim
 
WORKDIR /app/server
 
ENV NODE_ENV=production
ENV PORT=10000
 
COPY server/package*.json ./
 
RUN MONGOMS_DISABLE_POSTINSTALL=1 npm ci --omit=dev
 
COPY server/ ./
 
COPY --from=client-build /app/client/dist /app/client/dist
 
USER node
 
EXPOSE 10000
 
CMD ["node", "index.js", "--serve-client"]