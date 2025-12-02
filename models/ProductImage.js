import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modelo ProductImage - Imágenes de galería de productos
 *
 * Almacena múltiples imágenes por producto:
 * - Imagen principal (PNG para visor 360°): is_main = true, sort_order = 0
 * - Imágenes de galería (normales): is_main = false, sort_order = 1-4
 */
const ProductImage = sequelize.define('ProductImage', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  product_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'products',
      key: 'id'
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
  },
  image_url: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: {
        msg: 'La URL de la imagen es requerida'
      }
    }
  },
  is_main: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Indica si es la imagen principal del producto (PNG para 360°)'
  },
  sort_order: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    validate: {
      min: {
        args: [0],
        msg: 'El orden no puede ser negativo'
      }
    },
    comment: 'Orden de visualización: 0 = principal, 1-4 = galería'
  }
}, {
  tableName: 'product_images',
  timestamps: true,
  underscored: true,
  indexes: [
    {
      fields: ['product_id']
    },
    {
      fields: ['product_id', 'sort_order']
    },
    {
      fields: ['product_id', 'is_main']
    }
  ]
});

export default ProductImage;
