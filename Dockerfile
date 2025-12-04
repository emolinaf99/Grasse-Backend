# Dockerfile para Grasse Backend
FROM node:18-bookworm

WORKDIR /app

# Instalar herramientas de compilación necesarias para bcrypt
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Copiar package.json y package-lock.json
COPY package*.json ./

# Limpiar caché de npm y reinstalar bcrypt desde cero
RUN npm cache clean --force && \
    npm install && \
    npm rebuild bcrypt --build-from-source

# Copiar el resto del código
COPY . .

# Crear directorios necesarios
RUN mkdir -p public/uploads/products public/uploads/houses public/uploads/fragrances logs

# Exponer puerto
EXPOSE 3001

# Comando para iniciar
CMD ["node", "App.js"]