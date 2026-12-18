import Fragrance from '../models/Fragrance.js';
import House from '../models/House.js';
import ProductVariant from '../models/ProductVariant.js';
import Category from '../models/Category.js';
import TypeVolume from '../models/TypeVolume.js';
import sequelize from '../config/database.js';
import { Op } from 'sequelize';
import { toFragranceImagePath, removeFragranceImageFile } from '../utils/fragranceImage.js';

// Si la operación falla, la foto que acaba de subir multer no debe quedar huérfana en el disco
const discardUploadedImage = async (req) => {
  if (req.file) {
    await removeFragranceImageFile(toFragranceImagePath(req.file.filename));
  }
};

// Obtener todas las fragancias con filtros
export async function getAllFragrances(req, res) {
  try {
    const { house_id, gender, is_featured, search, limit, offset, is_active, has_image } = req.query;

    const where = {};

    // Filtro de estado activo/inactivo
    if (is_active !== undefined) {
      where.is_active = is_active === 'true';
    }
    // Si no se especifica is_active, mostrar todas las fragancias (para admin)

    if (house_id) where.house_id = house_id;
    if (gender && ['masculino', 'femenino', 'unisex', 'todos'].includes(gender)) {
      where.gender = gender;
    }
    if (is_featured === 'true') where.is_featured = true;
    // Filtro por foto del perfume original (sin foto se guarda siempre NULL)
    if (has_image === 'true') where.image = { [Op.ne]: null };
    if (has_image === 'false') where.image = null;
    if (search) {
      where.name = { [Op.like]: `%${search}%` };
    }

    const queryOptions = {
      where,
      include: [
        {
          model: House,
          as: 'house',
          attributes: ['id', 'name', 'logo', 'country']
        }
      ],
      order: [['name', 'ASC']],
      distinct: true
    };

    if (limit) queryOptions.limit = parseInt(limit);
    if (offset) queryOptions.offset = parseInt(offset);

    const fragrances = await Fragrance.findAll(queryOptions);

    res.json({
      success: true,
      data: fragrances
    });
  } catch (error) {
    console.error('Error al obtener fragancias:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener fragancias'
    });
  }
}

// Obtener detalle de fragancia por ID
export async function getFragranceById(req, res) {
  try {
    const { id } = req.params;

    const fragrance = await Fragrance.findByPk(id, {
      include: [
        {
          model: House,
          as: 'house',
          attributes: ['id', 'name', 'description', 'logo', 'country']
        },
        {
          model: ProductVariant,
          as: 'variants',
          where: { is_active: true },
          required: false,
          include: [
            {
              model: Category,
              as: 'category',
              include: [
                {
                  model: TypeVolume,
                  as: 'typeSize',
                  attributes: ['id', 'description', 'abbreviation']
                }
              ]
            }
          ]
        }
      ]
    });

    if (!fragrance) {
      return res.status(404).json({
        success: false,
        message: 'Fragancia no encontrada'
      });
    }

    res.json({
      success: true,
      fragrance
    });
  } catch (error) {
    console.error('Error al obtener fragancia:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener fragancia'
    });
  }
}

// Obtener fragancias nuevas (destacadas o más recientes)
export async function getNewFragrances(req, res) {
  try {
    const fragrances = await Fragrance.findAll({
      where: { is_active: true, is_featured: true },
      include: [
        {
          model: House,
          as: 'house',
          attributes: ['id', 'name', 'logo', 'country']
        },
        {
          model: ProductVariant,
          as: 'variants',
          where: { is_active: true },
          required: false,
          include: [
            { model: Category, as: 'category', attributes: ['id', 'name'] }
          ]
        }
      ],
      order: [['created_at', 'DESC']],
      limit: 12
    });

    // Agregar precio mínimo por fragancia
    const fragrancesWithPrices = fragrances.map(f => {
      const fragranceData = f.toJSON();
      if (fragranceData.variants && fragranceData.variants.length > 0) {
        const prices = fragranceData.variants.map(v => {
          const finalPrice = v.price * (1 - v.discount_percentage / 100);
          return {
            price: v.price,
            final_price: finalPrice,
            discount_percentage: v.discount_percentage
          };
        });
        fragranceData.min_price = Math.min(...prices.map(p => p.final_price));
      }
      return fragranceData;
    });

    res.json({
      success: true,
      data: {
        products: fragrancesWithPrices
      }
    });
  } catch (error) {
    console.error('Error al obtener fragancias nuevas:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener fragancias nuevas'
    });
  }
}

// Obtener fragancias con descuento
export async function getDiscountedFragrances(req, res) {
  try {
    // Obtener todas las fragancias activas
    const fragrances = await Fragrance.findAll({
      where: { is_active: true },
      include: [
        {
          model: House,
          as: 'house',
          attributes: ['id', 'name', 'logo', 'country']
        },
        {
          model: ProductVariant,
          as: 'variants',
          where: {
            is_active: true,
            discount_percentage: { [Op.gt]: 0 }
          },
          required: true,
          include: [
            { model: Category, as: 'category', attributes: ['id', 'name'] }
          ]
        }
      ],
      order: [['name', 'ASC']]
    });

    // Agregar precio y descuento
    const fragrancesWithDiscounts = fragrances.map(f => {
      const fragranceData = f.toJSON();
      if (fragranceData.variants && fragranceData.variants.length > 0) {
        // Calcular el descuento máximo
        const maxDiscount = Math.max(...fragranceData.variants.map(v => v.discount_percentage));
        fragranceData.discount_percentage = maxDiscount;

        // Calcular precios
        const prices = fragranceData.variants.map(v => ({
          price: v.price,
          final_price: v.price * (1 - v.discount_percentage / 100)
        }));

        fragranceData.min_price = Math.min(...prices.map(p => p.price));
        fragranceData.min_final_price = Math.min(...prices.map(p => p.final_price));
      }
      return fragranceData;
    });

    res.json({
      success: true,
      data: {
        products: fragrancesWithDiscounts
      }
    });
  } catch (error) {
    console.error('Error al obtener fragancias con descuento:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener fragancias con descuento'
    });
  }
}

// Crear fragrance (admin)
export async function createFragrance(req, res) {
  const transaction = await sequelize.transaction();

  try {
    const {
      house_id,
      name,
      description,
      gender,
      top_notes,
      middle_notes,
      base_notes,
      is_featured,
      variants // JSON string: [{ category_id, volume_id, price, discount_percentage, stock }]
    } = req.body;

    // Validar datos básicos
    if (!house_id || !name || !gender) {
      await transaction.rollback();
      await discardUploadedImage(req);
      return res.status(400).json({
        success: false,
        message: 'Faltan campos requeridos: house_id, name, gender'
      });
    }

    // Crear fragancia
    const fragrance = await Fragrance.create({
      house_id,
      name,
      description,
      gender,
      top_notes,
      middle_notes,
      base_notes,
      is_featured: is_featured === 'true' || is_featured === true,
      is_active: true,
      image: req.file ? toFragranceImagePath(req.file.filename) : null
    }, { transaction });

    // Crear variantes
    if (variants) {
      const variantsArray = typeof variants === 'string' ? JSON.parse(variants) : variants;

      if (Array.isArray(variantsArray) && variantsArray.length > 0) {
        const house = await House.findByPk(house_id);

        for (const variant of variantsArray) {
          const sku = `${house.name.toUpperCase()}-${name.toUpperCase()}-${variant.category_id}-${variant.volume_id}`
            .replace(/\s+/g, '-')
            .replace(/[^A-Z0-9-]/g, '');

          await ProductVariant.create({
            fragrance_id: fragrance.id,
            category_id: variant.category_id,
            volume_id: variant.volume_id,
            price: variant.price,
            discount_percentage: variant.discount_percentage || 0,
            stock: variant.stock || 0,
            sku,
            is_active: true
          }, { transaction });
        }
      }
    }

    await transaction.commit();

    // Retornar fragancia completa
    const newFragrance = await Fragrance.findByPk(fragrance.id, {
      include: [
        { model: House, as: 'house' },
        {
          model: ProductVariant,
          as: 'variants',
          include: [
            { model: Category, as: 'category' }
          ]
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Fragancia creada exitosamente',
      fragrance: newFragrance
    });

  } catch (error) {
    const wasCommitted = transaction.finished === 'commit';

    // Solo hacer rollback si la transacción no ha sido finalizada
    if (!transaction.finished) {
      await transaction.rollback();
    }
    // Si la fragancia no quedó guardada, la foto recién subida no se conserva
    if (!wasCommitted) {
      await discardUploadedImage(req);
    }
    console.error('Error al crear fragancia:', error);

    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({
        success: false,
        message: 'Ya existe una fragancia con ese nombre, casa y sexo'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error al crear fragancia: ' + error.message
    });
  }
}

// Actualizar fragancia (admin)
export async function updateFragrance(req, res) {
  const transaction = await sequelize.transaction();

  try {
    const { id } = req.params;
    const {
      house_id,
      name,
      description,
      gender,
      top_notes,
      middle_notes,
      base_notes,
      is_featured,
      is_active,
      variants,
      remove_image // 'true' para quitar la foto actual sin reemplazarla
    } = req.body;

    const fragrance = await Fragrance.findByPk(id, { transaction });

    if (!fragrance) {
      await transaction.rollback();
      await discardUploadedImage(req);
      return res.status(404).json({
        success: false,
        message: 'Fragancia no encontrada'
      });
    }

    const previousImage = fragrance.image;

    // Actualizar campos básicos
    if (house_id) fragrance.house_id = house_id;
    if (name) fragrance.name = name;
    if (description !== undefined) fragrance.description = description;
    if (gender) fragrance.gender = gender;
    if (top_notes !== undefined) fragrance.top_notes = top_notes;
    if (middle_notes !== undefined) fragrance.middle_notes = middle_notes;
    if (base_notes !== undefined) fragrance.base_notes = base_notes;
    if (is_featured !== undefined) fragrance.is_featured = is_featured === 'true' || is_featured === true;
    if (is_active !== undefined) fragrance.is_active = is_active === 'true' || is_active === true;

    // Foto del perfume original: una nueva reemplaza la actual; remove_image la quita
    if (req.file) {
      fragrance.image = toFragranceImagePath(req.file.filename);
    } else if (remove_image === 'true' || remove_image === true) {
      fragrance.image = null;
    }

    await fragrance.save({ transaction });

    // Actualizar variantes
    if (variants) {
      // Eliminar variantes existentes
      await ProductVariant.destroy({
        where: { fragrance_id: id },
        transaction
      });

      // Crear nuevas variantes
      const variantsArray = typeof variants === 'string' ? JSON.parse(variants) : variants;

      if (Array.isArray(variantsArray) && variantsArray.length > 0) {
        const house = await House.findByPk(fragrance.house_id);

        for (const variant of variantsArray) {
          const sku = `${house.name.toUpperCase()}-${fragrance.name.toUpperCase()}-${variant.category_id}-${variant.volume_id}`
            .replace(/\s+/g, '-')
            .replace(/[^A-Z0-9-]/g, '');

          await ProductVariant.create({
            fragrance_id: id,
            category_id: variant.category_id,
            volume_id: variant.volume_id,
            price: variant.price,
            discount_percentage: variant.discount_percentage || 0,
            stock: variant.stock || 0,
            sku,
            is_active: true
          }, { transaction });
        }
      }
    }

    await transaction.commit();

    // Ya guardada la fragancia, la foto anterior (reemplazada o quitada) se borra del disco
    if (previousImage && previousImage !== fragrance.image) {
      await removeFragranceImageFile(previousImage);
    }

    // Retornar fragancia actualizada
    const updatedFragrance = await Fragrance.findByPk(id, {
      include: [
        { model: House, as: 'house' },
        {
          model: ProductVariant,
          as: 'variants',
          include: [
            { model: Category, as: 'category' }
          ]
        }
      ]
    });

    res.json({
      success: true,
      message: 'Fragancia actualizada exitosamente',
      fragrance: updatedFragrance
    });

  } catch (error) {
    const wasCommitted = transaction.finished === 'commit';

    // Solo hacer rollback si la transacción no ha sido finalizada
    if (!transaction.finished) {
      await transaction.rollback();
    }
    // Si los cambios no quedaron guardados, la foto recién subida no se conserva
    if (!wasCommitted) {
      await discardUploadedImage(req);
    }
    console.error('Error al actualizar fragancia:', error);

    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({
        success: false,
        message: 'Ya existe una fragancia con ese nombre, casa y sexo'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error al actualizar fragancia: ' + error.message
    });
  }
}

// Eliminar fragancia (admin)
export async function deleteFragrance(req, res) {
  try {
    const { id } = req.params;

    const fragrance = await Fragrance.findByPk(id, {
      include: [{
        model: ProductVariant,
        as: 'variants'
      }]
    });

    if (!fragrance) {
      return res.status(404).json({
        success: false,
        message: 'Fragancia no encontrada'
      });
    }

    // En lugar de eliminar, desactivar si tiene variantes con stock
    const hasStock = fragrance.variants && fragrance.variants.some(v => v.stock > 0);

    if (hasStock) {
      fragrance.is_active = false;
      await fragrance.save();

      return res.json({
        success: true,
        message: 'Fragancia desactivada exitosamente (tiene stock)'
      });
    }

    // Eliminar completamente si no tiene stock
    const imagePath = fragrance.image;
    await fragrance.destroy();
    await removeFragranceImageFile(imagePath);

    res.json({
      success: true,
      message: 'Fragancia eliminada exitosamente'
    });
  } catch (error) {
    console.error('Error al eliminar fragancia:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar fragancia'
    });
  }
}

// Obtener fragancias destacadas
export async function getFeaturedFragrances(req, res) {
  try {
    const fragrances = await Fragrance.findAll({
      where: {
        is_featured: true,
        is_active: true
      },
      include: [
        {
          model: House,
          as: 'house',
          attributes: ['id', 'name', 'logo']
        },
        {
          model: ProductVariant,
          as: 'variants',
          where: { is_active: true },
          required: false
        }
      ],
      limit: 10,
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      fragrances
    });
  } catch (error) {
    console.error('Error al obtener fragancias destacadas:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener fragancias destacadas'
    });
  }
}

/**
 * GET /api/fragrances/mas-vendidas
 * Obtener las 10 fragancias más vendidas en total
 * Basado en la cantidad de unidades vendidas en órdenes confirmadas
 *
 * Si existe al menos una venta en la base de datos, usa SOLO datos reales.
 * El fallback solo se usa si NO hay ninguna orden en el sistema.
 */
export async function getMasVendidas(req, res) {
  try {
    // Primero verificar si existen órdenes confirmadas en el sistema
    const [orderCheck] = await sequelize.query(`
      SELECT COUNT(*) as total_orders
      FROM orders
      WHERE status IN ('confirmed', 'processing', 'finished', 'shipped', 'delivered')
    `);

    const hasOrders = orderCheck[0]?.total_orders > 0;

    // Consulta SQL para obtener las 10 fragancias más vendidas
    const [topFragrances] = await sequelize.query(`
      SELECT
        f.id,
        f.name,
        f.description,
        f.gender,
        f.image,
        f.house_id,
        h.name as house_name,
        h.logo as house_logo,
        SUM(oi.quantity) as total_vendido
      FROM fragrances f
      INNER JOIN houses h ON f.house_id = h.id
      INNER JOIN order_items oi ON f.name = oi.fragrance_name AND h.name = oi.house_name
      INNER JOIN orders o ON oi.order_id = o.id
      WHERE f.is_active = 1
        AND o.status IN ('confirmed', 'processing', 'finished', 'shipped', 'delivered')
      GROUP BY f.id, f.name, f.description, f.gender, f.image, f.house_id, h.name, h.logo
      ORDER BY total_vendido DESC
      LIMIT 10
    `);

    // Si hay órdenes en el sistema, usar SOLO datos reales (sin fallback)
    if (hasOrders) {
      res.json({
        success: true,
        data: {
          fragrances: topFragrances // Puede estar vacío si las fragancias no coinciden
        }
      });
      return;
    }

    // SOLO usar fallback si NO hay ninguna orden en el sistema
    const fallbackFragrances = await Fragrance.findAll({
      where: { is_active: true },
      include: [
        {
          model: House,
          as: 'house',
          attributes: ['id', 'name', 'logo']
        }
      ],
      limit: 10,
      order: [['is_featured', 'DESC'], ['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        fragrances: fallbackFragrances.map(f => ({
          id: f.id,
          name: f.name,
          description: f.description,
          gender: f.gender,
          image: f.image,
          house_id: f.house_id,
          house_name: f.house?.name,
          house_logo: f.house?.logo,
          total_vendido: 0
        }))
      }
    });
  } catch (error) {
    console.error('Error al obtener fragancias más vendidas:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener fragancias más vendidas'
    });
  }
}
