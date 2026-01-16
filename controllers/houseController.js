import House from '../models/House.js';
import Fragrance from '../models/Fragrance.js';
import { Op } from 'sequelize';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Obtener todas las casas activas
export async function getAllHouses(req, res) {
  try {
    const { featured } = req.query;

    const where = { is_active: true };
    if (featured === 'true') {
      // Casas con al menos una fragancia destacada
      where['$fragrances.is_featured$'] = true;
    }

    const houses = await House.findAll({
      where,
      include: featured === 'true' ? [{
        model: Fragrance,
        as: 'fragrances',
        where: { is_featured: true },
        required: true,
        attributes: []
      }] : [],
      attributes: ['id', 'name', 'description', 'logo', 'country'],
      order: [['name', 'ASC']],
      distinct: true
    });

    res.json({
      success: true,
      data: { houses }
    });
  } catch (error) {
    console.error('Error al obtener casas:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener casas'
    });
  }
}

// Obtener una casa por ID
export async function getHouseById(req, res) {
  try {
    const { id } = req.params;

    const house = await House.findByPk(id, {
      include: [{
        model: Fragrance,
        as: 'fragrances',
        where: { is_active: true },
        required: false
      }]
    });

    if (!house) {
      return res.status(404).json({
        success: false,
        message: 'Casa no encontrada'
      });
    }

    res.json({
      success: true,
      house
    });
  } catch (error) {
    console.error('Error al obtener casa:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener casa'
    });
  }
}

// Obtener fragancias por casa
export async function getFragrancesByHouse(req, res) {
  try {
    const { houseId } = req.params;
    const { gender } = req.query;

    const where = { house_id: houseId, is_active: true };
    if (gender && ['masculino', 'femenino', 'unisex', 'todos'].includes(gender)) {
      where.gender = gender;
    }

    const fragrances = await Fragrance.findAll({
      where,
      include: [
        {
          model: House,
          as: 'house',
          attributes: ['id', 'name', 'logo']
        }
      ],
      order: [['name', 'ASC']]
    });

    res.json({
      success: true,
      fragrances
    });
  } catch (error) {
    console.error('Error al obtener fragancias:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener fragancias'
    });
  }
}

// Crear una casa (admin)
export async function createHouse(req, res) {
  try {
    const { name, description, country } = req.body;
    const logo = req.file ? req.file.filename : null;

    const house = await House.create({
      name,
      description,
      country,
      logo,
      is_active: true
    });

    res.status(201).json({
      success: true,
      message: 'Casa creada exitosamente',
      house
    });
  } catch (error) {
    console.error('Error al crear casa:', error);

    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({
        success: false,
        message: 'Ya existe una casa con ese nombre'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error al crear casa'
    });
  }
}

// Actualizar una casa (admin)
export async function updateHouse(req, res) {
  try {
    const { id } = req.params;
    const { name, description, country, is_active } = req.body;

    const house = await House.findByPk(id);

    if (!house) {
      // Si hay archivo subido y la casa no existe, eliminar el archivo
      if (req.file) {
        try {
          await fs.unlink(req.file.path);
        } catch (err) {
          console.error('Error eliminando archivo:', err);
        }
      }

      return res.status(404).json({
        success: false,
        message: 'Casa no encontrada'
      });
    }

    // Si hay nueva imagen, eliminar la anterior
    if (req.file && house.logo) {
      const oldImagePath = path.join(__dirname, '..', 'public', 'uploads', 'houses', house.logo);
      try {
        await fs.unlink(oldImagePath);
      } catch (err) {
        console.warn('No se pudo eliminar imagen anterior:', err.message);
      }
    }

    // Actualizar campos
    if (name) house.name = name;
    if (description !== undefined) house.description = description;
    if (country !== undefined) house.country = country;
    if (is_active !== undefined) house.is_active = is_active;
    if (req.file) house.logo = req.file.filename;

    await house.save();

    res.json({
      success: true,
      message: 'Casa actualizada exitosamente',
      house
    });
  } catch (error) {
    console.error('Error al actualizar casa:', error);

    // Si hay archivo subido y hubo error, intentar eliminarlo
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (err) {
        console.error('Error eliminando archivo:', err);
      }
    }

    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({
        success: false,
        message: 'Ya existe una casa con ese nombre'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error al actualizar casa'
    });
  }
}

// Eliminar una casa (admin)
export async function deleteHouse(req, res) {
  try {
    const { id } = req.params;

    const house = await House.findByPk(id, {
      include: [{
        model: Fragrance,
        as: 'fragrances'
      }]
    });

    if (!house) {
      return res.status(404).json({
        success: false,
        message: 'Casa no encontrada'
      });
    }

    // Verificar si tiene fragancias asociadas
    if (house.fragrances && house.fragrances.length > 0) {
      return res.status(400).json({
        success: false,
        message: `No se puede eliminar la casa porque tiene ${house.fragrances.length} fragancia(s) asociada(s). Elimine las fragancias primero o desactive la casa.`
      });
    }

    await house.destroy();

    res.json({
      success: true,
      message: 'Casa eliminada exitosamente'
    });
  } catch (error) {
    console.error('Error al eliminar casa:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar casa'
    });
  }
}

// ============================================================
// Funciones Admin Panel
// ============================================================

// Obtener todas las casas para admin (incluye inactivas)
export async function getAdminHouses(req, res) {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      status = 'all',
      sortBy = 'name',
      sortOrder = 'ASC'
    } = req.query;

    const offset = (page - 1) * limit;
    const where = {};

    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
        { country: { [Op.like]: `%${search}%` } }
      ];
    }

    if (status === 'active') {
      where.is_active = true;
    } else if (status === 'inactive') {
      where.is_active = false;
    }

    const { count, rows: houses } = await House.findAndCountAll({
      where,
      include: [
        {
          model: Fragrance,
          as: 'fragrances',
          attributes: ['id'],
          required: false
        }
      ],
      order: [[sortBy, sortOrder]],
      limit: parseInt(limit),
      offset,
      distinct: true
    });

    // Agregar contador de fragancias a cada casa
    const housesWithCount = houses.map(house => {
      const houseData = house.toJSON();
      houseData.fragrances_count = houseData.fragrances ? houseData.fragrances.length : 0;
      return houseData;
    });

    res.json({
      success: true,
      data: housesWithCount,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching admin houses:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener casas'
    });
  }
}

// Toggle house active status (admin)
export async function toggleHouseStatus(req, res) {
  try {
    const { id } = req.params;

    const house = await House.findByPk(id);
    if (!house) {
      return res.status(404).json({
        success: false,
        message: 'Casa no encontrada'
      });
    }

    house.is_active = !house.is_active;
    await house.save();

    res.json({
      success: true,
      message: `Casa ${house.is_active ? 'activada' : 'desactivada'} exitosamente`,
      data: house
    });
  } catch (error) {
    console.error('Error toggling house status:', error);
    res.status(500).json({
      success: false,
      message: 'Error al cambiar estado de la casa'
    });
  }
}
