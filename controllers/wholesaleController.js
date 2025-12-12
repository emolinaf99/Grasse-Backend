import WholesaleRequest from '../models/WholesaleRequest.js';
import { validationResult } from 'express-validator';

/**
 * Submit a wholesale request
 * POST /api/mayoristas/solicitud
 * Public endpoint
 */
export const submitRequest = async (req, res) => {
  try {
    // Validar datos
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Datos inválidos',
        errors: errors.array()
      });
    }

    const {
      company_name,
      contact_name,
      email,
      phone,
      city,
      business_type,
      estimated_volume,
      message
    } = req.body;

    // Crear solicitud
    const request = await WholesaleRequest.create({
      company_name,
      contact_name,
      email,
      phone,
      city,
      business_type,
      estimated_volume,
      message,
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      message: 'Solicitud enviada exitosamente',
      data: {
        id: request.id,
        company_name: request.company_name,
        contact_name: request.contact_name,
        email: request.email
      }
    });
  } catch (error) {
    console.error('Error submitting wholesale request:', error);
    res.status(500).json({
      message: 'Error al enviar la solicitud',
      error: error.message
    });
  }
};

/**
 * Get all wholesale requests (Admin only)
 * GET /api/mayoristas/solicitudes
 * Admin endpoint
 */
export const getAllRequests = async (req, res) => {
  try {
    const { status } = req.query;

    const where = {};
    if (status) {
      where.status = status;
    }

    const requests = await WholesaleRequest.findAll({
      where,
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: requests
    });
  } catch (error) {
    console.error('Error fetching wholesale requests:', error);
    res.status(500).json({
      message: 'Error al obtener las solicitudes',
      error: error.message
    });
  }
};

/**
 * Get a single wholesale request by ID (Admin only)
 * GET /api/mayoristas/solicitudes/:id
 * Admin endpoint
 */
export const getRequestById = async (req, res) => {
  try {
    const { id } = req.params;

    const request = await WholesaleRequest.findByPk(id);

    if (!request) {
      return res.status(404).json({
        message: 'Solicitud no encontrada'
      });
    }

    res.json({
      success: true,
      data: request
    });
  } catch (error) {
    console.error('Error fetching wholesale request:', error);
    res.status(500).json({
      message: 'Error al obtener la solicitud',
      error: error.message
    });
  }
};

/**
 * Update wholesale request status (Admin only)
 * PUT /api/mayoristas/solicitudes/:id
 * Admin endpoint
 */
export const updateRequestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const request = await WholesaleRequest.findByPk(id);

    if (!request) {
      return res.status(404).json({
        message: 'Solicitud no encontrada'
      });
    }

    // Actualizar campos
    if (status) {
      request.status = status;
    }
    if (notes !== undefined) {
      request.notes = notes;
    }

    await request.save();

    res.json({
      success: true,
      message: 'Solicitud actualizada exitosamente',
      data: request
    });
  } catch (error) {
    console.error('Error updating wholesale request:', error);
    res.status(500).json({
      message: 'Error al actualizar la solicitud',
      error: error.message
    });
  }
};

/**
 * Delete wholesale request (Admin only)
 * DELETE /api/mayoristas/solicitudes/:id
 * Admin endpoint
 */
export const deleteRequest = async (req, res) => {
  try {
    const { id } = req.params;

    const request = await WholesaleRequest.findByPk(id);

    if (!request) {
      return res.status(404).json({
        message: 'Solicitud no encontrada'
      });
    }

    await request.destroy();

    res.json({
      success: true,
      message: 'Solicitud eliminada exitosamente'
    });
  } catch (error) {
    console.error('Error deleting wholesale request:', error);
    res.status(500).json({
      message: 'Error al eliminar la solicitud',
      error: error.message
    });
  }
};
