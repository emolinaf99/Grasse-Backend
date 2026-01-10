import express from 'express';
import {
  createPaymentPreference,
  handlePaymentWebhook,
  getPaymentStatus
} from '../controllers/paymentController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Rutas públicas (para checkout de invitados)
router.post('/webhook', handlePaymentWebhook);
router.post('/create-preference', createPaymentPreference);
router.get('/status/:orderId', getPaymentStatus); // Público para que invitados vean su orden

// Rutas protegidas para usuarios autenticados
router.use(authenticate);

export default router;
