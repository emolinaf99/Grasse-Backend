import Fragrance from '../models/Fragrance.js';
import House from '../models/House.js';
import FragranceImage from '../models/FragranceImage.js';
import ProductVariant from '../models/ProductVariant.js';
import Category from '../models/Category.js';
import Volume from '../models/Volume.js';
import sequelize from '../config/database.js';
import { Op } from 'sequelize';

// Obtener todas las fragancias con filtros
export async function getAllFragrances(req, res) {
  try {
    const { house_id, gender, is_featured, search, limit, offset } = req.query;

    const where = { is_active: true };

    if (house_id) where.house_id = house_id;
    if (gender && ['masculino', 'femenino', 'unisex'].includes(gender)) {
      where.gender = gender;
    }
    if (is_featured === 'true') where.is_featured = true;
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
        },
        {
          model: FragranceImage,
          as: 'images',
          order: [['sort_order', 'ASC']],
          limit: 1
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
          model: FragranceImage,
          as: 'images',
          order: [['sort_order', 'ASC']]
        },
        {
          model: ProductVariant,
          as: 'variants',
          where: { is_active: true },
          required: false,
          include: [
            { model: Volume, as: 'volume' },
            { model: Category, as: 'category' }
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
          model: FragranceImage,
          as: 'images',
          order: [['sort_order', 'ASC']],
          limit: 1
        },
        {
          model: ProductVariant,
          as: 'variants',
          where: { is_active: true },
          required: false,
          include: [
            { model: Volume, as: 'volume', attributes: ['id', 'name'] },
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
          model: FragranceImage,
          as: 'images',
          order: [['sort_order', 'ASC']],
          limit: 1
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
            { model: Volume, as: 'volume', attributes: ['id', 'name'] },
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
      is_active: true
    }, { transaction });

    // Procesar imagen principal (PNG para 360°)
    if (req.files && req.files.main_image && req.files.main_image.length > 0) {
      const mainImageFile = req.files.main_image[0];
      fragrance.main_image = mainImageFile.filename;

      // Guardar también en FragranceImage marcada como principal
      await FragranceImage.create({
        fragrance_id: fragrance.id,
        image_url: mainImageFile.filename,
        is_main: true,
        sort_order: 0
      }, { transaction });

      await fragrance.save({ transaction });
    }

    // Procesar imágenes de galería (normales, sin animación)
    if (req.files && req.files.gallery_images && req.files.gallery_images.length > 0) {
      for (let i = 0; i < req.files.gallery_images.length; i++) {
        const file = req.files.gallery_images[i];
        await FragranceImage.create({
          fragrance_id: fragrance.id,
          image_url: file.filename,
          is_main: false,
          sort_order: i + 1  // +1 porque la principal es 0
        }, { transaction });
      }
    }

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
        { model: FragranceImage, as: 'images' },
        {
          model: ProductVariant,
          as: 'variants',
          include: [
            { model: Volume, as: 'volume' },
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
    // Solo hacer rollback si la transacción no ha sido finalizada
    if (!transaction.finished) {
      await transaction.rollback();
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
      keepExistingImages // IDs de imágenes a mantener
    } = req.body;

    const fragrance = await Fragrance.findByPk(id, { transaction });

    if (!fragrance) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Fragancia no encontrada'
      });
    }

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

    await fragrance.save({ transaction });

    // Gestionar imagen principal (PNG para 360°)
    if (req.files && req.files.main_image && req.files.main_image.length > 0) {
      const mainImageFile = req.files.main_image[0];

      // Eliminar la imagen principal anterior de FragranceImage
      await FragranceImage.destroy({
        where: {
          fragrance_id: id,
          is_main: true
        },
        transaction
      });

      // Agregar nueva imagen principal
      await FragranceImage.create({
        fragrance_id: id,
        image_url: mainImageFile.filename,
        is_main: true,
        sort_order: 0
      }, { transaction });

      fragrance.main_image = mainImageFile.filename;
      await fragrance.save({ transaction });
    }

    // Gestionar imágenes de galería (normales, sin animación)
    if (req.files && req.files.gallery_images && req.files.gallery_images.length > 0) {
      // Eliminar imágenes de galería anteriores (no la principal)
      await FragranceImage.destroy({
        where: {
          fragrance_id: id,
          is_main: false
        },
        transaction
      });

      // Agregar nuevas imágenes de galería
      for (let i = 0; i < req.files.gallery_images.length; i++) {
        const file = req.files.gallery_images[i];
        await FragranceImage.create({
          fragrance_id: id,
          image_url: file.filename,
          is_main: false,
          sort_order: i + 1  // +1 porque la principal es 0
        }, { transaction });
      }
    }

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

    // Retornar fragancia actualizada
    const updatedFragrance = await Fragrance.findByPk(id, {
      include: [
        { model: House, as: 'house' },
        { model: FragranceImage, as: 'images' },
        {
          model: ProductVariant,
          as: 'variants',
          include: [
            { model: Volume, as: 'volume' },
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
    // Solo hacer rollback si la transacción no ha sido finalizada
    if (!transaction.finished) {
      await transaction.rollback();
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
    await fragrance.destroy();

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
          model: FragranceImage,
          as: 'images',
          where: { is_main: true },
          required: false,
          limit: 1
        },
        {
          model: ProductVariant,
          as: 'variants',
          where: { is_active: true },
          required: false,
          include: [
            { model: Volume, as: 'volume' }
          ]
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
