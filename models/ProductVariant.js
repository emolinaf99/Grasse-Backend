import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const ProductVariant = sequelize.define('ProductVariant', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  fragrance_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'fragrances',
      key: 'id'
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
  },
  category_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'categories',
      key: 'id'
    }
  },
  volume: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    comment: 'Cantidad/volumen del producto. Se combina con la unidad de medida de la categoría (ej: 30, 50, 100, 280)'
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0
    }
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
  stock: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    validate: {
      min: 0
    }
  },
  sku: {
    type: DataTypes.STRING(100),
    allowNull: true,
    unique: true
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'product_variants',
  underscored: true,
  indexes: [
    {
      unique: true,
      fields: ['fragrance_id', 'category_id', 'volume']
    },
    {
      fields: ['fragrance_id']
    },
    {
      fields: ['category_id']
    },
    {
      fields: ['volume']
    },
    {
      fields: ['is_active']
    }
  ]
});

export default ProductVariant;