import express from 'express';
import {
  createPaymentPreference,
  handlePaymentWebhook,
  getPaymentStatus
} from '../controllers/paymentController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Ruta pública - webhook de Mercado Pago
router.post('/webhook', handlePaymentWebhook);

// Rutas protegidas para usuarios autenticados
router.use(authenticate);

// Crear preferencia de pago (usuario debe estar autenticado)
router.post('/create-preference', createPaymentPreference);

// Obtener estado del pago de una orden
router.get('/status/:orderId', getPaymentStatus);

export default router;
