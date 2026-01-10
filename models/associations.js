import User from './User.js';
import Category from './Category.js';
import Product from './Product.js';
import ProductImage from './ProductImage.js';
import ProductVariant from './ProductVariant.js';
import Cart from './Cart.js';
import Favorite from './Favorite.js';
import { Order, OrderItem } from './Order.js';
import PaymentRecord from './PaymentRecord.js';
import TypeVolume from './TypeVolume.js';
import House from './House.js';
import Fragrance from './Fragrance.js';
import WholesaleRequest from './WholesaleRequest.js';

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

// Fragrance → Favorites/Cart (una referencia puede estar en favoritos/carrito)
Fragrance.hasMany(Favorite, { foreignKey: 'fragrance_id', as: 'favorites' });
Fragrance.hasMany(Cart, { foreignKey: 'fragrance_id', as: 'cartItems' });

// Fragrance → ProductVariant (una fragancia puede tener variantes de productos)
Fragrance.hasMany(ProductVariant, { foreignKey: 'fragrance_id', as: 'variants' });
ProductVariant.belongsTo(Fragrance, { foreignKey: 'fragrance_id', as: 'fragrance' });

// ==========================================
// PRODUCT VARIANT (Variantes de Producto)
// ==========================================
// ProductVariant → Category (una variante pertenece a una categoría)
ProductVariant.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });
Category.hasMany(ProductVariant, { foreignKey: 'category_id', as: 'productVariants' });

// ==========================================
// CATEGORY (Categorías con Unidad de Medida)
// ==========================================
// Category → TypeVolume (una categoría tiene una unidad de medida)
Category.belongsTo(TypeVolume, { foreignKey: 'type_size_id', as: 'typeSize' });
TypeVolume.hasMany(Category, { foreignKey: 'type_size_id', as: 'categories' });

// ==========================================
// PRODUCT (Producto Base)
// ==========================================
// Product → Category (un producto pertenece a una categoría)
Product.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });
Category.hasMany(Product, { foreignKey: 'category_id', as: 'products' });

// Product → TypeVolume (un producto tiene una unidad de medida)
Product.belongsTo(TypeVolume, { foreignKey: 'type_size_id', as: 'typeSize' });
TypeVolume.hasMany(Product, { foreignKey: 'type_size_id', as: 'products' });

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

// ==========================================
// PAYMENT RECORD (Registros de Pago/Abonos)
// ==========================================
Order.hasMany(PaymentRecord, { foreignKey: 'order_id', as: 'paymentRecords' });
PaymentRecord.belongsTo(Order, { foreignKey: 'order_id', as: 'order' });
PaymentRecord.belongsTo(User, { foreignKey: 'registered_by', as: 'registeredByUser' });
User.hasMany(PaymentRecord, { foreignKey: 'registered_by', as: 'registeredPayments' });

// Alias para compatibilidad con código legacy
const TypeSize = TypeVolume;

export {
  User,
  Category,
  Product,
  ProductImage,
  ProductVariant,
  Cart,
  Favorite,
  Order,
  OrderItem,
  PaymentRecord,
  TypeVolume,
  House,
  Fragrance,
  WholesaleRequest,
  // Alias legacy
  TypeSize
};