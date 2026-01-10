import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: true, // Permitir NULL para compras de invitados
    references: {
      model: 'users',
      key: 'id'
    }
  },
  order_number: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'processing', 'finished', 'shipped', 'delivered', 'cancelled'),
    defaultValue: 'pending'
  },
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  discount_amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  total: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  shipping_address: {
    type: DataTypes.JSON,
    allowNull: false
  },
  billing_address: {
    type: DataTypes.JSON,
    allowNull: true
  },
  delivery_method: {
    type: DataTypes.ENUM('envio', 'pickup'),
    defaultValue: 'envio'
  },
  payment_method: {
    type: DataTypes.ENUM('pse', 'mercadopago', 'wompi', 'efectivo', 'transferencia', 'credito'),
    allowNull: false
  },
  payment_responsible: {
    type: DataTypes.ENUM('Esteban', 'Susana', 'Javier'),
    allowNull: true,
    comment: 'Responsable del pago (solo para ventas manuales)'
  },
  payment_status: {
    type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded'),
    defaultValue: 'pending'
  },
  payment_preference_id: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'ID de preferencia de Mercado Pago'
  },
  payment_id: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'ID del pago en Mercado Pago'
  },
  payment_details: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: 'Detalles adicionales del pago (status_detail, payment_method_id, etc.)'
  },
  customer_email: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: {
      isEmail: true
    }
  },
  newsletter_consent: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  amount_paid: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: 'Total pagado (suma de abonos)'
  }
}, {
  tableName: 'orders',
  underscored: true
});

const OrderItem = sequelize.define('OrderItem', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  order_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'orders',
      key: 'id'
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
  },
  variant_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'product_variants',
      key: 'id'
    },
    comment: 'Referencia a la variante del producto (opcional para ventas manuales)'
  },
  house_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: 'Nombre de la casa/marca (guardado para historial)'
  },
  fragrance_name: {
    type: DataTypes.STRING(150),
    allowNull: false,
    comment: 'Nombre de la fragancia (guardado para historial)'
  },
  gender: {
    type: DataTypes.STRING(20),
    allowNull: false,
    comment: 'Sexo de la fragancia: masculino, femenino o unisex'
  },
  volume: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: 'Tamaño del producto (ej: 50ml, 100gr)'
  },
  category: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: 'Categoría del producto (ej: Perfumes, Cremas)'
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1
    }
  },
  unit_price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  total_price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  fragrance_amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Cantidad de fragancia (en gramos) necesaria para este producto'
  },
  fragrance_purchased: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Indica si la fragancia de este item ya fue pedida a proveedores'
  }
}, {
  tableName: 'order_items',
  underscored: true
});

export { Order, OrderItem };