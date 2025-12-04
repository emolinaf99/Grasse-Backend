// Script de prueba para verificar que jwt funciona correctamente
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

console.log('🔍 Testing JWT module...');

const JWT_SECRET = String(process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production');
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

console.log('JWT_SECRET (raw):', process.env.JWT_SECRET);
console.log('JWT_SECRET (type):', typeof process.env.JWT_SECRET);
console.log('JWT_SECRET (converted):', JWT_SECRET);
console.log('JWT_SECRET (converted type):', typeof JWT_SECRET);
console.log('JWT_EXPIRES_IN:', JWT_EXPIRES_IN);

try {
  const payload = {
    userId: 1,
    email: 'test@example.com',
    role: 'admin'
  };

  console.log('Generating token with payload:', payload);

  const token = jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN
  });

  console.log('✅ Token generated successfully!');
  console.log('Token length:', token.length);
  console.log('Token preview:', token.substring(0, 50) + '...');

  // Verificar el token
  const decoded = jwt.verify(token, JWT_SECRET);
  console.log('✅ Token verified successfully!');
  console.log('Decoded payload:', decoded);

  process.exit(0);
} catch (error) {
  console.error('❌ Error:', error.message);
  console.error('Stack:', error.stack);
  process.exit(1);
}
