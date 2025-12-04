#!/bin/bash

# Script para rebuild del backend en producción
# Ejecutar este script después de hacer cambios en el código

echo "🔨 Rebuilding backend container with latest changes..."

# Detener el contenedor actual
echo "⏹️  Deteniendo contenedor..."
docker-compose -f docker-compose.dev.yml down

# Limpiar caché de npm dentro del contenedor (opcional pero recomendado)
echo "🧹 Limpiando imágenes antiguas..."
docker rmi grasse_backend_dev 2>/dev/null || true

# Rebuild desde cero con --no-cache para asegurar que bcrypt se recompila
echo "🔨 Construyendo imagen desde cero..."
docker-compose -f docker-compose.dev.yml build --no-cache

# Iniciar contenedores
echo "🚀 Iniciando contenedores..."
docker-compose -f docker-compose.dev.yml up -d

# Esperar un momento para que inicie
echo "⏳ Esperando que el backend inicie..."
sleep 5

# Mostrar logs
echo "📋 Logs del backend:"
docker-compose -f docker-compose.dev.yml logs -f backend
