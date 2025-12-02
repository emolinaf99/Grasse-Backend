import crypto from 'crypto';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import nodemailer from 'nodemailer';

// Configurar transporter de nodemailer (usa el mismo que ya tienes en tu app)
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'tu-email@gmail.com',
        pass: process.env.EMAIL_PASS || 'tu-contraseña-app'
    }
});

// Template HTML del email - Diseño minimalista Grasse
const getEmailTemplate = (resetLink, userName) => {
    return `
    <!DOCTYPE html>
    <html lang="es">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Recuperación de Contraseña - Grasse</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background-color: #FAFAFA;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #FAFAFA; padding: 40px 20px;">
            <tr>
                <td align="center">
                    <table width="600" cellpadding="0" cellspacing="0" style="background-color: #FFFFFF; border-radius: 4px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); border: 1px solid #E8E8E8; overflow: hidden;">

                        <!-- Header minimalista -->
                        <tr>
                            <td style="background-color: #2C2C2C; padding: 32px 40px; text-align: center;">
                                <h1 style="color: #FFFFFF; margin: 0; font-size: 24px; font-weight: 300; letter-spacing: 0.1em; text-transform: uppercase;">
                                    GRASSE
                                </h1>
                                <p style="color: #9A9A9A; margin: 8px 0 0 0; font-size: 11px; font-weight: 300; letter-spacing: 0.08em; text-transform: uppercase;">
                                    Perfumería de Autor
                                </p>
                            </td>
                        </tr>

                        <!-- Contenido -->
                        <tr>
                            <td style="padding: 48px 40px;">
                                <h2 style="color: #2C2C2C; margin: 0 0 24px 0; font-size: 18px; font-weight: 300; letter-spacing: 0.04em;">
                                    Recuperación de Contraseña
                                </h2>

                                <p style="color: #6B6B6B; font-size: 15px; line-height: 1.6; margin: 0 0 16px 0; font-weight: 300;">
                                    Hola ${userName || 'estimado cliente'},
                                </p>

                                <p style="color: #6B6B6B; font-size: 15px; line-height: 1.6; margin: 0 0 16px 0; font-weight: 300;">
                                    Hemos recibido una solicitud para restablecer tu contraseña. Si no realizaste esta solicitud, puedes ignorar este correo de forma segura.
                                </p>

                                <p style="color: #6B6B6B; font-size: 15px; line-height: 1.6; margin: 0 0 32px 0; font-weight: 300;">
                                    Para crear una nueva contraseña, haz clic en el siguiente botón:
                                </p>

                                <!-- Botón minimalista -->
                                <table width="100%" cellpadding="0" cellspacing="0">
                                    <tr>
                                        <td align="center" style="padding: 0 0 32px 0;">
                                            <a href="${resetLink}" style="display: inline-block; background: #2C2C2C; color: #FFFFFF; text-decoration: none; padding: 14px 32px; border-radius: 2px; font-size: 11px; font-weight: 400; text-transform: uppercase; letter-spacing: 0.08em;">
                                                Restablecer Contraseña
                                            </a>
                                        </td>
                                    </tr>
                                </table>

                                <!-- Alerta con borde lateral -->
                                <div style="background-color: rgba(165, 138, 121, 0.05); border-left: 3px solid #A58A79; padding: 16px 20px; margin: 0 0 32px 0;">
                                    <p style="color: #2C2C2C; font-size: 13px; line-height: 1.5; margin: 0; font-weight: 400;">
                                        <strong style="font-weight: 500;">Importante:</strong> Este enlace expirará en 15 minutos
                                    </p>
                                    <p style="color: #6B6B6B; font-size: 13px; line-height: 1.5; margin: 8px 0 0 0; font-weight: 300;">
                                        Por razones de seguridad, este enlace solo será válido durante los próximos 15 minutos.
                                    </p>
                                </div>

                                <p style="color: #9A9A9A; font-size: 13px; line-height: 1.6; margin: 0 0 8px 0; font-weight: 300;">
                                    Si el botón no funciona, copia y pega el siguiente enlace en tu navegador:
                                </p>

                                <p style="color: #A58A79; font-size: 12px; word-break: break-all; margin: 0 0 32px 0; font-weight: 300;">
                                    ${resetLink}
                                </p>

                                <hr style="border: none; border-top: 1px solid #E8E8E8; margin: 32px 0;">

                                <p style="color: #9A9A9A; font-size: 12px; line-height: 1.6; margin: 0; font-weight: 300;">
                                    Si no solicitaste este cambio, te recomendamos cambiar tu contraseña de inmediato por seguridad.
                                </p>
                            </td>
                        </tr>

                        <!-- Footer minimalista -->
                        <tr>
                            <td style="background-color: #FAFAFA; padding: 32px 40px; text-align: center; border-top: 1px solid #E8E8E8;">
                                <p style="color: #9A9A9A; font-size: 11px; margin: 0 0 8px 0; font-weight: 300; letter-spacing: 0.02em;">
                                    © 2025 Grasse. Todos los derechos reservados.
                                </p>
                                <p style="color: #9A9A9A; font-size: 10px; margin: 0; font-weight: 300;">
                                    Este es un correo automático, por favor no respondas a este mensaje.
                                </p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    `;
};

// Solicitar recuperación de contraseña
export const requestPasswordReset = async (req, res) => {
    try {
        const { email } = req.body;

        // Validar email
        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'El correo electrónico es requerido'
            });
        }

        // Verificar que el usuario existe
        const user = await User.findOne({ where: { email } });

        if (!user) {
            // Por seguridad, no revelar si el email existe o no
            return res.status(200).json({
                success: true,
                message: 'Si el correo está registrado, recibirás un enlace de recuperación'
            });
        }

        // Generar token aleatorio
        const token = crypto.randomBytes(32).toString('hex');
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

        // Calcular fecha de expiración (15 minutos)
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        // Guardar token en el usuario
        await user.update({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: expiresAt
        });

        // Crear link de recuperación
        const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password/${token}`;

        // Enviar email
        const mailOptions = {
            from: `"Grasse" <${process.env.EMAIL_USER || 'noreply@grassehouse.co'}>`,
            to: email,
            subject: 'Recuperación de Contraseña - Grasse',
            html: getEmailTemplate(resetLink, user.first_name || user.email)
        };

        await transporter.sendMail(mailOptions);

        console.log(`✅ Email de recuperación enviado a: ${email}`);

        res.status(200).json({
            success: true,
            message: 'Si el correo está registrado, recibirás un enlace de recuperación'
        });

    } catch (error) {
        console.error('Error en requestPasswordReset:', error);
        res.status(500).json({
            success: false,
            message: 'Error al procesar la solicitud'
        });
    }
};

// Verificar token de recuperación
export const verifyResetToken = async (req, res) => {
    try {
        const { token } = req.params;

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Token no proporcionado'
            });
        }

        // Hash del token para comparar
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

        // Buscar usuario con este token
        const user = await User.findOne({
            where: {
                resetPasswordToken: hashedToken
            }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Token inválido'
            });
        }

        // Verificar si el token ha expirado
        if (!user.resetPasswordExpires || new Date() > user.resetPasswordExpires) {
            return res.status(400).json({
                success: false,
                message: 'El token ha expirado'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Token válido',
            email: user.email
        });

    } catch (error) {
        console.error('Error en verifyResetToken:', error);
        res.status(500).json({
            success: false,
            message: 'Error al verificar el token'
        });
    }
};

// Restablecer contraseña
export const resetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body;

        if (!token || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Token y nueva contraseña son requeridos'
            });
        }

        // Validar longitud de contraseña
        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'La contraseña debe tener al menos 6 caracteres'
            });
        }

        // Hash del token
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

        // Buscar usuario con este token
        const user = await User.findOne({
            where: {
                resetPasswordToken: hashedToken
            }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Token inválido'
            });
        }

        // Verificar expiración
        if (!user.resetPasswordExpires || new Date() > user.resetPasswordExpires) {
            return res.status(400).json({
                success: false,
                message: 'El token ha expirado'
            });
        }

        // Actualizar contraseña y limpiar token (el hook de User se encarga del hash)
        await user.update({
            password: newPassword,
            resetPasswordToken: null,
            resetPasswordExpires: null
        });

        console.log(`✅ Contraseña actualizada para: ${user.email}`);

        res.status(200).json({
            success: true,
            message: 'Contraseña actualizada exitosamente'
        });

    } catch (error) {
        console.error('Error en resetPassword:', error);
        res.status(500).json({
            success: false,
            message: 'Error al restablecer la contraseña'
        });
    }
};
