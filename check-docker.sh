#!/bin/bash

echo "======================================"
echo "DIAGNÓSTICO DOCKER - GRASSE DEV"
echo "======================================"
echo ""

echo "1. ESTADO DE LOS CONTENEDORES"
echo "--------------------------------------"
docker-compose -f docker-compose.dev.yml ps
echo ""

echo "2. LOGS DEL BACKEND (últimas 30 líneas)"
echo "--------------------------------------"
docker-compose -f docker-compose.dev.yml logs --tail 30 backend
echo ""

echo "3. LOGS DE MYSQL (últimas 20 líneas)"
echo "--------------------------------------"
docker-compose -f docker-compose.dev.yml logs --tail 20 mysql
echo ""

echo "4. TEST DE CONECTIVIDAD BACKEND -> MYSQL"
echo "--------------------------------------"
docker exec grasse_backend_dev ping -c 2 mysql 2>&1 || echo "No se puede hacer ping"
echo ""

echo "5. TEST DE PUERTO MYSQL 3306"
echo "--------------------------------------"
docker exec grasse_backend_dev nc -zv mysql 3306 2>&1 || echo "Puerto 3306 no accesible"
echo ""

echo "6. HEALTHCHECK DE MYSQL"
echo "--------------------------------------"
docker inspect grasse_mysql_dev --format='{{.State.Health.Status}}' 2>&1
echo ""

echo "======================================"
echo "FIN DEL DIAGNÓSTICO"
echo "======================================"
