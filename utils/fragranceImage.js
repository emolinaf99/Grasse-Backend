import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Carpeta donde se guardan las fotos de los perfumes originales (la crea database/init.js al arrancar)
export const FRAGRANCE_UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads', 'fragrances');

// Prefijo público con el que Express sirve esa carpeta (app.use('/uploads', ...))
export const FRAGRANCE_PUBLIC_PREFIX = '/uploads/fragrances/';

// Extensión que se guarda según el tipo de imagen permitido
export const FRAGRANCE_IMAGE_EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

export const toFragranceImagePath = (filename) => `${FRAGRANCE_PUBLIC_PREFIX}${filename}`;

/**
 * Borra una foto de fragancia a partir de su ruta pública (/uploads/fragrances/archivo.webp).
 * Solo toca archivos dentro de la carpeta de fotos de fragancias y nunca falla si el archivo ya no existe.
 */
export const removeFragranceImageFile = async (publicPath) => {
  if (typeof publicPath !== 'string' || !publicPath.startsWith(FRAGRANCE_PUBLIC_PREFIX)) return;

  const filePath = path.join(FRAGRANCE_UPLOAD_DIR, path.basename(publicPath));

  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('⚠️ No se pudo borrar la foto de la fragancia:', filePath, error.message);
    }
  }
};

/**
 * Comprueba los primeros bytes del archivo (la "firma" real del formato) para asegurar que es
 * JPG, PNG o WebP de verdad y no otro tipo de archivo con la extensión cambiada.
 */
export const hasValidImageSignature = async (filePath) => {
  let handle;

  try {
    handle = await fs.promises.open(filePath, 'r');
    const buffer = Buffer.alloc(12);
    const { bytesRead } = await handle.read(buffer, 0, 12, 0);

    if (bytesRead < 12) return false;

    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng = buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const isWebp = buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';

    return isJpeg || isPng || isWebp;
  } catch (error) {
    return false;
  } finally {
    if (handle) await handle.close();
  }
};
