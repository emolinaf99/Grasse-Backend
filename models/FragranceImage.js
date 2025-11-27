import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const FragranceImage = sequelize.define('FragranceImage', {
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
      comment: 'Indica si es la imagen principal de la fragancia'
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
      comment: 'Orden de visualización de las imágenes'
    }
  }, {
    tableName: 'fragrance_images',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['fragrance_id']
      },
      {
        fields: ['fragrance_id', 'sort_order']
      }
    ]
  });

export default FragranceImage;
