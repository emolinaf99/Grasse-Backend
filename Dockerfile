# ============================
# Etapa 1: BUILDER
# ============================
FROM node:18-alpine AS builder

WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./

# Instalar dependencias de producción
RUN npm ci --only=production

# ============================
# Etapa 2: PRODUCTION
# ============================
FROM node:18-alpine

WORKDIR /app

# Instalar wget para el healthcheck
RUN apk add --no-cache wget

# Crear usuario no-root
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copiar node_modules desde el builder
COPY --from=builder /app/node_modules ./node_modules

# Copiar código
COPY . .

# Crear directorios necesarios
RUN mkdir -p \
    public/uploads/products \
    public/uploads/houses \
    public/uploads/fragrances \
    logs \
    && chown -R nodejs:nodejs /app

USER nodejs

EXPOSE 3001

ENV NODE_ENV=production \
    PORT=3001

CMD ["node", "App.js"]