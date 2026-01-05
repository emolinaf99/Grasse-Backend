import { Order, OrderItem } from '../models/Order.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import ProductVariant from '../models/ProductVariant.js';
import Fragrance from '../models/Fragrance.js';
import House from '../models/House.js';
import Category from '../models/Category.js';
import TypeVolume from '../models/TypeVolume.js';
import User from '../models/User.js';
import { validationResult } from 'express-validator';
import { Op } from 'sequelize';
import sequelize from '../config/database.js';

// Generar número de orden único
const generateOrderNumber = () => {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `DT-${timestamp.slice(-6)}${random}`;
};

// Crear nueva orden desde el carrito
export const createOrder = async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const isAuthenticated = !!req.user;
    console.log('🛒 [ORDER] Iniciando proceso de checkout...');
    console.log('🛒 [ORDER] Usuario autenticado:', isAuthenticated);
    console.log('🛒 [ORDER] Usuario:', req.user?.id, req.user?.email);
    console.log('🛒 [ORDER] Datos recibidos:', JSON.stringify(req.body, null, 2));

    // Validar errores de entrada
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('🛒 [ORDER] Errores de validación:', errors.array());
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: errors.array()
      });
    }

    const {
      // Contacto
      email,
      newsletter,

      // Información de envío
      country,
      firstName,
      lastName,
      document,
      address,
      addressDetails,
      city,
      department,
      postalCode,
      phone,

      // Información de facturación
      billing,

      // Opciones
      deliveryMethod,
      paymentMethod,
      billingAddress,

      // Items (para usuarios invitados)
      items: guestItems
    } = req.body;

    let cartItems = [];

    if (isAuthenticated) {
      // Usuario autenticado: Obtener items del carrito de la BD
      cartItems = await Cart.findAll({
        where: { user_id: req.user.id },
        include: [
          {
            model: ProductVariant,
            as: 'variant',
            include: [
              {
                model: Fragrance,
                as: 'fragrance',
                include: [
                  {
                    model: House,
                    as: 'house',
                    attributes: ['id', 'name']
                  }
                ]
              },
              {
                model: Category,
                as: 'category',
                attributes: ['id', 'name']
              }
            ]
          }
        ],
        transaction
      });
    } else {
      // Usuario invitado: Validar que envió items
      if (!guestItems || !Array.isArray(guestItems) || guestItems.length === 0) {
        console.log('🛒 [ORDER] No se recibieron items del carrito para usuario invitado');
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: 'El carrito está vacío'
        });
      }

      // Cargar información de productos para usuarios invitados
      console.log(`🛒 [ORDER] Procesando ${guestItems.length} items de invitado`);

      // Simular estructura de cartItems para usuarios invitados
      console.log('🛒 [ORDER] Items recibidos del frontend:', JSON.stringify(guestItems, null, 2));

      cartItems = await Promise.all(guestItems.map(async (item, index) => {
        console.log(`🛒 [ORDER] Procesando item ${index + 1}: product_id=${item.product_id}, fragrance_id=${item.fragrance_id}`);

        // Los invitados envían product_id + fragrance_id
        const product = await Product.findByPk(item.product_id, {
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
          ],
          transaction
        });

        if (!product) {
          console.error(`🛒 [ORDER] ❌ Producto no encontrado: ID ${item.product_id}`);
          console.error(`🛒 [ORDER] Item completo:`, JSON.stringify(item, null, 2));
          throw new Error(`Producto no encontrado: ID ${item.product_id}`);
        }

        console.log(`🛒 [ORDER] ✅ Producto encontrado: ${product.name} (ID: ${product.id})`);

        const fragrance = await Fragrance.findByPk(item.fragrance_id, {
          include: [
            {
              model: House,
              as: 'house',
              attributes: ['id', 'name']
            }
          ],
          transaction
        });

        if (!fragrance) {
          console.error(`🛒 [ORDER] ❌ Fragancia no encontrada: ID ${item.fragrance_id}`);
          console.error(`🛒 [ORDER] Item completo:`, JSON.stringify(item, null, 2));
          throw new Error(`Fragancia no encontrada: ID ${item.fragrance_id}. Producto: ${product.name} (ID: ${product.id}). Por favor, vacía tu carrito y vuelve a agregar los productos.`);
        }

        console.log(`🛒 [ORDER] ✅ Fragancia encontrada: ${fragrance.name} (ID: ${fragrance.id})`);

        // Simular estructura de Cart para compatibilidad
        return {
          product_id: product.id,
          fragrance_id: fragrance.id,
          quantity: item.quantity,
          product: product,
          fragrance: fragrance
        };
      }));
    }

    if (cartItems.length === 0) {
      console.log('🛒 [ORDER] Carrito vacío');
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'El carrito está vacío'
      });
    }

    console.log(`🛒 [ORDER] ${cartItems.length} items encontrados en el carrito`);

    // Verificar stock y calcular totales
    let subtotal = 0;
    const orderItemsData = [];

    for (const cartItem of cartItems) {
      // Detectar si es sistema nuevo (ProductVariant) o antiguo (Product + Fragrance)
      const isVariantSystem = !!cartItem.variant;

      let unitPrice, houseName, fragranceName, productGender, volumeName, categoryName;

      if (isVariantSystem) {
        // Sistema nuevo: ProductVariant
        const variant = cartItem.variant;

        // Verificar stock disponible
        if (variant.stock < cartItem.quantity) {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: `Stock insuficiente para ${variant.fragrance.house.name} - ${variant.fragrance.name} (${variant.volume.name}). Disponible: ${variant.stock}, solicitado: ${cartItem.quantity}`
          });
        }

        // Calcular precio unitario (aplicar descuentos si aplica)
        unitPrice = parseFloat(variant.price);

        // Aplicar descuento para mayoristas en productos con descuento (solo usuarios autenticados)
        if (isAuthenticated && req.user.role === 'mayorista' && variant.discount_percentage > 0) {
          unitPrice = unitPrice - (unitPrice * variant.discount_percentage / 100);
        } else if (variant.discount_percentage > 0) {
          unitPrice = unitPrice - (unitPrice * variant.discount_percentage / 100);
        }

        houseName = variant.fragrance.house.name;
        fragranceName = variant.fragrance.name;
        productGender = variant.fragrance.gender;
        volumeName = variant.volume.name;
        categoryName = variant.category.name;
      } else {
        // Sistema antiguo: Product + Fragrance (usado por Cart)
        const product = cartItem.product;
        const fragrance = cartItem.fragrance;

        // NO verificar stock (sistema antiguo es todo bajo pedido)

        // Calcular precio unitario (aplicar descuentos si aplica)
        unitPrice = parseFloat(product.price);

        // Aplicar descuento para mayoristas en productos con descuento (solo usuarios autenticados)
        if (isAuthenticated && req.user.role === 'mayorista' && product.discount_percentage > 0) {
          unitPrice = unitPrice - (unitPrice * product.discount_percentage / 100);
        } else if (product.discount_percentage > 0) {
          unitPrice = unitPrice - (unitPrice * product.discount_percentage / 100);
        }

        houseName = fragrance.house.name;
        fragranceName = fragrance.name;
        productGender = product.gender;
        // Formatear volumen con unidad de medida
        if (product.volume && product.typeSize) {
          volumeName = `${product.volume}${product.typeSize.abbreviation}`;
        } else if (product.volume) {
          volumeName = `${product.volume}`;
        } else {
          volumeName = 'N/A';
        }
        categoryName = product.category.name;
      }

      const totalPrice = unitPrice * cartItem.quantity;
      subtotal += totalPrice;

      orderItemsData.push({
        variant_id: isVariantSystem ? cartItem.variant.id : null,
        house_name: houseName,
        fragrance_name: fragranceName,
        gender: productGender,
        volume: volumeName,
        category: categoryName,
        quantity: cartItem.quantity,
        unit_price: parseFloat(unitPrice.toFixed(2)),
        total_price: parseFloat(totalPrice.toFixed(2))
      });

      console.log(`🛒 [ORDER] Item: ${houseName} ${fragranceName} ${volumeName} - Cantidad: ${cartItem.quantity} - Precio unitario: ${unitPrice} - Total: ${totalPrice}`);
    }

    // Preparar dirección de envío
    const shippingAddress = {
      country,
      firstName,
      lastName,
      document,
      address,
      addressDetails,
      city,
      department,
      postalCode,
      phone
    };

    // Preparar dirección de facturación
    let billingAddressData = null;
    if (billingAddress === 'different' && billing) {
      billingAddressData = {
        country: billing.country,
        firstName: billing.firstName,
        lastName: billing.lastName,
        document: billing.document,
        address: billing.address,
        addressDetails: billing.addressDetails,
        city: billing.city,
        department: billing.department,
        postalCode: billing.postalCode,
        phone: billing.phone
      };
    }

    // Generar número de orden único
    let orderNumber;
    let isUniqueOrderNumber = false;
    let attempts = 0;
    const maxAttempts = 10;

    while (!isUniqueOrderNumber && attempts < maxAttempts) {
      orderNumber = generateOrderNumber();
      const existingOrder = await Order.findOne({
        where: { order_number: orderNumber },
        transaction
      });
      
      if (!existingOrder) {
        isUniqueOrderNumber = true;
      }
      attempts++;
    }

    if (!isUniqueOrderNumber) {
      await transaction.rollback();
      return res.status(500).json({
        success: false,
        message: 'Error generando número de orden único'
      });
    }

    console.log(`🛒 [ORDER] Número de orden generado: ${orderNumber}`);
    console.log(`🛒 [ORDER] Subtotal calculado: ${subtotal}`);

    // Crear la orden
    const order = await Order.create({
      user_id: isAuthenticated ? req.user.id : null, // NULL para usuarios invitados
      order_number: orderNumber,
      status: 'pending',
      subtotal: subtotal,
      discount_amount: 0, // Por ahora sin descuentos adicionales
      total: subtotal,
      shipping_address: shippingAddress,
      billing_address: billingAddressData,
      delivery_method: deliveryMethod || 'envio',
      payment_method: paymentMethod,
      payment_status: 'pending',
      customer_email: email,
      newsletter_consent: newsletter || false
    }, { transaction });

    console.log(`🛒 [ORDER] Orden creada con ID: ${order.id}`);

    // Crear los items de la orden
    const orderItems = await Promise.all(
      orderItemsData.map(itemData => 
        OrderItem.create({
          order_id: order.id,
          ...itemData
        }, { transaction })
      )
    );

    console.log(`🛒 [ORDER] ${orderItems.length} items de orden creados`);

    // Actualizar stock de variantes de productos (solo si usa sistema de variants)
    for (const cartItem of cartItems) {
      if (cartItem.variant) {
        // Solo actualizar stock para sistema nuevo (ProductVariant)
        await ProductVariant.update(
          {
            stock: sequelize.literal(`stock - ${cartItem.quantity}`)
          },
          {
            where: {
              id: cartItem.variant.id
            },
            transaction
          }
        );
        console.log(`🛒 [ORDER] Stock actualizado para variante ID: ${cartItem.variant.id} - Cantidad descontada: ${cartItem.quantity}`);
      } else {
        // Sistema antiguo (Product + Fragrance): NO actualizar stock (todo es bajo pedido)
        console.log(`🛒 [ORDER] Sistema bajo pedido - No se actualiza stock para ${cartItem.product.name}`);
      }
    }

    // Limpiar el carrito del usuario (solo si está autenticado)
    if (isAuthenticated) {
      await Cart.destroy({
        where: { user_id: req.user.id },
        transaction
      });
      console.log('🛒 [ORDER] Carrito limpiado en BD');
    } else {
      console.log('🛒 [ORDER] Usuario invitado - carrito se limpiará en frontend');
    }

    // Confirmar transacción
    await transaction.commit();

    console.log('🛒 [ORDER] Orden creada exitosamente');

    // Preparar respuesta
    console.log('🛒 [ORDER] Preparando respuesta para frontend...');
    const responseData = {
      success: true,
      message: 'Orden creada exitosamente',
      data: {
        order: {
          id: order.id,
          order_number: order.order_number,
          status: order.status,
          total: order.total,
          payment_method: order.payment_method,
          payment_status: order.payment_status,
          created_at: order.created_at
        },
        items: orderItems.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.total_price
        }))
      }
    };
    
    console.log('🛒 [ORDER] Enviando respuesta:', JSON.stringify(responseData, null, 2));
    
    // Responder con los datos de la orden
    res.status(201).json(responseData);
    
    console.log('🛒 [ORDER] Respuesta enviada exitosamente');

  } catch (error) {
    await transaction.rollback();
    console.error('🛒 [ORDER] Error creando orden:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor al crear la orden',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener órdenes del usuario
export const getUserOrders = async (req, res) => {
  try {
    console.log('📦 [GET ORDERS] Iniciando obtención de órdenes...');
    console.log('📦 [GET ORDERS] Usuario ID:', req.user?.id);

    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    console.log('📦 [GET ORDERS] Parámetros de paginación:', { page, limit, offset });

    const orders = await Order.findAndCountAll({
      where: { user_id: req.user.id },
      include: [
        {
          model: OrderItem,
          as: 'items'
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    console.log('📦 [GET ORDERS] Órdenes encontradas:', orders.count);
    console.log('📦 [GET ORDERS] Órdenes en esta página:', orders.rows.length);

    res.json({
      success: true,
      data: {
        orders: orders.rows,
        pagination: {
          total: orders.count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(orders.count / limit)
        }
      }
    });

  } catch (error) {
    console.error('📦 [GET ORDERS] ❌ Error obteniendo órdenes del usuario:', error);
    console.error('📦 [GET ORDERS] ❌ Stack trace:', error.stack);
    console.error('📦 [GET ORDERS] ❌ Mensaje de error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener orden específica del usuario
export const getUserOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findOne({
      where: {
        id,
        user_id: req.user.id
      },
      include: [
        {
          model: OrderItem,
          as: 'items'
        }
      ]
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada'
      });
    }

    res.json({
      success: true,
      data: { order }
    });

  } catch (error) {
    console.error('Error obteniendo orden:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Admin: Obtener todas las órdenes
export const getAllOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    if (status) {
      whereClause.status = status;
    }

    const orders = await Order.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'email', 'role']
        },
        {
          model: OrderItem,
          as: 'items',
          include: [
            {
              model: Product,
              as: 'product',
              attributes: ['id', 'name']
            }
          ]
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      success: true,
      data: {
        orders: orders.rows,
        pagination: {
          total: orders.count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(orders.count / limit)
        }
      }
    });

  } catch (error) {
    console.error('Error obteniendo todas las órdenes:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Admin: Actualizar estado de orden
export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Estado de orden inválido'
      });
    }

    const order = await Order.findByPk(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada'
      });
    }

    await order.update({ status });

    res.json({
      success: true,
      message: 'Estado de orden actualizado',
      data: { order }
    });

  } catch (error) {
    console.error('Error actualizando estado de orden:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Admin: Actualizar estado de pago
export const updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { payment_status } = req.body;

    const validPaymentStatuses = ['pending', 'paid', 'failed', 'refunded'];
    if (!validPaymentStatuses.includes(payment_status)) {
      return res.status(400).json({
        success: false,
        message: 'Estado de pago inválido'
      });
    }

    const order = await Order.findByPk(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada'
      });
    }

    await order.update({ payment_status });

    res.json({
      success: true,
      message: 'Estado de pago actualizado',
      data: { order }
    });

  } catch (error) {
    console.error('Error actualizando estado de pago:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Logística: Obtener órdenes finalizadas (listas para enviar)
export const getFinishedOrders = async (req, res) => {
  try {
    const orders = await Order.findAll({
      where: { status: 'finished' },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'email', 'first_name', 'last_name', 'phone']
        },
        {
          model: OrderItem,
          as: 'items'
        }
      ],
      order: [['created_at', 'ASC']]
    });

    res.json({
      success: true,
      data: {
        orders,
        total: orders.length
      }
    });

  } catch (error) {
    console.error('Error obteniendo órdenes finalizadas:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Logística: Marcar orden como enviada (finished -> shipped)
export const shipOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findByPk(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada'
      });
    }

    if (order.status !== 'finished') {
      return res.status(400).json({
        success: false,
        message: 'Solo se pueden enviar órdenes con estado "finished"'
      });
    }

    await order.update({ status: 'shipped' });

    res.json({
      success: true,
      message: 'Orden marcada como enviada',
      data: { order }
    });

  } catch (error) {
    console.error('Error enviando orden:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};