import { Order, OrderItem } from '../models/Order.js';
import Product from '../models/Product.js';
import sequelize from '../config/database.js';

async function checkFragranceAmount() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conectado a la base de datos\n');

    // 1. Verificar productos con fragrance_amount
    console.log('📦 PRODUCTOS CON FRAGRANCE_AMOUNT:');
    const products = await Product.findAll({
      where: {
        fragrance_amount: { [sequelize.Sequelize.Op.not]: null }
      },
      attributes: ['id', 'name', 'volume', 'fragrance_amount'],
      limit: 5
    });
    console.log(JSON.stringify(products, null, 2));

    // 2. Verificar últimas órdenes
    console.log('\n📋 ÚLTIMAS 3 ÓRDENES:');
    const orders = await Order.findAll({
      order: [['created_at', 'DESC']],
      limit: 3,
      attributes: ['id', 'order_number', 'status', 'created_at']
    });
    console.log(JSON.stringify(orders, null, 2));

    // 3. Verificar order_items de la última orden
    if (orders.length > 0) {
      console.log('\n📝 ITEMS DE LA ÚLTIMA ORDEN:');
      const orderItems = await OrderItem.findAll({
        where: { order_id: orders[0].id },
        attributes: ['id', 'house_name', 'fragrance_name', 'volume', 'quantity', 'fragrance_amount']
      });
      console.log(JSON.stringify(orderItems, null, 2));
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkFragranceAmount();
