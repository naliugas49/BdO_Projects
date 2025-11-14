# server/Dockerfile
FROM node:20-alpine

WORKDIR /app

# Copiar dependencias primero (para caché)
COPY package*.json ./

RUN npm ci --only=production

# Copiar código fuente
COPY . .

# Exponer puerto
EXPOSE 3001

# Comando para iniciar
CMD ["node", "server.js"]