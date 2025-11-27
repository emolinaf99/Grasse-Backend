import sequelize from '../config/database.js';
import { Order, OrderItem, ProductVariant } from '../models/associations.js';
import { Op } from 'sequelize';

/**
 * Script para cancelar órdenes pendientes que han expirado
 *
 * Este script cancela automáticamente las órdenes que:
 * - Estado: pending
 * - Estado de pago: pending
 * - Creadas hace más de X horas
 *
 * Y restaura el stock de los productos
 */

// Configuración: Tiempo de expiración en horas
const EXPIRATION_HOURS = 24; // 24 horas

async function cancelPendingOrders() {
  const transaction = await sequelize.transaction();

  try {
    console.log('🔄 Iniciando cancelación de órdenes pendientes...');

    // Calcular fecha límite
    const expirationDate = new Date();
    expirationDate.setHours(expirationDate.getHours() - EXPIRATION_HOURS);

    console.log(`⏰ Buscando órdenes pendientes creadas antes de: ${expirationDate.toISOString()}`);

    // Buscar órdenes pendientes expiradas
    // IMPORTANTE: Solo cancelar órdenes donde NO se haya iniciado el pago
    // (payment_id null significa que nunca llegaron a Mercado Pago)
    const expiredOrders = await Order.findAll({
      where: {
        status: 'pending',
        payment_status: 'pending',
        payment_id: null, // Solo cancelar si NO hay payment_id
        created_at: {
          [Op.lt]: expirationDate
        }
      },
      include: [{
        model: OrderItem,
        as: 'items'
      }],
      transaction
    });

    console.log(`📦 Órdenes encontradas: ${expiredOrders.length}`);

    if (expiredOrders.length === 0) {
      console.log('✅ No hay órdenes pendientes para cancelar');
      await transaction.commit();
      return;
    }

    // Procesar cada orden
    for (const order of expiredOrders) {
      console.log(`\n🔄 Procesando orden: ${order.order_number}`);

      // Restaurar stock de cada item
      for (const item of order.items) {
        try {
          // Buscar la variante del producto
          const variant = await ProductVariant.findOne({
            where: {
              product_id: item.product_id,
              // Necesitamos los IDs, pero están guardados como strings
              // Esto es una limitación del diseño actual
            },
            transaction
          });

          if (variant) {
            // Restaurar stock
            await variant.increment('stock', {
              by: item.quantity,
              transaction
            });

            console.log(`  ✅ Stock restaurado: Producto ${item.product_id} +${item.quantity}`);
          } else {
            console.log(`  ⚠️  Variante no encontrada para producto ${item.product_id}`);
          }
        } catch (err) {
          console.error(`  ❌ Error restaurando stock del producto ${item.product_id}:`, err.message);
        }
      }

      // Cancelar la orden
      await order.update({
        status: 'cancelled',
        notes: order.notes
          ? `${order.notes}\n[AUTO] Orden cancelada automáticamente por falta de pago (${new Date().toISOString()})`
          : `[AUTO] Orden cancelada automáticamente por falta de pago (${new Date().toISOString()})`
      }, { transaction });

      console.log(`  ✅ Orden ${order.order_number} cancelada`);
    }

    await transaction.commit();

    console.log('\n✅ Proceso completado exitosamente');
    console.log(`📊 Total de órdenes canceladas: ${expiredOrders.length}`);

  } catch (error) {
    await transaction.rollback();
    console.error('❌ Error cancelando órdenes pendientes:', error);
    throw error;
  }
}

// Ejecutar el script
cancelPendingOrders()
  .then(() => {
    console.log('\n🎉 Script finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Script falló:', error);
    process.exit(1);
  });
