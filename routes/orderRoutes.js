import express from 'express';
import {
  createOrder,
  getUserOrders,
  getUserOrder,
  getAllOrders,
  updateOrderStatus,
  updatePaymentStatus,
  getFinishedOrders,
  shipOrder
} from '../controllers/orderController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  validateCreateOrder,
  validateUpdateOrderStatus,
  validateUpdatePaymentStatus
} from '../middleware/orderValidation.js';

const router = express.Router();

// Rutas públicas (permiten checkout sin autenticación)
// Crear nueva orden desde el carrito (checkout) - permite invitados
router.post('/', validateCreateOrder, createOrder);

// Rutas protegidas para usuarios autenticados
// Obtener órdenes del usuario actual
router.get('/my-orders', authenticate, getUserOrders);

// Obtener orden específica del usuario actual
router.get('/my-orders/:id', authenticate, getUserOrder);

// Rutas de logística - para usuarios con rol logistica o admin
router.get('/logistica/finished', authenticate, authorize('logistica', 'admin'), getFinishedOrders);
router.patch('/logistica/:id/ship', authenticate, authorize('logistica', 'admin'), shipOrder);

// Rutas de administración - solo para admins
router.use(authenticate);
router.use(authorize('admin'));

// Obtener todas las órdenes (admin)
router.get('/admin/all', getAllOrders);

// Actualizar estado de orden (admin)
router.patch('/admin/:id/status', validateUpdateOrderStatus, updateOrderStatus);

// Actualizar estado de pago (admin)
router.patch('/admin/:id/payment-status', validateUpdatePaymentStatus, updatePaymentStatus);

export default router;