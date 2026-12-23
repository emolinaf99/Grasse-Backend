import { Product, ProductImage, Category, House, Fragrance, TypeVolume } from '../models/associations.js';
import { validationResult } from 'express-validator';
import { Op } from 'sequelize';
import fs from 'fs/promises';
import path from 'path';
import sequelize from '../config/database.js';

/**
 * Product Controller - Tienda de Perfumes
 *
 * Los productos son el envase/empaque base:
 * - Perfume 100ml Masculino
 * - Crema Hidratante 280gr Femenino
 * - Splash 200ml Unisex
 *
 * El precio es FIJO por producto (no depende de la referencia elegida)
 * Las imágenes son del producto (envase), no de la fragancia
 * El stock es infinito (todo es bajo pedido)
 */

// Helper function para calcular el precio final con descuento
const calculateFinalPrice = (product) => {
  let finalPrice = parseFloat(product.price);
  if (product.discount_percentage > 0) {
    finalPrice = finalPrice - (finalPrice * product.discount_percentage / 100);
  }
  return finalPrice;
};

// Helper function para agregar final_price a un producto
const addFinalPrice = (product) => {
  const productData = product.toJSON ? product.toJSON() : product;
  return {
    ...productData,
    final_price: calculateFinalPrice(productData)
  };
};

// Obtener todos los productos
export const getAllProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      category,
      gender,
      search,
      minPrice,
      maxPrice,
      sortBy = 'created_at',
      sortOrder = 'DESC',
      onSale,
      featured,
      exclude
    } = req.query;

    const offset = (page - 1) * limit;
    const where = { is_active: true };

    if (category) {
      where.category_id = category;
    }

    if (gender && ['masculino', 'femenino', 'unisex', 'todos'].includes(gender)) {
      where.gender = gender;
    }

    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } }
      ];
    }

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price[Op.gte] = minPrice;
      if (maxPrice) where.price[Op.lte] = maxPrice;
    }

    if (onSale === 'true') {
      where.discount_percentage = { [Op.gt]: 0 };
    }

    if (featured === 'true') {
      where.is_featured = true;
    }

    if (exclude) {
      where.id = { [Op.ne]: parseInt(exclude) };
    }

    const { count, rows: products } = await Product.findAndCountAll({
      where,
      include: [
        {
          model: Category,
          as: 'category',
          attributes: ['id', 'name'],
          include: [
            {
              model: TypeVolume,
              as: 'typeSize',
              attributes: ['id', 'description', 'abbreviation']
            }
          ]
        },
        {
          model: ProductImage,
          as: 'images'
        }
      ],
      order: [[sortBy, sortOrder.toUpperCase()]],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    const totalPages = Math.ceil(count / limit);

    // Agregar final_price a todos los productos
    const productsWithFinalPrice = products.map(p => addFinalPrice(p));

    res.json({
      success: true,
      data: {
        products: productsWithFinalPrice,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo productos:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener un producto por ID
export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findOne({
      where: { id, is_active: true },
      include: [
        {
          model: Category,
          as: 'category',
          attributes: ['id', 'name'],
          include: [
            {
              model: TypeVolume,
              as: 'typeSize',
              attributes: ['id', 'description', 'abbreviation']
            }
          ]
        },
        {
          model: ProductImage,
          as: 'images'
        }
      ]
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado'
      });
    }

    const productData = addFinalPrice(product);

    res.json({
      success: true,
      data: productData
    });
  } catch (error) {
    console.error('Error obteniendo producto:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener productos nuevos/destacados
export const getNewProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      gender,
      search,
      minPrice,
      maxPrice,
      sortBy = 'created_at',
      sortOrder = 'DESC',
      exclude
    } = req.query;

    const offset = (page - 1) * limit;
    const where = { is_active: true };

    if (gender && ['masculino', 'femenino', 'unisex', 'todos'].includes(gender)) {
      where.gender = gender;
    }

    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } }
      ];
    }

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price[Op.gte] = minPrice;
      if (maxPrice) where.price[Op.lte] = maxPrice;
    }

    if (exclude) {
      where.id = { [Op.ne]: parseInt(exclude) };
    }

    const { count, rows: products } = await Product.findAndCountAll({
      where,
      include: [
        {
          model: Category,
          as: 'category',
          attributes: ['id', 'name'],
          include: [
            {
              model: TypeVolume,
              as: 'typeSize',
              attributes: ['id', 'description', 'abbreviation']
            }
          ]
        },
        {
          model: ProductImage,
          as: 'images'
        }
      ],
      order: [[sortBy, sortOrder.toUpperCase()]],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    const totalPages = Math.ceil(count / limit);
    const productsWithFinalPrice = products.map(p => addFinalPrice(p));

    res.json({
      success: true,
      data: {
        products: productsWithFinalPrice,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo productos nuevos:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener productos en rebaja
export const getSaleProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      gender,
      search,
      minPrice,
      maxPrice,
      sortBy = 'discount_percentage',
      sortOrder = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    const where = {
      is_active: true,
      discount_percentage: { [Op.gt]: 0 }
    };

    if (gender && ['masculino', 'femenino', 'unisex', 'todos'].includes(gender)) {
      where.gender = gender;
    }

    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } }
      ];
    }

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price[Op.gte] = minPrice;
      if (maxPrice) where.price[Op.lte] = maxPrice;
    }

    const { count, rows: products } = await Product.findAndCountAll({
      where,
      include: [
        {
          model: Category,
          as: 'category',
          attributes: ['id', 'name'],
          include: [
            {
              model: TypeVolume,
              as: 'typeSize',
              attributes: ['id', 'description', 'abbreviation']
            }
          ]
        },
        {
          model: ProductImage,
          as: 'images'
        }
      ],
      order: [[sortBy, sortOrder.toUpperCase()]],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    const totalPages = Math.ceil(count / limit);
    const productsWithFinalPrice = products.map(p => addFinalPrice(p));

    res.json({
      success: true,
      data: {
        products: productsWithFinalPrice,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo productos en rebaja:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Crear producto (admin)
export const createProduct = async (req, res) => {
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
      name,
      description,
      price,
      discount_percentage = 0,
      gender = 'unisex',
      category_id,
      volume,
      type_size_id,
      fragrance_amount,
      is_featured = false
    } = req.body;

    // Validar campos requeridos
    if (!name || !price || !category_id) {
      return res.status(400).json({
        success: false,
        message: 'Campos requeridos: name, price, category_id'
      });
    }

    // Usar transacción para crear producto e imágenes
    const transaction = await sequelize.transaction();

    try {
      // Crear producto
      const product = await Product.create({
        name,
        description,
        price,
        discount_percentage,
        gender,
        category_id,
        volume: volume || null,
        type_size_id: type_size_id || null,
        fragrance_amount: fragrance_amount || null,
        is_featured,
        main_image: null  // Se establecerá después
      }, { transaction });

      // Procesar imagen principal (PNG para 360°)
      if (req.files && req.files.main_image && req.files.main_image.length > 0) {
        const mainImageFile = req.files.main_image[0];
        product.main_image = mainImageFile.filename;

        // Guardar también en ProductImage marcada como principal
        await ProductImage.create({
          product_id: product.id,
          image_url: mainImageFile.filename,
          is_main: true,
          sort_order: 0
        }, { transaction });

        await product.save({ transaction });
      }

      // Procesar imágenes de galería (normales, sin animación)
      if (req.files && req.files.gallery_images && req.files.gallery_images.length > 0) {
        for (let i = 0; i < req.files.gallery_images.length; i++) {
          const file = req.files.gallery_images[i];
          await ProductImage.create({
            product_id: product.id,
            image_url: file.filename,
            is_main: false,
            sort_order: i + 1  // +1 porque la principal es 0
          }, { transaction });
        }
      }

      await transaction.commit();

      // Obtener producto con relaciones
      const productWithRelations = await Product.findByPk(product.id, {
        include: [
          { model: Category, as: 'category', attributes: ['id', 'name'] },
          { model: ProductImage, as: 'images' }
        ]
      });

      res.status(201).json({
        success: true,
        message: 'Producto creado exitosamente',
        data: { product: addFinalPrice(productWithRelations) }
      });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Error creando producto:', error);

    // Eliminar imágenes si hubo error
    if (req.files) {
      const filesToDelete = [];
      if (req.files.main_image) filesToDelete.push(...req.files.main_image);
      if (req.files.gallery_images) filesToDelete.push(...req.files.gallery_images);

      for (const file of filesToDelete) {
        try {
          await fs.unlink(file.path);
        } catch (err) {
          console.error('Error eliminando archivo:', err);
        }
      }
    }

    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Actualizar producto (admin)
export const updateProduct = async (req, res) => {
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
    const product = await Product.findByPk(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado'
      });
    }

    const {
      name,
      description,
      price,
      discount_percentage,
      gender,
      category_id,
      volume,
      type_size_id,
      fragrance_amount,
      is_featured,
      is_active
    } = req.body;

    // Usar transacción
    const transaction = await sequelize.transaction();

    try {
      // Actualizar campos básicos
      if (name) product.name = name;
      if (description !== undefined) product.description = description;
      if (price) product.price = price;
      if (discount_percentage !== undefined) product.discount_percentage = discount_percentage;
      if (gender) product.gender = gender;
      if (category_id) product.category_id = category_id;
      if (volume !== undefined) product.volume = volume;
      if (type_size_id !== undefined) product.type_size_id = type_size_id;
      if (fragrance_amount !== undefined) product.fragrance_amount = fragrance_amount;
      if (is_featured !== undefined) product.is_featured = is_featured;
      if (is_active !== undefined) product.is_active = is_active;

      await product.save({ transaction });

      // Gestionar imagen principal (PNG para 360°)
      if (req.files && req.files.main_image && req.files.main_image.length > 0) {
        const mainImageFile = req.files.main_image[0];

        // Eliminar la imagen principal anterior de ProductImage
        await ProductImage.destroy({
          where: {
            product_id: id,
            is_main: true
          },
          transaction
        });

        // Agregar nueva imagen principal
        await ProductImage.create({
          product_id: id,
          image_url: mainImageFile.filename,
          is_main: true,
          sort_order: 0
        }, { transaction });

        product.main_image = mainImageFile.filename;
        await product.save({ transaction });
      }

      // Gestionar imágenes de galería (normales, sin animación)
      if (req.files && req.files.gallery_images && req.files.gallery_images.length > 0) {
        // Eliminar imágenes de galería anteriores (no la principal)
        await ProductImage.destroy({
          where: {
            product_id: id,
            is_main: false
          },
          transaction
        });

        // Agregar nuevas imágenes de galería
        for (let i = 0; i < req.files.gallery_images.length; i++) {
          const file = req.files.gallery_images[i];
          await ProductImage.create({
            product_id: id,
            image_url: file.filename,
            is_main: false,
            sort_order: i + 1  // +1 porque la principal es 0
          }, { transaction });
        }
      }

      await transaction.commit();

      // Obtener producto actualizado con relaciones
      const updatedProduct = await Product.findByPk(id, {
        include: [
          { model: Category, as: 'category', attributes: ['id', 'name'] },
          { model: ProductImage, as: 'images' }
        ]
      });

      res.json({
        success: true,
        message: 'Producto actualizado exitosamente',
        data: { product: addFinalPrice(updatedProduct) }
      });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Error actualizando producto:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Desactivar producto (admin)
export const deactivateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByPk(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado'
      });
    }

    await product.update({ is_active: false });

    res.json({
      success: true,
      message: 'Producto desactivado exitosamente'
    });
  } catch (error) {
    console.error('Error desactivando producto:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Eliminar producto (admin)
export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByPk(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado'
      });
    }

    // Eliminar imagen si existe
    if (product.main_image) {
      const imagePath = path.join('public', 'uploads', 'products', product.main_image);
      try {
        await fs.unlink(imagePath);
      } catch (err) {
        console.warn('No se pudo eliminar imagen:', err.message);
      }
    }

    await product.destroy();

    res.json({
      success: true,
      message: 'Producto eliminado exitosamente'
    });
  } catch (error) {
    console.error('Error eliminando producto:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener casas disponibles (para el select de Casa)
export const getHouses = async (req, res) => {
  try {
    const houses = await House.findAll({
      where: { is_active: true },
      attributes: ['id', 'name', 'logo', 'country'],
      order: [['name', 'ASC']]
    });

    res.json({
      success: true,
      data: { houses }
    });
  } catch (error) {
    console.error('Error obteniendo casas:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener productos más vendidos
export const getBestSellingProducts = async (req, res) => {
  try {
    const { limit = 4, exclude } = req.query;

    // Query para obtener productos más vendidos basado en order_items
    // Agrupamos por category y volume para hacer match con productos
    const [salesData] = await sequelize.query(`
      SELECT
        oi.category,
        oi.volume,
        SUM(oi.quantity) as total_vendido
      FROM order_items oi
      INNER JOIN orders o ON oi.order_id = o.id
      WHERE o.status NOT IN ('cancelled')
      GROUP BY oi.category, oi.volume
      ORDER BY total_vendido DESC
      LIMIT 20
    `);

    // Obtener todos los productos activos con sus relaciones
    const whereClause = { is_active: true };
    if (exclude) {
      whereClause.id = { [Op.ne]: parseInt(exclude) };
    }

    const products = await Product.findAll({
      where: whereClause,
      include: [
        {
          model: Category,
          as: 'category',
          attributes: ['id', 'name'],
          include: [
            {
              model: TypeVolume,
              as: 'typeSize',
              attributes: ['id', 'description', 'abbreviation']
            }
          ]
        },
        {
          model: ProductImage,
          as: 'images'
        }
      ]
    });

    // Hacer match entre ventas y productos
    const productsWithSales = [];

    for (const sale of salesData) {
      // Buscar producto que coincida con category name y volume
      const matchingProduct = products.find(p => {
        const categoryMatch = p.category?.name?.toLowerCase() === sale.category?.toLowerCase();
        const volumeMatch = parseFloat(p.volume) === parseFloat(sale.volume?.replace(/[^\d.]/g, ''));
        return categoryMatch && volumeMatch;
      });

      if (matchingProduct && !productsWithSales.find(ps => ps.id === matchingProduct.id)) {
        const productData = addFinalPrice(matchingProduct);
        productsWithSales.push({
          ...productData,
          total_vendido: parseInt(sale.total_vendido)
        });
      }

      if (productsWithSales.length >= parseInt(limit)) break;
    }

    // Si no hay suficientes productos vendidos, completar con productos destacados
    if (productsWithSales.length < parseInt(limit)) {
      const remainingCount = parseInt(limit) - productsWithSales.length;
      const existingIds = productsWithSales.map(p => p.id);

      const featuredProducts = products
        .filter(p => !existingIds.includes(p.id))
        .slice(0, remainingCount)
        .map(p => ({
          ...addFinalPrice(p),
          total_vendido: 0
        }));

      productsWithSales.push(...featuredProducts);
    }

    res.json({
      success: true,
      data: {
        products: productsWithSales
      }
    });
  } catch (error) {
    console.error('Error obteniendo productos más vendidos:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener fragancias por casa (para el select de Referencia filtrado)
export const getFragrancesByHouse = async (req, res) => {
  try {
    const { house_id } = req.params;
    const { gender } = req.query;

    const where = {
      house_id,
      is_active: true
    };

    // Filtrar por género si se especifica
    if (gender && ['masculino', 'femenino', 'unisex', 'todos'].includes(gender)) {
      where.gender = gender;
    }

    const fragrances = await Fragrance.findAll({
      where,
      attributes: ['id', 'name', 'gender', 'description', 'image'],
      include: [
        {
          model: House,
          as: 'house',
          attributes: ['id', 'name']
        }
      ],
      order: [['name', 'ASC']]
    });

    res.json({
      success: true,
      data: { fragrances }
    });
  } catch (error) {
    console.error('Error obteniendo fragancias:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};
