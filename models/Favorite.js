import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modelo Favorite - Lista de favoritos para tienda de perfumes
 *
 * Un favorito es: Producto + Referencia elegida
 * Ejemplo: "Perfume 100ml Masculino" + "Sauvage (Dior)"
 *
 * El usuario guarda como favorito la combinación completa del producto
 * que le interesa, incluyendo la referencia/fragancia seleccionada
 */
const Favorite = sequelize.define('Favorite', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
  },
  product_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'products',
      key: 'id'
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
    comment: 'Producto base (ej: Perfume 100ml Masculino)'
  },
  fragrance_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'fragrances',
      key: 'id'
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
    comment: 'Referencia/aroma elegido (ej: Sauvage de Dior)'
  }
}, {
  tableName: 'favorites',
  underscored: true,
  indexes: [
    {
      unique: true,
      fields: ['user_id', 'product_id', 'fragrance_id'],
      name: 'unique_favorite'
    },
    {
      fields: ['user_id']
    },
    {
      fields: ['product_id']
    },
    {
      fields: ['fragrance_id']
    }
  ]
});

export default Favorite;