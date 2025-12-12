import express from 'express';
import { body } from 'express-validator';
import {
  submitRequest,
  getAllRequests,
  getRequestById,
  updateRequestStatus,
  deleteRequest
} from '../controllers/wholesaleController.js';
import { authenticate, isAdmin } from '../middleware/auth.js';

const router = express.Router();

/**
 * Validation middleware for wholesale request submission
 */
const validateWholesaleRequest = [
  body('company_name')
    .trim()
    .notEmpty().withMessage('El nombre de la empresa es requerido')
    .isLength({ max: 255 }).withMessage('El nombre de la empresa es demasiado largo'),

  body('contact_name')
    .trim()
    .notEmpty().withMessage('El nombre del contacto es requerido')
    .isLength({ max: 255 }).withMessage('El nombre del contacto es demasiado largo'),

  body('email')
    .trim()
    .notEmpty().withMessage('El correo electrónico es requerido')
    .isEmail().withMessage('El correo electrónico no es válido')
    .normalizeEmail(),

  body('phone')
    .trim()
    .notEmpty().withMessage('El teléfono es requerido')
    .isLength({ max: 50 }).withMessage('El teléfono es demasiado largo'),

  body('city')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('El nombre de la ciudad es demasiado largo'),

  body('business_type')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('El tipo de negocio es demasiado largo'),

  body('estimated_volume')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('El volumen estimado es demasiado largo'),

  body('message')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('El mensaje es demasiado largo')
];

/**
 * PUBLIC ROUTES
 */

// Submit wholesale request
router.post('/solicitud', validateWholesaleRequest, submitRequest);

/**
 * ADMIN ROUTES
 */

// Get all wholesale requests
router.get('/solicitudes', authenticate, isAdmin, getAllRequests);

// Get wholesale request by ID
router.get('/solicitudes/:id', authenticate, isAdmin, getRequestById);

// Update wholesale request status
router.put('/solicitudes/:id', authenticate, isAdmin, updateRequestStatus);

// Delete wholesale request
router.delete('/solicitudes/:id', authenticate, isAdmin, deleteRequest);

export default router;
