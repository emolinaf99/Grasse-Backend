import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modelo Product - Producto Base para tienda de perfumes
 *
 * Representa un producto físico (envase/empaque) como:
 * - Perfume 100ml Masculino
 * - Crema Hidratante 280gr Femenino
 * - Splash 200ml Unisex
 *
 * El precio es FIJO por producto base (no depende de la referencia/fragancia elegida)
 * Las imágenes son del producto (envase), no de la fragancia
 * El stock es infinito (todo es bajo pedido)
 */
const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    comment: 'Nombre del producto (ej: Perfume 100ml, Crema Hidratante 280gr)'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0
    },
    comment: 'Precio fijo del producto base'
  },
  discount_percentage: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 0,
    validate: {
      min: 0,
      max: 100
    }
  },
  final_price: {
    type: DataTypes.VIRTUAL,
    get() {
      const price = this.getDataValue('price');
      const discount = this.getDataValue('discount_percentage');
      return discount > 0 ? price - (price * discount / 100) : price;
    }
  },
  gender: {
    type: DataTypes.ENUM('masculino', 'femenino', 'unisex', 'todos'),
    allowNull: false,
    defaultValue: 'unisex',
    comment: 'Género del producto (afecta diseño del envase). "todos" permite cualquier fragancia.'
  },
  main_image: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'Imagen principal del producto'
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  is_featured: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  category_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'categories',
      key: 'id'
    },
    comment: 'Tipo de producto: Perfumes, Cremas, Splash, etc.'
  },
  volume: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Cantidad/volumen del producto. Se combina con la unidad de medida de la categoría (ej: 30, 50, 100, 280)'
  },
  fragrance_amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: null,
    comment: 'Cantidad de fragancia (en gramos) necesaria para elaborar este producto'
  }
}, {
  tableName: 'products',
  underscored: true,
  indexes: [
    {
      fields: ['category_id']
    },
    {
      fields: ['gender']
    },
    {
      fields: ['is_active']
    },
    {
      fields: ['is_featured']
    }
  ]
});

export default Product;