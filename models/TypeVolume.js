import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const TypeVolume = sequelize.define('TypeVolume', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  description: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true
  },
  abbreviation: {
    type: DataTypes.STRING(10),
    allowNull: false,
    comment: 'Abreviatura de la unidad (ml, gr, kg, etc.)'
  }
}, {
  tableName: 'type_volumes',
  underscored: true,
  timestamps: true
});

export default TypeVolume;
