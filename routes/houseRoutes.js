import express from 'express';
import * as houseController from '../controllers/houseController.js';
import { authenticateToken, isAdmin } from '../middleware/auth.js';
import multer from 'multer';
import path from 'path';

const router = express.Router();

// Configurar multer para subir logos de casas
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'public/uploads/houses/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'house-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes (jpeg, jpg, png, webp)'));
    }
  }
});

// ============================================================
// Rutas públicas
// ============================================================

// GET /api/houses - Obtener todas las casas
router.get('/', houseController.getAllHouses);

// GET /api/houses/:id - Obtener una casa por ID (debe estar antes de las rutas admin)
router.get('/:id([0-9]+)', houseController.getHouseById);

// GET /api/houses/:houseId/fragrances - Obtener fragancias por casa
router.get('/:houseId/fragrances', houseController.getFragrancesByHouse);

// ============================================================
// Rutas Admin Panel
// ============================================================

// GET /api/houses/admin/list - Obtener todas las casas para admin
router.get('/admin/list', authenticateToken, isAdmin, houseController.getAdminHouses);

// PATCH /api/houses/:id/toggle-status - Cambiar estado activo/inactivo
router.patch('/:id/toggle-status', authenticateToken, isAdmin, houseController.toggleHouseStatus);

// ============================================================
// Rutas protegidas (Admin CRUD)
// ============================================================

// POST /api/houses - Crear nueva casa
router.post(
  '/',
  authenticateToken,
  isAdmin,
  upload.single('logo'),
  houseController.createHouse
);

// PUT /api/houses/:id - Actualizar casa
router.put(
  '/:id',
  authenticateToken,
  isAdmin,
  upload.single('logo'),
  houseController.updateHouse
);

// DELETE /api/houses/:id - Eliminar casa
router.delete(
  '/:id',
  authenticateToken,
  isAdmin,
  houseController.deleteHouse
);

export default router;
