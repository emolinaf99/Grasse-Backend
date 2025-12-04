import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

// Asegurar que JWT_SECRET sea siempre un string, incluso si el .env lo parsea como número
const JWT_SECRET = String(process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production');
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export const generateToken = async (payload) => {
  return new Promise((resolve, reject) => {
    // Ejecutar jwt.sign en el siguiente tick del event loop para evitar segfaults
    setImmediate(() => {
      try {
        console.log('🔑 [JWT] Generando token (async) con payload:', { userId: payload.userId, email: payload.email, role: payload.role });

        const token = jwt.sign(payload, JWT_SECRET, {
          expiresIn: JWT_EXPIRES_IN
        });

        console.log('✅ [JWT] Token generado correctamente');
        resolve(token);
      } catch (error) {
        console.error('❌ [JWT] Error generando token:', error);
        reject(error);
      }
    });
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