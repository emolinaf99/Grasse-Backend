import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

// Asegurar que JWT_SECRET sea siempre un string, incluso si el .env lo parsea como número
const JWT_SECRET = String(process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production');
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export const generateToken = (payload) => {
  return new Promise((resolve, reject) => {
    try {
      console.log('🔑 [JWT] Generando token con payload:', { userId: payload.userId, email: payload.email, role: payload.role });
      console.log('🔑 [JWT] JWT_SECRET disponible:', !!JWT_SECRET);
      console.log('🔑 [JWT] JWT_SECRET type:', typeof JWT_SECRET);
      console.log('🔑 [JWT] JWT_SECRET length:', JWT_SECRET?.length);
      console.log('🔑 [JWT] JWT_EXPIRES_IN:', JWT_EXPIRES_IN);

      // Usar el callback de jwt.sign para mejor manejo de errores
      jwt.sign(payload, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN
      }, (error, token) => {
        if (error) {
          console.error('❌ [JWT] Error en jwt.sign callback:', {
            message: error.message,
            stack: error.stack
          });
          reject(error);
        } else {
          console.log('✅ [JWT] Token generado correctamente');
          resolve(token);
        }
      });
    } catch (error) {
      console.error('❌ [JWT] Error generando token (catch externo):', {
        message: error.message,
        stack: error.stack,
        payload,
        JWT_SECRET_exists: !!JWT_SECRET,
        JWT_EXPIRES_IN
      });
      reject(error);
    }
  });
};

export const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error('Token inválido');
  }
};

export const decodeToken = (token) => {
  return jwt.decode(token);
};