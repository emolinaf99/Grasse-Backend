import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import Fragrance from '../models/Fragrance.js';
import House from '../models/House.js';
import Category from '../models/Category.js';
import TypeVolume from '../models/TypeVolume.js';
import { validationResult } from 'express-validator';

/**
 * Cart Controller - Tienda de Perfumes
 *
 * El carrito guarda: Producto base + Referencia elegida
 * Ejemplo: "Perfume 100ml Masculino" + "Sauvage (Dior)"
 *
 * No hay validación de stock (todo es bajo pedido)
 */

export const getCart = async (req, res) => {
  try {
    const cartItems = await Cart.findAll({
      where: { user_id: req.user.id },
      include: [
        {
          model: Product,
          as: 'product',
          include: [
            {
              model: Category,
              as: 'category',
              attributes: ['id', 'name']
            },
            {
              model: TypeVolume,
              as: 'typeSize',
              attributes: ['id', 'description', 'abbreviation']
            }
          ]
        },
        {
          model: Fragrance,
          as: 'fragrance',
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

    let total = 0;
    console.log('🛒 [BACKEND] Cart items found:', cartItems.length);

    const itemsWithPricing = cartItems.map(item => {
      const product = item.product;
      const fragrance = item.fragrance;

      // Calcular precio unitario con descuento
      let unitPrice = parseFloat(product.price);
      if (product.discount_percentage > 0) {
        unitPrice = unitPrice - (unitPrice * product.discount_percentage / 100);
      }

      const itemTotal = unitPrice * item.quantity;
      total += itemTotal;

      return {
        id: item.id,
        quantity: item.quantity,
        unit_price: parseFloat(unitPrice.toFixed(2)),
        total_price: parseFloat(itemTotal.toFixed(2)),
        product: {
          id: product.id,
          name: product.name,
          price: parseFloat(product.price),
          discount_percentage: parseFloat(product.discount_percentage || 0),
          gender: product.gender,
          main_image: product.main_image,
          category: product.category,
          volume: product.volume,
          typeSize: product.typeSize ? {
            id: product.typeSize.id,
            description: product.typeSize.description,
            abbreviation: product.typeSize.abbreviation
          } : null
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
      data: {
        cart_items: itemsWithPricing,
        total: parseFloat(total.toFixed(2))
      }
    });
  } catch (error) {
    console.error('Error obteniendo carrito:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

export const addToCart = async (req, res) => {
  try {
    console.log('🛒 [BACKEND] Datos recibidos en addToCart:', req.body);

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: errors.array()
      });
    }

    const { product_id, fragrance_id, quantity = 1 } = req.body;

    // Verificar que el producto existe y está activo
    const product = await Product.findOne({
      where: { id: product_id, is_active: true },
      include: [
        { model: Category, as: 'category' }
      ]
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado o no disponible'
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
        message: 'Referencia no encontrada o no disponible'
      });
    }

    console.log('🛒 [BACKEND] Producto:', product.name, '| Referencia:', fragrance.name);

    // Verificar si ya existe en el carrito (misma combinación producto + fragancia)
    const existingCartItem = await Cart.findOne({
      where: {
        user_id: req.user.id,
        product_id,
        fragrance_id
      }
    });

    if (existingCartItem) {
      // Actualizar cantidad
      const newQuantity = existingCartItem.quantity + quantity;
      await existingCartItem.update({ quantity: newQuantity });

      console.log(`🛒 [BACKEND] Cantidad actualizada: ${newQuantity}`);

      res.json({
        success: true,
        message: `Cantidad actualizada en el carrito (${newQuantity} unidades)`,
        data: { cart_item: existingCartItem }
      });
    } else {
      // Crear nuevo item
      const cartItem = await Cart.create({
        user_id: req.user.id,
        product_id,
        fragrance_id,
        quantity
      });

      console.log('🛒 [BACKEND] Nuevo item creado en el carrito');

      res.status(201).json({
        success: true,
        message: 'Producto agregado al carrito',
        data: { cart_item: cartItem }
      });
    }
  } catch (error) {
    console.error('Error agregando al carrito:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

export const updateCartItem = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const { quantity } = req.body;

    const cartItem = await Cart.findOne({
      where: { id, user_id: req.user.id }
    });

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado en el carrito'
      });
    }

    // No hay validación de stock (todo es bajo pedido)
    await cartItem.update({ quantity });

    res.json({
      success: true,
      message: 'Cantidad actualizada',
      data: { cart_item: cartItem }
    });
  } catch (error) {
    console.error('Error actualizando item del carrito:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

export const removeFromCart = async (req, res) => {
  try {
    const { id } = req.params;

    const cartItem = await Cart.findOne({
      where: { id, user_id: req.user.id }
    });

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado en el carrito'
      });
    }

    await cartItem.destroy();

    res.json({
      success: true,
      message: 'Producto eliminado del carrito'
    });
  } catch (error) {
    console.error('Error eliminando del carrito:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

export const clearCart = async (req, res) => {
  try {
    await Cart.destroy({
      where: { user_id: req.user.id }
    });

    res.json({
      success: true,
      message: 'Carrito vacío'
    });
  } catch (error) {
    console.error('Error vaciando carrito:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Verificar si un producto+fragancia está en el carrito
export const checkCartItem = async (req, res) => {
  try {
    const { product_id, fragrance_id } = req.params;

    const cartItem = await Cart.findOne({
      where: {
        user_id: req.user.id,
        product_id,
        fragrance_id
      }
    });

    res.json({
      success: true,
      data: {
        in_cart: !!cartItem,
        quantity: cartItem ? cartItem.quantity : 0,
        cart_item_id: cartItem ? cartItem.id : null
      }
    });
  } catch (error) {
    console.error('Error verificando carrito:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};
