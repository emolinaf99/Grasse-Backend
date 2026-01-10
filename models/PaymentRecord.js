import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modelo PaymentRecord
 * Registra abonos/pagos parciales para cuentas por cobrar
 */
const PaymentRecord = sequelize.define('PaymentRecord', {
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
    onDelete: 'CASCADE'
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    comment: 'Monto del abono'
  },
  receipt_url: {
    type: DataTypes.STRING(500),
    allowNull: false,
    comment: 'URL del comprobante de pago'
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Notas adicionales del pago'
  },
  registered_by: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'Usuario que registró el pago'
  }
}, {
  tableName: 'payment_records',
  underscored: true,
  timestamps: true
});

export default PaymentRecord;
