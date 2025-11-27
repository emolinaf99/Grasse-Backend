import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modelo Cart - Carrito de compras para tienda de perfumes
 *
 * Un item del carrito es: Producto + Referencia elegida
 * Ejemplo: "Perfume 100ml Masculino" + "Sauvage (Dior)"
 *
 * El stock es infinito (todo es bajo pedido), no hay validación de stock
 */
const Cart = sequelize.define('Cart', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
  },
  product_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'products',
      key: 'id'
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
    comment: 'Producto base elegido (ej: Perfume 100ml Masculino)'
  },
  fragrance_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'fragrances',
      key: 'id'
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
    comment: 'Referencia/aroma elegido (ej: Sauvage de Dior)'
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
    validate: {
      min: 1
    }
  }
}, {
  tableName: 'cart_items',
  underscored: true,
  indexes: [
    {
      unique: true,
      fields: ['user_id', 'product_id', 'fragrance_id'],
      name: 'unique_cart_item'
    },
    {
      fields: ['user_id']
    },
    {
      fields: ['product_id']
    },
    {
      fields: ['fragrance_id']
    }
  ]
});

export default Cart;