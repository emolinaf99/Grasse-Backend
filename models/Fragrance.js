import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Fragrance = sequelize.define('Fragrance', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    house_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'houses',
        key: 'id'
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE'
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
      validate: {
        notEmpty: {
          msg: 'El nombre de la fragancia es requerido'
        },
        len: {
          args: [2, 150],
          msg: 'El nombre debe tener entre 2 y 150 caracteres'
        }
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    gender: {
      type: DataTypes.ENUM('masculino', 'femenino', 'unisex'),
      allowNull: false,
      defaultValue: 'unisex',
      validate: {
        isIn: {
          args: [['masculino', 'femenino', 'unisex']],
          msg: 'El sexo debe ser masculino, femenino o unisex'
        }
      }
    },
    top_notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Notas de salida separadas por comas'
    },
    middle_notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Notas de corazón separadas por comas'
    },
    base_notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Notas de fondo separadas por comas'
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    is_featured: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    main_image: {
      type: DataTypes.STRING(255),
      allowNull: true
    }
  }, {
    tableName: 'fragrances',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['house_id', 'name', 'gender'],
        name: 'unique_fragrance_per_house_gender'
      },
      {
        fields: ['house_id']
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

export default Fragrance;
