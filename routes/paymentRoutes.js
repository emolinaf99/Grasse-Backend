import express from 'express';
import {
  createPaymentPreference,
  handlePaymentWebhook,
  getPaymentStatus
} from '../controllers/paymentController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Rutas públicas
router.post('/webhook', handlePaymentWebhook);
router.post('/create-preference', createPaymentPreference); // Público para checkout de invitados

// Rutas protegidas para usuarios autenticados
router.use(authenticate);

// Obtener estado del pago de una orden
router.get('/status/:orderId', getPaymentStatus);

export default router;
