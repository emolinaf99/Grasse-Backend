import { MercadoPagoConfig, Preference, Payment } from 'mercadopago';
import { Order, OrderItem } from '../models/Order.js';

// Configurar Mercado Pago
const client = new MercadoPagoConfig({
  accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN,
  options: { timeout: 5000 }
});

const preference = new Preference(client);
const payment = new Payment(client);

// Crear preferencia de pago para Mercado Pago
export const createPaymentPreference = async (req, res) => {
  try {
    console.log('💳 [PAYMENT] Iniciando creación de preferencia de pago...');
    console.log('💳 [PAYMENT] Datos recibidos:', JSON.stringify(req.body, null, 2));

    // Verificar que el Access Token esté configurado
    if (!process.env.MERCADOPAGO_ACCESS_TOKEN || process.env.MERCADOPAGO_ACCESS_TOKEN === 'TEST-your-mercadopago-access-token-here') {
      console.error('💳 [PAYMENT] ❌ Access Token de Mercado Pago no configurado');
      return res.status(500).json({
        success: false,
        message: 'Mercado Pago no está configurado. Por favor contacta al administrador del sitio.',
        error: process.env.NODE_ENV === 'development' ? 'MERCADOPAGO_ACCESS_TOKEN no está configurado en .env' : undefined
      });
    }

    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: 'El ID de la orden es requerido'
      });
    }

    // Obtener la orden con sus items
    const whereClause = { id: orderId };

    // Si hay usuario autenticado, verificar que la orden le pertenezca
    if (req.user) {
      whereClause.user_id = req.user.id;
    }

    const order = await Order.findOne({
      where: whereClause,
      include: [
        {
          model: OrderItem,
          as: 'items'
        }
      ]
    });

    if (!order) {
      console.log('💳 [PAYMENT] Orden no encontrada');
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada'
      });
    }

    console.log(`💳 [PAYMENT] Orden encontrada: ${order.order_number}`);

    // Verificar que el método de pago sea mercadopago
    if (order.payment_method !== 'mercadopago') {
      return res.status(400).json({
        success: false,
        message: 'Esta orden no utiliza Mercado Pago como método de pago'
      });
    }

    // Construir items para Mercado Pago
    const items = order.items.map((item, index) => ({
      id: (item.id || index + 1).toString(),
      title: `${item.house_name} - ${item.fragrance_name}`,
      description: `${item.category} ${item.volume} ${item.gender}`,
      category_id: 'perfumes',
      quantity: item.quantity,
      currency_id: 'COP', // Peso colombiano
      unit_price: parseFloat(item.unit_price)
    }));

    console.log('💳 [PAYMENT] Items construidos:', items.length);

    // URLs de retorno
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:3001';

    console.log('💳 [PAYMENT] Frontend URL:', frontendUrl);
    console.log('💳 [PAYMENT] Backend URL:', backendUrl);

    // Detectar si estamos en localhost (desarrollo)
    const isLocalhost = frontendUrl.includes('localhost') || frontendUrl.includes('127.0.0.1');
    console.log('💳 [PAYMENT] Is localhost:', isLocalhost);

    // Crear la preferencia de pago
    const preferenceData = {
      items: items,
      payer: {
        email: order.customer_email,
        name: order.shipping_address?.firstName,
        surname: order.shipping_address?.lastName,
        phone: {
          area_code: '',
          number: order.shipping_address?.phone || ''
        },
        address: {
          street_name: order.shipping_address?.address || '',
          street_number: '',
          zip_code: order.shipping_address?.postalCode || ''
        }
      },
      back_urls: {
        success: `${frontendUrl}/payment/success?order_id=${order.id}`,
        failure: `${frontendUrl}/payment/failure?order_id=${order.id}`,
        pending: `${frontendUrl}/payment/pending?order_id=${order.id}`
      },
      external_reference: order.order_number,
      notification_url: `${backendUrl}/api/payments/webhook`,
      statement_descriptor: 'GRASSE'
    };

    // Solo activar auto_return en producción (MercadoPago no acepta localhost)
    if (!isLocalhost) {
      preferenceData.auto_return = 'approved';
      console.log('💳 [PAYMENT] Auto-return activado para producción');
    } else {
      console.log('💳 [PAYMENT] Auto-return desactivado (localhost)');
    }

    console.log('💳 [PAYMENT] Preference Data:', JSON.stringify(preferenceData, null, 2));
    console.log('💳 [PAYMENT] Creando preferencia con Mercado Pago...');
    const response = await preference.create({ body: preferenceData });

    console.log('💳 [PAYMENT] Preferencia creada exitosamente');
    console.log('💳 [PAYMENT] Preference ID:', response.id);
    console.log('💳 [PAYMENT] Init point:', response.init_point);

    // Guardar el preference_id en la orden
    await order.update({
      payment_preference_id: response.id
    });

    res.json({
      success: true,
      message: 'Preferencia de pago creada exitosamente',
      data: {
        preferenceId: response.id,
        initPoint: response.init_point,
        sandboxInitPoint: response.sandbox_init_point
      }
    });

  } catch (error) {
    console.error('💳 [PAYMENT] ❌ Error creando preferencia de pago:', error);
    console.error('💳 [PAYMENT] ❌ Stack trace:', error.stack);

    res.status(500).json({
      success: false,
      message: 'Error al crear la preferencia de pago',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Webhook para notificaciones de Mercado Pago
export const handlePaymentWebhook = async (req, res) => {
  try {
    console.log('🔔 [WEBHOOK] Notificación recibida de Mercado Pago');
    console.log('🔔 [WEBHOOK] Type:', req.query.type);
    console.log('🔔 [WEBHOOK] Data:', JSON.stringify(req.body, null, 2));

    const { type } = req.query;
    const { data } = req.body;

    // Responder inmediatamente a Mercado Pago
    res.sendStatus(200);

    // Solo procesar notificaciones de pago
    if (type !== 'payment') {
      console.log('🔔 [WEBHOOK] Tipo de notificación ignorado:', type);
      return;
    }

    if (!data || !data.id) {
      console.log('🔔 [WEBHOOK] Notificación sin ID de pago');
      return;
    }

    // Obtener información del pago
    console.log('🔔 [WEBHOOK] Consultando pago:', data.id);
    const paymentInfo = await payment.get({ id: data.id });

    console.log('🔔 [WEBHOOK] Estado del pago:', paymentInfo.status);
    console.log('🔔 [WEBHOOK] Referencia externa:', paymentInfo.external_reference);

    // Buscar la orden por el número de orden (external_reference)
    const order = await Order.findOne({
      where: { order_number: paymentInfo.external_reference }
    });

    if (!order) {
      console.log('🔔 [WEBHOOK] Orden no encontrada:', paymentInfo.external_reference);
      return;
    }

    console.log('🔔 [WEBHOOK] Orden encontrada:', order.id);

    // Mapear estados de Mercado Pago a nuestros estados
    let paymentStatus = 'pending';
    let orderStatus = order.status;

    switch (paymentInfo.status) {
      case 'approved':
        paymentStatus = 'paid';
        orderStatus = 'confirmed';
        break;
      case 'pending':
      case 'in_process':
      case 'in_mediation':
        paymentStatus = 'pending';
        orderStatus = 'pending';
        break;
      case 'rejected':
      case 'cancelled':
        paymentStatus = 'failed';
        orderStatus = 'cancelled';
        break;
      case 'refunded':
      case 'charged_back':
        paymentStatus = 'refunded';
        orderStatus = 'cancelled';
        break;
      default:
        console.log('🔔 [WEBHOOK] Estado de pago desconocido:', paymentInfo.status);
        return;
    }

    // Actualizar la orden
    await order.update({
      payment_status: paymentStatus,
      status: orderStatus,
      payment_id: paymentInfo.id,
      payment_details: {
        status: paymentInfo.status,
        status_detail: paymentInfo.status_detail,
        payment_method_id: paymentInfo.payment_method_id,
        payment_type_id: paymentInfo.payment_type_id,
        transaction_amount: paymentInfo.transaction_amount,
        date_approved: paymentInfo.date_approved
      }
    });

    console.log(`🔔 [WEBHOOK] Orden actualizada - Payment Status: ${paymentStatus}, Order Status: ${orderStatus}`);

  } catch (error) {
    console.error('🔔 [WEBHOOK] ❌ Error procesando webhook:', error);
    console.error('🔔 [WEBHOOK] ❌ Stack trace:', error.stack);
  }
};

// Obtener estado del pago
export const getPaymentStatus = async (req, res) => {
  try {
    const { orderId } = req.params;

    console.log('💳 [PAYMENT STATUS] Consultando estado de pago para orden:', orderId);

    // Construir whereClause - Si hay usuario, verificar que le pertenezca
    const whereClause = { id: orderId };
    if (req.user) {
      whereClause.user_id = req.user.id;
    }

    const order = await Order.findOne({
      where: whereClause
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada'
      });
    }

    res.json({
      success: true,
      data: {
        orderId: order.id,
        orderNumber: order.order_number,
        paymentStatus: order.payment_status,
        orderStatus: order.status,
        paymentMethod: order.payment_method,
        paymentDetails: order.payment_details,
        total: order.total,
        customerEmail: order.customer_email
      }
    });

  } catch (error) {
    console.error('💳 [PAYMENT STATUS] ❌ Error consultando estado de pago:', error);
    res.status(500).json({
      success: false,
      message: 'Error al consultar el estado del pago',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};
