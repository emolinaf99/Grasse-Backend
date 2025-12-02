import User from './User.js';
import Category from './Category.js';
import Product from './Product.js';
import ProductImage from './ProductImage.js';
import Cart from './Cart.js';
import Favorite from './Favorite.js';
import { Order, OrderItem } from './Order.js';
// TypeVolume y Volume ya no se usan en el sistema simplificado
// pero mantenemos imports para compatibilidad temporal
import TypeVolume from './TypeVolume.js';
import Volume from './Volume.js';
import House from './House.js';
import Fragrance from './Fragrance.js';
import FragranceImage from './FragranceImage.js';

/**
 * MODELO DE DATOS - TIENDA DE PERFUMES
 *
 * Flujo del usuario:
 * 1. Ve productos (Perfume 100ml Masculino, Crema 280gr, etc.)
 * 2. Entra al detalle del producto
 * 3. Selecciona Casa (Dior, Chanel) en un dropdown
 * 4. Selecciona Referencia (Sauvage, Good Girl) filtrada por Casa
 * 5. Agrega al carrito o favoritos
 *
 * Relaciones principales:
 * - Product: producto base con precio fijo (Perfume 100ml Masculino)
 * - House: marca/casa de la fragancia original (Dior, Chanel)
 * - Fragrance: referencia/aroma inspirado (Sauvage, Good Girl)
 * - Cart/Favorite: combinación de Product + Fragrance elegida
 */

// ==========================================
// USER ASSOCIATIONS
// ==========================================
User.hasMany(Cart, { foreignKey: 'user_id', as: 'cartItems' });
User.hasMany(Favorite, { foreignKey: 'user_id', as: 'favorites' });
User.hasMany(Order, { foreignKey: 'user_id', as: 'orders' });

// ==========================================
// HOUSE & FRAGRANCE (Casas y Referencias)
// ==========================================
// House → Fragrances (una casa tiene muchas referencias)
House.hasMany(Fragrance, { foreignKey: 'house_id', as: 'fragrances' });

// Fragrance → House (una referencia pertenece a una casa)
Fragrance.belongsTo(House, { foreignKey: 'house_id', as: 'house' });

// Fragrance → Images (una referencia puede tener imágenes, aunque no se usan mucho)
Fragrance.hasMany(FragranceImage, { foreignKey: 'fragrance_id', as: 'images' });
FragranceImage.belongsTo(Fragrance, { foreignKey: 'fragrance_id', as: 'fragrance' });

// Fragrance → Favorites/Cart (una referencia puede estar en favoritos/carrito)
Fragrance.hasMany(Favorite, { foreignKey: 'fragrance_id', as: 'favorites' });
Fragrance.hasMany(Cart, { foreignKey: 'fragrance_id', as: 'cartItems' });

// ==========================================
// CATEGORY (Categorías)
// ==========================================
// (No associations with TypeVolume - field removed from model)

// ==========================================
// PRODUCT (Producto Base)
// ==========================================
// Product → Category (un producto pertenece a una categoría)
Product.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });
Category.hasMany(Product, { foreignKey: 'category_id', as: 'products' });

// Product → Images (un producto puede tener múltiples imágenes)
Product.hasMany(ProductImage, { foreignKey: 'product_id', as: 'images' });
ProductImage.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

// Product → Favorites/Cart (un producto puede estar en favoritos/carrito)
Product.hasMany(Favorite, { foreignKey: 'product_id', as: 'favorites' });
Product.hasMany(Cart, { foreignKey: 'product_id', as: 'cartItems' });

// ==========================================
// CART (Carrito: Producto + Referencia)
// ==========================================
Cart.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Cart.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });
Cart.belongsTo(Fragrance, { foreignKey: 'fragrance_id', as: 'fragrance' });

// ==========================================
// FAVORITE (Favoritos: Producto + Referencia)
// ==========================================
Favorite.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Favorite.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });
Favorite.belongsTo(Fragrance, { foreignKey: 'fragrance_id', as: 'fragrance' });

// ==========================================
// ORDER (Pedidos)
// ==========================================
Order.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Order.hasMany(OrderItem, { foreignKey: 'order_id', as: 'items' });
OrderItem.belongsTo(Order, { foreignKey: 'order_id', as: 'order' });

// Alias para compatibilidad con código legacy (TODO: refactorizar)
const TypeSize = TypeVolume;
const Size = Volume;

export {
  User,
  Category,
  Product,
  ProductImage,
  Cart,
  Favorite,
  Order,
  OrderItem,
  TypeVolume,
  Volume,
  House,
  Fragrance,
  FragranceImage,
  // Alias legacy
  TypeSize,
  Size
};