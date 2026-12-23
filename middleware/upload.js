import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  FRAGRANCE_UPLOAD_DIR,
  FRAGRANCE_IMAGE_EXTENSIONS,
  toFragranceImagePath,
  removeFragranceImageFile,
  hasValidImageSignature
} from '../utils/fragranceImage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Ruta corregida para el backend separado
    cb(null, path.join(__dirname, '../public/uploads/products'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    cb(null, `product-${uniqueSuffix}${extension}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Solo se permiten archivos de imagen (JPEG, PNG, WebP)'), false);
  }
};

export const uploadProductImages = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 20 // máximo 20 archivos (para múltiples colores)
  }
}).any();

// Storage específico para categorías
const categoryStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../public/uploads/categories'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    cb(null, `category-${uniqueSuffix}${extension}`);
  }
});

export const uploadCategoryImage = multer({
  storage: categoryStorage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 1 // máximo 1 archivo para categorías
  }
}).single('image');

// Foto del perfume original de una fragancia (campo "image", una sola foto, JPG/PNG/WebP de hasta 5MB)
const fragranceImageUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, FRAGRANCE_UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, `fragrance-${uniqueSuffix}${FRAGRANCE_IMAGE_EXTENSIONS[file.mimetype]}`);
    }
  }),
  fileFilter: (req, file, cb) => {
    if (FRAGRANCE_IMAGE_EXTENSIONS[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten fotos JPG, PNG o WebP'), false);
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 1
  }
}).single('image');

// Si la petición no es multipart (JSON) pasa de largo sin tocar nada. Si trae foto, además del
// tipo declarado se revisa la firma real del archivo y los errores salen como 400 con un mensaje claro.
export const uploadFragranceImage = (req, res, next) => {
  fragranceImageUpload(req, res, async (error) => {
    if (error) {
      let message = error.message || 'No se pudo procesar la foto';

      if (error.code === 'LIMIT_FILE_SIZE') {
        message = 'La foto es demasiado grande. Máximo 5MB.';
      } else if (error.code === 'LIMIT_UNEXPECTED_FILE' || error.code === 'LIMIT_FILE_COUNT') {
        message = 'Envía una sola foto en el campo "image".';
      }

      return res.status(400).json({ success: false, message });
    }

    if (req.file && !(await hasValidImageSignature(req.file.path))) {
      await removeFragranceImageFile(toFragranceImagePath(req.file.filename));
      return res.status(400).json({
        success: false,
        message: 'El archivo no es una imagen válida (JPG, PNG o WebP).'
      });
    }

    next();
  });
};

export const handleMulterError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'El archivo es demasiado grande. Máximo 5MB por imagen.'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Demasiados archivos. Máximo 4 imágenes por producto.'
      });
    }
  }
  
  if (error.message.includes('Solo se permiten archivos de imagen')) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
  
  next(error);
};