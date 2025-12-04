import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export const generateToken = (payload) => {
  try {
    console.log('🔑 [JWT] Generando token con payload:', { userId: payload.userId, email: payload.email, role: payload.role });
    console.log('🔑 [JWT] JWT_SECRET disponible:', !!JWT_SECRET);
    console.log('🔑 [JWT] JWT_EXPIRES_IN:', JWT_EXPIRES_IN);

    const token = jwt.sign(payload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN
    });

    console.log('✅ [JWT] Token generado correctamente');
    return token;
  } catch (error) {
    console.error('❌ [JWT] Error generando token:', {
      message: error.message,
      stack: error.stack,
      payload,
      JWT_SECRET_exists: !!JWT_SECRET,
      JWT_EXPIRES_IN
    });
    throw error;
  }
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