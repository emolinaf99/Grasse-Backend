import express from 'express';
import {
  getFavorites,
  addToFavorites,
  removeFromFavorites,
  removeFromFavoritesByProductAndFragrance,
  checkFavorite,
  toggleFavorite
} from '../controllers/favoriteController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { body } from 'express-validator';

const router = express.Router();

/**
 * Rutas de Favoritos - Tienda de Perfumes
 *
 * Los favoritos guardan: Producto base + Referencia elegida
 * Ejemplo: "Perfume 100ml Masculino" + "Sauvage (Dior)"
 */

const addToFavoritesValidation = [
  body('product_id').isInt({ min: 1 }).withMessage('ID de producto inválido'),
  body('fragrance_id').isInt({ min: 1 }).withMessage('ID de referencia inválido')
];

// Obtener todos los favoritos del usuario
router.get('/', authenticate, authorize('admin', 'cliente', 'mayorista'), getFavorites);

// Agregar a favoritos (producto + referencia)
router.post('/', authenticate, authorize('admin', 'cliente', 'mayorista'), addToFavoritesValidation, addToFavorites);

// Toggle favorito (agregar si no existe, eliminar si existe)
router.post('/toggle', authenticate, authorize('admin', 'cliente', 'mayorista'), addToFavoritesValidation, toggleFavorite);

// Eliminar favorito por ID
router.delete('/:id', authenticate, authorize('admin', 'cliente', 'mayorista'), removeFromFavorites);

// Eliminar favorito por producto + referencia
router.delete('/product/:product_id/fragrance/:fragrance_id', authenticate, authorize('admin', 'cliente', 'mayorista'), removeFromFavoritesByProductAndFragrance);

// Verificar si un producto+referencia está en favoritos
router.get('/check/:product_id/:fragrance_id', authenticate, authorize('admin', 'cliente', 'mayorista'), checkFavorite);

export default router;