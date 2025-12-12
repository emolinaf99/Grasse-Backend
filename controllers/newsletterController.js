import NewsletterSubscriber from '../models/NewsletterSubscriber.js';
import { validationResult } from 'express-validator';

/**
 * Newsletter Controller
 * Maneja las suscripciones al newsletter
 */

// Suscribir nuevo email
export const subscribe = async (req, res) => {
  try {
    // Validar datos de entrada
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: errors.array()
      });
    }

    const { email } = req.body;

    // Verificar si el email ya existe
    const existingSubscriber = await NewsletterSubscriber.findOne({
      where: { email }
    });

    if (existingSubscriber) {
      if (existingSubscriber.is_active) {
        return res.status(409).json({
          success: false,
          message: 'Este correo ya está suscrito a nuestro newsletter'
        });
      } else {
        // Reactivar suscripción si estaba inactiva
        existingSubscriber.is_active = true;
        existingSubscriber.subscribed_at = new Date();
        await existingSubscriber.save();

        return res.json({
          success: true,
          message: '¡Bienvenido de nuevo! Tu suscripción ha sido reactivada'
        });
      }
    }

    // Crear nueva suscripción
    await NewsletterSubscriber.create({
      email,
      is_active: true,
      subscribed_at: new Date()
    });

    res.status(201).json({
      success: true,
      message: '¡Suscripción exitosa! Pronto recibirás noticias sobre nuevas fragancias'
    });
  } catch (error) {
    console.error('Error en suscripción al newsletter:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Desuscribir email
export const unsubscribe = async (req, res) => {
  try {
    const { email } = req.body;

    const subscriber = await NewsletterSubscriber.findOne({
      where: { email }
    });

    if (!subscriber) {
      return res.status(404).json({
        success: false,
        message: 'Correo no encontrado en nuestra lista'
      });
    }

    subscriber.is_active = false;
    await subscriber.save();

    res.json({
      success: true,
      message: 'Te has desuscrito exitosamente'
    });
  } catch (error) {
    console.error('Error al desuscribir:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener todos los suscriptores (solo admin)
export const getAllSubscribers = async (req, res) => {
  try {
    const { is_active } = req.query;
    const where = {};

    if (is_active !== undefined) {
      where.is_active = is_active === 'true';
    }

    const subscribers = await NewsletterSubscriber.findAll({
      where,
      order: [['subscribed_at', 'DESC']],
      attributes: ['id', 'email', 'is_active', 'subscribed_at', 'created_at']
    });

    res.json({
      success: true,
      data: {
        total: subscribers.length,
        subscribers
      }
    });
  } catch (error) {
    console.error('Error obteniendo suscriptores:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};
