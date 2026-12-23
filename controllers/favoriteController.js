import Favorite from '../models/Favorite.js';
import Product from '../models/Product.js';
import Fragrance from '../models/Fragrance.js';
import House from '../models/House.js';
import Category from '../models/Category.js';
import { validationResult } from 'express-validator';

/**
 * Favorite Controller - Tienda de Perfumes
 *
 * Los favoritos guardan: Producto base + Referencia elegida
 * Ejemplo: "Perfume 100ml Masculino" + "Sauvage (Dior)"
 */

// Helper function para calcular el precio final con descuento
const calculateFinalPrice = (product) => {
  let finalPrice = parseFloat(product.price);
  if (product.discount_percentage > 0) {
    finalPrice = finalPrice - (finalPrice * product.discount_percentage / 100);
  }
  return finalPrice;
};

export const getFavorites = async (req, res) => {
  try {
    const favorites = await Favorite.findAll({
      where: { user_id: req.user.id },
      include: [
        {
          model: Product,
          as: 'product',
          where: { is_active: true },
          include: [
            {
              model: Category,
              as: 'category',
              attributes: ['id', 'name']
            }
          ]
        },
        {
          model: Fragrance,
          as: 'fragrance',
          where: { is_active: true },
          include: [
            {
              model: House,
              as: 'house',
              attributes: ['id', 'name', 'logo']
            }
          ]
        }
      ],
      order: [['created_at', 'DESC']]
    });

    const favoritesWithPricing = favorites.map(favorite => {
      const product = favorite.product;
      const fragrance = favorite.fragrance;

      return {
        id: favorite.id,
        created_at: favorite.created_at,
        product: {
          id: product.id,
          name: product.name,
          price: parseFloat(product.price),
          discount_percentage: parseFloat(product.discount_percentage || 0),
          final_price: calculateFinalPrice(product),
          gender: product.gender,
          main_image: product.main_image,
          category: product.category,
          volume: product.volume,
          typeSize: product.typeSize
        },
        fragrance: {
          id: fragrance.id,
          name: fragrance.name,
          gender: fragrance.gender,
          image: fragrance.image,
          house: fragrance.house
        }
      };
    });

    res.json({
      success: true,
      data: { favorites: favoritesWithPricing }
    });
  } catch (error) {
    console.error('Error obteniendo favoritos:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

export const addToFavorites = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: errors.array()
      });
    }

    const { product_id, fragrance_id } = req.body;

    // Verificar que el producto existe y está activo
    const product = await Product.findOne({
      where: { id: product_id, is_active: true }
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado'
      });
    }

    // Verificar que la fragancia existe y está activa
    const fragrance = await Fragrance.findOne({
      where: { id: fragrance_id, is_active: true },
      include: [{ model: House, as: 'house' }]
    });

    if (!fragrance) {
      return res.status(404).json({
        success: false,
        message: 'Referencia no encontrada'
      });
    }

    // Verificar si ya existe en favoritos
    const existingFavorite = await Favorite.findOne({
      where: {
        user_id: req.user.id,
        product_id,
        fragrance_id
      }
    });

    if (existingFavorite) {
      return res.status(409).json({
        success: false,
        message: 'Este producto ya está en favoritos'
      });
    }

    const favorite = await Favorite.create({
      user_id: req.user.id,
      product_id,
      fragrance_id
    });

    // Obtener favorito completo
    const favoriteWithDetails = await Favorite.findByPk(favorite.id, {
      include: [
        {
          model: Product,
          as: 'product',
          include: [
            { model: Category, as: 'category', attributes: ['id', 'name'] }
          ]
        },
        {
          model: Fragrance,
          as: 'fragrance',
          include: [
            { model: House, as: 'house', attributes: ['id', 'name', 'logo'] }
          ]
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Agregado a favoritos',
      data: { favorite: favoriteWithDetails }
    });
  } catch (error) {
    console.error('Error agregando a favoritos:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

export const removeFromFavorites = async (req, res) => {
  try {
    const { id } = req.params;

    const favorite = await Favorite.findOne({
      where: { id, user_id: req.user.id }
    });

    if (!favorite) {
      return res.status(404).json({
        success: false,
        message: 'Favorito no encontrado'
      });
    }

    await favorite.destroy();

    res.json({
      success: true,
      message: 'Eliminado de favoritos'
    });
  } catch (error) {
    console.error('Error eliminando de favoritos:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Eliminar por producto + fragancia
export const removeFromFavoritesByProductAndFragrance = async (req, res) => {
  try {
    const { product_id, fragrance_id } = req.params;

    const favorite = await Favorite.findOne({
      where: {
        user_id: req.user.id,
        product_id,
        fragrance_id
      }
    });

    if (!favorite) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado en favoritos'
      });
    }

    await favorite.destroy();

    res.json({
      success: true,
      message: 'Eliminado de favoritos'
    });
  } catch (error) {
    console.error('Error eliminando de favoritos:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Verificar si un producto+fragancia está en favoritos
export const checkFavorite = async (req, res) => {
  try {
    const { product_id, fragrance_id } = req.params;

    const favorite = await Favorite.findOne({
      where: {
        user_id: req.user.id,
        product_id,
        fragrance_id
      }
    });

    res.json({
      success: true,
      data: {
        is_favorite: !!favorite,
        favorite_id: favorite ? favorite.id : null
      }
    });
  } catch (error) {
    console.error('Error verificando favorito:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Toggle favorito (agregar si no existe, eliminar si existe)
export const toggleFavorite = async (req, res) => {
  try {
    const { product_id, fragrance_id } = req.body;

    // Verificar que producto y fragancia existen
    const product = await Product.findOne({
      where: { id: product_id, is_active: true }
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado'
      });
    }

    const fragrance = await Fragrance.findOne({
      where: { id: fragrance_id, is_active: true }
    });

    if (!fragrance) {
      return res.status(404).json({
        success: false,
        message: 'Referencia no encontrada'
      });
    }

    // Buscar si ya existe
    const existingFavorite = await Favorite.findOne({
      where: {
        user_id: req.user.id,
        product_id,
        fragrance_id
      }
    });

    if (existingFavorite) {
      // Eliminar
      await existingFavorite.destroy();
      return res.json({
        success: true,
        message: 'Eliminado de favoritos',
        data: { is_favorite: false }
      });
    } else {
      // Agregar
      const favorite = await Favorite.create({
        user_id: req.user.id,
        product_id,
        fragrance_id
      });

      return res.json({
        success: true,
        message: 'Agregado a favoritos',
        data: { is_favorite: true, favorite_id: favorite.id }
      });
    }
  } catch (error) {
    console.error('Error en toggle favorito:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};
