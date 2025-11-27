import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Volume = sequelize.define('Volume', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  type_volume_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'type_volumes',
      key: 'id'
    }
  }
}, {
  tableName: 'volumes',
  underscored: true
});

export default Volume;
