import express from 'express';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  checkCartItem
} from '../controllers/cartController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { body } from 'express-validator';

const router = express.Router();

/**
 * Rutas de Carrito - Tienda de Perfumes
 *
 * El carrito guarda: Producto base + Referencia elegida
 * Ejemplo: "Perfume 100ml Masculino" + "Sauvage (Dior)"
 */

const addToCartValidation = [
  body('product_id').isInt({ min: 1 }).withMessage('ID de producto inválido'),
  body('fragrance_id').isInt({ min: 1 }).withMessage('ID de referencia inválido'),
  body('quantity').optional().isInt({ min: 1 }).withMessage('Cantidad debe ser mayor a 0')
];

const updateCartValidation = [
  body('quantity').isInt({ min: 1 }).withMessage('Cantidad debe ser mayor a 0')
];

// Obtener carrito del usuario
router.get('/', authenticate, authorize('cliente', 'mayorista', 'admin'), getCart);

// Agregar al carrito (producto + referencia)
router.post('/', authenticate, authorize('cliente', 'mayorista', 'admin'), addToCartValidation, addToCart);

// Actualizar cantidad de un item
router.put('/:id', authenticate, authorize('cliente', 'mayorista', 'admin'), updateCartValidation, updateCartItem);

// Eliminar item del carrito
router.delete('/:id', authenticate, authorize('cliente', 'mayorista', 'admin'), removeFromCart);

// Vaciar carrito completo
router.delete('/', authenticate, authorize('cliente', 'mayorista', 'admin'), clearCart);

// Verificar si un producto+referencia está en el carrito
router.get('/check/:product_id/:fragrance_id', authenticate, authorize('cliente', 'mayorista', 'admin'), checkCartItem);

export default router;