import Category from '../models/Category.js';
import Product from '../models/Product.js';
import TypeVolume from '../models/TypeVolume.js';
import { validationResult } from 'express-validator';
import { Op } from 'sequelize';

export const getAllCategories = async (req, res) => {
  try {
    const categories = await Category.findAll({
      where: { is_active: true },
      order: [['sort_order', 'ASC'], ['name', 'ASC']]
    });

    res.json({
      success: true,
      data: { categories }
    });
  } catch (error) {
    console.error('Error obteniendo categorías:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

export const getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      volumes,
      gender,
      minPrice,
      maxPrice,
      page = 1,
      limit = 12,
      sortBy = 'created_at',
      sortOrder = 'DESC'
    } = req.query;

    // Construir filtros para productos
    const productWhere = {
      category_id: id,
      is_active: true
    };

    // Filtros de género
    if (gender && ['masculino', 'femenino', 'unisex', 'todos'].includes(gender)) {
      productWhere.gender = gender;
    }

    // Filtros de precio
    if (minPrice) productWhere.price = { [Op.gte]: parseFloat(minPrice) };
    if (maxPrice) {
      productWhere.price = productWhere.price || {};
      productWhere.price[Op.lte] = parseFloat(maxPrice);
    }

    // TODO: Filtros de volumen - necesita reimplementarse con volume_amount/volume_unit
    // if (volumes) {
    //   const volumeArray = Array.isArray(volumes) ? volumes : [volumes];
    //   productWhere.volume_amount = { [Op.in]: volumeArray };
    // }

    const offset = (page - 1) * limit;

    // Obtener la categoría básica
    const category = await Category.findOne({
      where: { id, is_active: true },
      attributes: ['id', 'name', 'description', 'image']
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Categoría no encontrada'
      });
    }

    // Obtener productos de esta categoría
    const { count, rows: products } = await Product.findAndCountAll({
      where: productWhere,
      include: [
        {
          model: Category,
          as: 'category',
          attributes: ['id', 'name']
        }
      ],
      order: [[sortBy, sortOrder.toUpperCase()]],
      limit: parseInt(limit),
      offset: parseInt(offset),
      distinct: true
    });

    // Obtener volúmenes y géneros disponibles para esta categoría (para filtros)
    const availableProducts = await Product.findAll({
      where: { category_id: id, is_active: true },
      attributes: ['id', 'gender', 'volume', 'type_size_id'],
      include: [
        {
          model: TypeVolume,
          as: 'typeSize',
          attributes: ['id', 'description', 'abbreviation']
        }
      ]
    });

    // Extraer volúmenes y géneros únicos
    const availableVolumes = [];
    const availableGenders = new Set();
    const seenVolumes = new Set();

    availableProducts.forEach(product => {
      // Agregar género
      if (product.gender) {
        availableGenders.add(product.gender);
      }

      // Agregar volúmenes (combinar cantidad + unidad de medida)
      if (product.volume && product.typeSize) {
        const volumeKey = `${product.volume}_${product.type_size_id}`;
        if (!seenVolumes.has(volumeKey)) {
          availableVolumes.push({
            amount: product.volume,
            unit: product.typeSize.abbreviation,
            label: `${product.volume}${product.typeSize.abbreviation}`
          });
          seenVolumes.add(volumeKey);
        }
      }
    });

    const totalPages = Math.ceil(count / limit);

    res.json({
      success: true,
      data: {
        category: {
          ...category.toJSON(),
          products
        },
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: count,
          itemsPerPage: parseInt(limit)
        },
        filters: {
          availableVolumes,
          availableGenders: Array.from(availableGenders)
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo categoría:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

export const createCategory = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: errors.array()
      });
    }

    const { name, description, sort_order = 0, type = 'normal' } = req.body;

    // Manejar archivo de imagen subido
    let image = req.body.image; // Para caso de edición sin nueva imagen
    if (req.file) {
      image = req.file.filename; // Usar nueva imagen subida
    }

    const existingCategory = await Category.findOne({ where: { name } });
    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: 'Ya existe una categoría con ese nombre'
      });
    }

    const category = await Category.create({
      name,
      description,
      image,
      sort_order,
      type
    });

    res.status(201).json({
      success: true,
      message: 'Categoría creada exitosamente',
      data: { category }
    });
  } catch (error) {
    console.error('Error creando categoría:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const category = await Category.findByPk(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Categoría no encontrada'
      });
    }

    const { name, description, sort_order, type, is_active } = req.body;

    // Manejar archivo de imagen subido
    let image = req.body.image; // Mantener imagen existente si no se sube nueva
    if (req.file) {
      image = req.file.filename; // Usar nueva imagen subida
    }

    if (name && name !== category.name) {
      const existingCategory = await Category.findOne({
        where: { name, id: { [Op.ne]: id } }
      });
      if (existingCategory) {
        return res.status(409).json({
          success: false,
          message: 'Ya existe una categoría con ese nombre'
        });
      }
    }

    await category.update({
      name,
      description,
      image,
      sort_order,
      type,
      is_active
    });

    res.json({
      success: true,
      message: 'Categoría actualizada exitosamente',
      data: { category }
    });
  } catch (error) {
    console.error('Error actualizando categoría:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await Category.findByPk(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Categoría no encontrada'
      });
    }

    const productsCount = await Product.count({
      where: { category_id: id, is_active: true }
    });

    if (productsCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'No se puede eliminar la categoría porque tiene productos asociados'
      });
    }

    await category.update({ is_active: false });

    res.json({
      success: true,
      message: 'Categoría eliminada exitosamente'
    });
  } catch (error) {
    console.error('Error eliminando categoría:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};