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
  }
}, {
  tableName: 'type_volumes',
  underscored: true
});

export default TypeVolume;
