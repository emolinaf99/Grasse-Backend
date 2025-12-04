import User from '../models/User.js';
import { generateToken } from '../utils/jwt.js';
import { validationResult } from 'express-validator';

export const register = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: errors.array()
      });
    }

    const { email, password, name, first_name, last_name, phone, role = 'cliente' } = req.body;

    // Si viene 'name', dividir en first_name y last_name
    let firstName = first_name;
    let lastName = last_name;
    
    if (name && !first_name && !last_name) {
      const nameParts = name.trim().split(' ');
      firstName = nameParts[0];
      lastName = nameParts.slice(1).join(' ') || '';
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'El email ya está registrado'
      });
    }

    const user = await User.create({
      email,
      password,
      first_name: firstName,
      last_name: lastName,
      phone,
      role: role === 'admin' && req.user?.role !== 'admin' ? 'cliente' : role
    });

    const token = await generateToken({
      userId: user.id,
      email: user.email,
      role: user.role
    });

    const userResponse = {
      id: user.id,
      email: user.email,
      name: `${user.first_name || ''} ${user.last_name || ''}`.trim(),
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      phone: user.phone || '',
      role: user.role,
      is_active: user.is_active
    };

    // Set HttpOnly cookie
    res.cookie('authToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production', // Use secure in production
      sameSite: 'lax', // Usar 'lax' incluso en producción para compatibilidad con proxies
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      path: '/'
    });

    res.status(201).json({
      success: true,
      message: 'Usuario registrado exitosamente',
      user: userResponse,
      token: token
    });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

export const login = async (req, res) => {
  try {
    console.log('🔐 [LOGIN] Iniciando proceso de login...');

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ [LOGIN] Errores de validación:', errors.array());
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;
    console.log('📧 [LOGIN] Intento de login para:', email);

    const user = await User.findOne({ where: { email } });
    if (!user) {
      console.log('❌ [LOGIN] Usuario no encontrado:', email);
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    if (!user.is_active) {
      console.log('❌ [LOGIN] Usuario inactivo:', email);
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    console.log('🔍 [LOGIN] Usuario encontrado, verificando contraseña...');
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      console.log('❌ [LOGIN] Contraseña inválida para:', email);
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    console.log('✅ [LOGIN] Contraseña válida, generando token...');
    const token = await generateToken({
      userId: user.id,
      email: user.email,
      role: user.role
    });
    console.log('✅ [LOGIN] Token generado exitosamente');

    console.log('📋 [LOGIN] Construyendo respuesta de usuario...');
    const userResponse = {
      id: user.id,
      email: user.email,
      name: `${user.first_name || ''} ${user.last_name || ''}`.trim(),
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      phone: user.phone || '',
      role: user.role,
      is_active: user.is_active
    };
    console.log('✅ [LOGIN] Respuesta de usuario construida');

    console.log('🍪 [LOGIN] Configurando cookie...');
    // Set HttpOnly cookie
    res.cookie('authToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production', // Use secure in production
      sameSite: 'lax', // Usar 'lax' incluso en producción para compatibilidad con proxies
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      path: '/'
    });
    console.log('✅ [LOGIN] Cookie configurada correctamente');

    console.log('📤 [LOGIN] Enviando respuesta JSON...');
    res.json({
      success: true,
      message: 'Inicio de sesión exitoso',
      user: userResponse,
      token: token
    });
    console.log('✅ [LOGIN] Login exitoso para:', email);

  } catch (error) {
    console.error('❌ [LOGIN] Error crítico en login:', {
      message: error.message,
      stack: error.stack,
      name: error.name
    });

    // Si no se ha enviado la respuesta aún
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        ...(process.env.NODE_ENV !== 'production' && { error: error.message })
      });
    }
  }
};

export const getProfile = async (req, res) => {
  try {
    const userResponse = {
      id: req.user.id,
      email: req.user.email,
      newsletter: req.user.newsletter,
      name: `${req.user.first_name} ${req.user.last_name}`.trim(),
      first_name: req.user.first_name,
      last_name: req.user.last_name,
      phone: req.user.phone,
      document: req.user.document,
      role: req.user.role,
      address: req.user.address,
      address_details: req.user.address_details,
      city: req.user.city,
      department: req.user.department,
      postal_code: req.user.postal_code,
      country: req.user.country,
      is_active: req.user.is_active
    };

    res.json({
      success: true,
      data: { user: userResponse }
    });
  } catch (error) {
    console.error('Error obteniendo perfil:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: errors.array()
      });
    }

    const {
      first_name,
      last_name,
      phone,
      document,
      address,
      address_details,
      city,
      department,
      postal_code,
      country,
      newsletter
    } = req.body;

    // Only update fields that are provided
    const updateData = {};
    if (first_name !== undefined) updateData.first_name = first_name;
    if (last_name !== undefined) updateData.last_name = last_name;
    if (phone !== undefined) updateData.phone = phone;
    if (document !== undefined) updateData.document = document;
    if (address !== undefined) updateData.address = address;
    if (address_details !== undefined) updateData.address_details = address_details;
    if (city !== undefined) updateData.city = city;
    if (department !== undefined) updateData.department = department;
    if (postal_code !== undefined) updateData.postal_code = postal_code;
    if (country !== undefined) updateData.country = country;
    if (newsletter !== undefined) updateData.newsletter = newsletter;

    await req.user.update(updateData);

    const userResponse = {
      id: req.user.id,
      email: req.user.email,
      newsletter: req.user.newsletter,
      name: `${req.user.first_name} ${req.user.last_name}`.trim(),
      first_name: req.user.first_name,
      last_name: req.user.last_name,
      phone: req.user.phone,
      document: req.user.document,
      role: req.user.role,
      address: req.user.address,
      address_details: req.user.address_details,
      city: req.user.city,
      department: req.user.department,
      postal_code: req.user.postal_code,
      country: req.user.country,
      is_active: req.user.is_active
    };

    res.json({
      success: true,
      message: 'Perfil actualizado exitosamente',
      data: { user: userResponse }
    });
  } catch (error) {
    console.error('Error actualizando perfil:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

export const logout = async (req, res) => {
  try {
    // Clear the HttpOnly cookie
    res.clearCookie('authToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax', // Usar 'lax' incluso en producción para compatibilidad con proxies
      path: '/'
    });

    res.json({
      success: true,
      message: 'Sesión cerrada exitosamente'
    });
  } catch (error) {
    console.error('Error cerrando sesión:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};