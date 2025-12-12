import express from 'express';
import { body } from 'express-validator';
import {
  subscribe,
  unsubscribe,
  getAllSubscribers
} from '../controllers/newsletterController.js';
import { adminOnly } from '../middleware/adminAuth.js';

const router = express.Router();

// Validación de email
const emailValidation = [
  body('email')
    .isEmail()
    .withMessage('Debe ser un correo electrónico válido')
    .normalizeEmail()
    .trim()
];

// Rutas públicas
router.post('/subscribe', emailValidation, subscribe);
router.post('/unsubscribe', emailValidation, unsubscribe);

// Rutas de administrador
router.get('/subscribers', adminOnly, getAllSubscribers);

export default router;
