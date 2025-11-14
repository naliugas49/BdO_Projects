# Dockerfile (raíz del proyecto)
# Etapa de construcción del frontend
FROM node:20-alpine AS frontend-builder

WORKDIR /app

# Instalar dependencias del frontend
COPY package*.json ./
RUN npm ci

# Copiar código fuente del frontend
COPY src/ ./src/
COPY public/ ./public/
COPY index.html ./
COPY vite.config.js ./

# Construir app estática
RUN npm run build

# Etapa del backend
FROM node:20-alpine AS backend

WORKDIR /app

# Instalar dependencias del backend
COPY server/package*.json ./server/
RUN cd server && npm ci --only=production

# Copiar backend
COPY server/ ./server/

# Etapa final: servidor estático + backend
FROM node:20-alpine AS final

WORKDIR /app

# Instalar serve
RUN npm install -g serve

# Copiar frontend construido
COPY --from=frontend-builder /app/dist ./dist

# Copiar backend
COPY --from=backend /app/server ./server

# Exponer puertos
EXPOSE 3000 3001

# Iniciar backend y frontend en paralelo
CMD sh -c "cd server && node server.js & serve -s dist -l 3000"