/**
 * Script de seed para datos de prueba - Tienda de Perfumes
 *
 * Crea: Categorías, TypeVolumes, Volumes, Houses, Fragrances, y Products
 *
 * Uso: node scripts/seed-perfume-data.js
 */

import sequelize from '../config/database.js';
import Category from '../models/Category.js';
import TypeVolume from '../models/TypeVolume.js';
import Volume from '../models/Volume.js';
import House from '../models/House.js';
import Fragrance from '../models/Fragrance.js';
import Product from '../models/Product.js';

// Importar asociaciones
import '../models/associations.js';

const seedData = async () => {
  try {
    console.log('🔄 Conectando a la base de datos...');
    await sequelize.authenticate();
    console.log('✅ Conexión establecida');

    // Sincronizar solo las tablas nuevas necesarias para perfumes
    console.log('🔄 Sincronizando modelos de perfumes...');
    await House.sync();
    await Fragrance.sync();
    await TypeVolume.sync();
    await Volume.sync();
    await Category.sync();
    await Product.sync();
    console.log('✅ Modelos sincronizados');

    // ========================================
    // 1. CATEGORÍAS
    // ========================================
    console.log('\n📦 Creando categorías...');
    const categories = await Category.bulkCreate([
      { name: 'Perfumes', description: 'Perfumes y fragancias', is_active: true },
      { name: 'Cremas Corporales', description: 'Cremas corporales para el cuidado de la piel', is_active: true }
    ], {
      ignoreDuplicates: true,
      updateOnDuplicate: ['description']
    });
    console.log(`✅ Categorías creadas: ${categories.length}`);

    // Obtener categorías
    const perfumesCat = await Category.findOne({ where: { name: 'Perfumes' } });
    const cremasCat = await Category.findOne({ where: { name: 'Cremas Corporales' } });

    // ========================================
    // 2. TIPOS DE VOLUMEN
    // ========================================
    console.log('\n📦 Creando tipos de volumen...');
    const [typeVolMl] = await TypeVolume.findOrCreate({
      where: { description: 'Mililitros (ml)' },
      defaults: { description: 'Mililitros (ml)' }
    });
    const [typeVolGr] = await TypeVolume.findOrCreate({
      where: { description: 'Gramos (gr)' },
      defaults: { description: 'Gramos (gr)' }
    });

    // ========================================
    // 3. VOLÚMENES
    // ========================================
    console.log('\n📦 Creando volúmenes...');
    const volumeData = [
      { name: '30ml', type_volume_id: typeVolMl.id },
      { name: '50ml', type_volume_id: typeVolMl.id },
      { name: '100ml', type_volume_id: typeVolMl.id },
      { name: '150gr', type_volume_id: typeVolGr.id },
      { name: '280gr', type_volume_id: typeVolGr.id },
      { name: '400gr', type_volume_id: typeVolGr.id }
    ];
    for (const vol of volumeData) {
      await Volume.findOrCreate({
        where: { name: vol.name },
        defaults: vol
      });
    }

    // Obtener volúmenes
    const vol50ml = await Volume.findOne({ where: { name: '50ml' } });
    const vol100ml = await Volume.findOne({ where: { name: '100ml' } });
    const vol280gr = await Volume.findOne({ where: { name: '280gr' } });

    // ========================================
    // 4. CASAS (HOUSES)
    // ========================================
    console.log('\n🏠 Creando casas/marcas...');
    await House.bulkCreate([
      {
        name: 'Dior',
        description: 'Casa de moda francesa de lujo fundada en 1946',
        country: 'Francia',
        is_active: true
      },
      {
        name: 'Chanel',
        description: 'Icónica casa de moda francesa fundada por Coco Chanel',
        country: 'Francia',
        is_active: true
      },
      {
        name: 'Carolina Herrera',
        description: 'Diseñadora venezolana conocida por fragancias elegantes',
        country: 'Venezuela',
        is_active: true
      },
      {
        name: 'Versace',
        description: 'Casa de moda italiana de alta gama',
        country: 'Italia',
        is_active: true
      },
      {
        name: 'Giorgio Armani',
        description: 'Diseñador italiano, símbolo de elegancia moderna',
        country: 'Italia',
        is_active: true
      },
      {
        name: 'Paco Rabanne',
        description: 'Diseñador español conocido por fragancias icónicas',
        country: 'España',
        is_active: true
      },
      {
        name: 'Jean Paul Gaultier',
        description: 'Diseñador francés avant-garde',
        country: 'Francia',
        is_active: true
      },
      {
        name: 'Tom Ford',
        description: 'Diseñador americano de fragancias de lujo',
        country: 'Estados Unidos',
        is_active: true
      }
    ], {
      ignoreDuplicates: true,
      updateOnDuplicate: ['description', 'country']
    });

    // Obtener casas
    const dior = await House.findOne({ where: { name: 'Dior' } });
    const chanel = await House.findOne({ where: { name: 'Chanel' } });
    const carolinaHerrera = await House.findOne({ where: { name: 'Carolina Herrera' } });
    const versace = await House.findOne({ where: { name: 'Versace' } });
    const armani = await House.findOne({ where: { name: 'Giorgio Armani' } });
    const pacoRabanne = await House.findOne({ where: { name: 'Paco Rabanne' } });
    const jpGaultier = await House.findOne({ where: { name: 'Jean Paul Gaultier' } });
    const tomFord = await House.findOne({ where: { name: 'Tom Ford' } });

    console.log(`✅ Casas creadas`);

    // ========================================
    // 5. FRAGANCIAS
    // ========================================
    console.log('\n🌸 Creando fragancias...');

    const fragranceData = [
      // DIOR
      { house_id: dior.id, name: 'Sauvage', gender: 'masculino', concentration: 'Eau de Parfum',
        top_notes: 'Bergamota, Pimienta', middle_notes: 'Lavanda, Pimienta rosa', base_notes: 'Ambroxan, Cedro' },
      { house_id: dior.id, name: 'Miss Dior', gender: 'femenino', concentration: 'Eau de Parfum',
        top_notes: 'Rosa, Peonía', middle_notes: 'Rosa de Damasco', base_notes: 'Pachulí, Almizcle' },
      { house_id: dior.id, name: 'J\'adore', gender: 'femenino', concentration: 'Eau de Parfum',
        top_notes: 'Ylang-ylang, Rosa', middle_notes: 'Jazmín', base_notes: 'Almizcle blanco' },
      { house_id: dior.id, name: 'Fahrenheit', gender: 'masculino', concentration: 'Eau de Toilette',
        top_notes: 'Lavanda, Mandarina', middle_notes: 'Nuez moscada', base_notes: 'Cuero, Cedro' },

      // CHANEL
      { house_id: chanel.id, name: 'Bleu de Chanel', gender: 'masculino', concentration: 'Eau de Parfum',
        top_notes: 'Limón, Menta', middle_notes: 'Jengibre, Nuez moscada', base_notes: 'Sándalo, Cedro' },
      { house_id: chanel.id, name: 'Coco Mademoiselle', gender: 'femenino', concentration: 'Eau de Parfum',
        top_notes: 'Naranja, Bergamota', middle_notes: 'Rosa, Jazmín', base_notes: 'Pachulí, Vainilla' },
      { house_id: chanel.id, name: 'N°5', gender: 'femenino', concentration: 'Eau de Parfum',
        top_notes: 'Aldeídos, Neroli', middle_notes: 'Jazmín, Rosa de mayo', base_notes: 'Sándalo, Vainilla' },
      { house_id: chanel.id, name: 'Allure Homme Sport', gender: 'masculino', concentration: 'Eau de Toilette',
        top_notes: 'Naranja, Aldehídos', middle_notes: 'Cedro, Pimienta blanca', base_notes: 'Almizcle, Ámbar' },

      // CAROLINA HERRERA
      { house_id: carolinaHerrera.id, name: 'Good Girl', gender: 'femenino', concentration: 'Eau de Parfum',
        top_notes: 'Almendra, Café', middle_notes: 'Jazmín, Tuberosa', base_notes: 'Tonka, Cacao' },
      { house_id: carolinaHerrera.id, name: 'Bad Boy', gender: 'masculino', concentration: 'Eau de Toilette',
        top_notes: 'Pimienta negra, Bergamota', middle_notes: 'Salvia, Cedro', base_notes: 'Ámbar, Cacao' },
      { house_id: carolinaHerrera.id, name: '212 VIP', gender: 'femenino', concentration: 'Eau de Parfum',
        top_notes: 'Maracuyá, Gardenia', middle_notes: 'Flor de azahar', base_notes: 'Almizcle, Ámbar' },
      { house_id: carolinaHerrera.id, name: '212 Men', gender: 'masculino', concentration: 'Eau de Toilette',
        top_notes: 'Pomelo, Especias', middle_notes: 'Jengibre, Gardenia', base_notes: 'Sándalo, Almizcle' },

      // VERSACE
      { house_id: versace.id, name: 'Eros', gender: 'masculino', concentration: 'Eau de Toilette',
        top_notes: 'Menta, Manzana verde', middle_notes: 'Tonka, Ámbar', base_notes: 'Vainilla, Vetiver' },
      { house_id: versace.id, name: 'Bright Crystal', gender: 'femenino', concentration: 'Eau de Toilette',
        top_notes: 'Granada, Yuzu', middle_notes: 'Peonía, Magnolia', base_notes: 'Almizcle, Ámbar' },
      { house_id: versace.id, name: 'Dylan Blue', gender: 'masculino', concentration: 'Eau de Toilette',
        top_notes: 'Calabria, Pomelo', middle_notes: 'Violeta, Papiro', base_notes: 'Almizcle, Tonka' },

      // ARMANI
      { house_id: armani.id, name: 'Acqua di Gio', gender: 'masculino', concentration: 'Eau de Toilette',
        top_notes: 'Calone, Bergamota', middle_notes: 'Jazmín, Romero', base_notes: 'Cedro, Ámbar' },
      { house_id: armani.id, name: 'Si', gender: 'femenino', concentration: 'Eau de Parfum',
        top_notes: 'Grosella negra', middle_notes: 'Rosa, Fresia', base_notes: 'Vainilla, Pachulí' },
      { house_id: armani.id, name: 'Code', gender: 'masculino', concentration: 'Eau de Toilette',
        top_notes: 'Bergamota, Limón', middle_notes: 'Flor de naranjo', base_notes: 'Cuero, Tabaco' },

      // PACO RABANNE
      { house_id: pacoRabanne.id, name: '1 Million', gender: 'masculino', concentration: 'Eau de Toilette',
        top_notes: 'Pomelo, Menta', middle_notes: 'Rosa, Canela', base_notes: 'Cuero, Ámbar' },
      { house_id: pacoRabanne.id, name: 'Lady Million', gender: 'femenino', concentration: 'Eau de Parfum',
        top_notes: 'Naranja amarga, Frambuesa', middle_notes: 'Jazmín, Flor de naranjo', base_notes: 'Pachulí, Miel' },
      { house_id: pacoRabanne.id, name: 'Invictus', gender: 'masculino', concentration: 'Eau de Toilette',
        top_notes: 'Pomelo, Mandarina', middle_notes: 'Hoja de laurel, Jazmín', base_notes: 'Almizcle, Madera' },
      { house_id: pacoRabanne.id, name: 'Olympea', gender: 'femenino', concentration: 'Eau de Parfum',
        top_notes: 'Mandarina verde, Pera', middle_notes: 'Jengibre, Flor de azahar', base_notes: 'Vainilla, Sándalo' },

      // JEAN PAUL GAULTIER
      { house_id: jpGaultier.id, name: 'Le Male', gender: 'masculino', concentration: 'Eau de Toilette',
        top_notes: 'Menta, Lavanda', middle_notes: 'Flor de naranjo, Comino', base_notes: 'Vainilla, Ámbar' },
      { house_id: jpGaultier.id, name: 'Scandal', gender: 'femenino', concentration: 'Eau de Parfum',
        top_notes: 'Naranja sanguina, Mandarina', middle_notes: 'Miel, Gardenia', base_notes: 'Pachulí, Caramelo' },

      // TOM FORD
      { house_id: tomFord.id, name: 'Black Orchid', gender: 'unisex', concentration: 'Eau de Parfum',
        top_notes: 'Trufa, Grosella negra', middle_notes: 'Orquídea negra, Especias', base_notes: 'Pachulí, Vainilla' },
      { house_id: tomFord.id, name: 'Tobacco Vanille', gender: 'unisex', concentration: 'Eau de Parfum',
        top_notes: 'Tabaco, Especias', middle_notes: 'Flor de tabaco, Cacao', base_notes: 'Vainilla, Tonka' },
      { house_id: tomFord.id, name: 'Oud Wood', gender: 'unisex', concentration: 'Eau de Parfum',
        top_notes: 'Oud, Palo de rosa', middle_notes: 'Cardamomo, Pimienta de Sichuan', base_notes: 'Sándalo, Vetiver' }
    ];

    for (const frag of fragranceData) {
      await Fragrance.findOrCreate({
        where: { house_id: frag.house_id, name: frag.name, gender: frag.gender },
        defaults: frag
      });
    }
    console.log(`✅ Fragancias creadas: ${fragranceData.length}`);

    // ========================================
    // 6. PRODUCTOS
    // ========================================
    console.log('\n🧴 Creando productos...');

    const productData = [
      // PERFUMES MASCULINOS
      { name: 'Perfume 50ml Masculino', category_id: perfumesCat.id, volume_id: vol50ml.id, gender: 'masculino',
        price: 85000, discount_percentage: 0, is_active: true, is_featured: true,
        description: 'Perfume masculino en envase elegante de 50ml. Ideal para uso diario.' },
      { name: 'Perfume 100ml Masculino', category_id: perfumesCat.id, volume_id: vol100ml.id, gender: 'masculino',
        price: 120000, discount_percentage: 10, is_active: true, is_featured: true,
        description: 'Perfume masculino en presentación de 100ml. Mayor duración y rendimiento.' },

      // PERFUMES FEMENINOS
      { name: 'Perfume 50ml Femenino', category_id: perfumesCat.id, volume_id: vol50ml.id, gender: 'femenino',
        price: 85000, discount_percentage: 0, is_active: true, is_featured: true,
        description: 'Perfume femenino en elegante frasco de 50ml. Perfecto para el bolso.' },
      { name: 'Perfume 100ml Femenino', category_id: perfumesCat.id, volume_id: vol100ml.id, gender: 'femenino',
        price: 120000, discount_percentage: 15, is_active: true, is_featured: true,
        description: 'Perfume femenino en lujosa presentación de 100ml.' },

      // PERFUMES UNISEX
      { name: 'Perfume 100ml Unisex', category_id: perfumesCat.id, volume_id: vol100ml.id, gender: 'unisex',
        price: 150000, discount_percentage: 0, is_active: true, is_featured: false,
        description: 'Perfume unisex premium en presentación de 100ml.' },

      // CREMAS CORPORALES
      { name: 'Crema Corporal 280gr Femenino', category_id: cremasCat.id, volume_id: vol280gr.id, gender: 'femenino',
        price: 55000, discount_percentage: 0, is_active: true, is_featured: false,
        description: 'Crema corporal hidratante con la fragancia de tu elección. Textura sedosa.' },
      { name: 'Crema Corporal 280gr Masculino', category_id: cremasCat.id, volume_id: vol280gr.id, gender: 'masculino',
        price: 55000, discount_percentage: 0, is_active: true, is_featured: false,
        description: 'Crema corporal hidratante masculina. Absorción rápida sin residuos.' }
    ];

    for (const prod of productData) {
      await Product.findOrCreate({
        where: { name: prod.name },
        defaults: prod
      });
    }
    console.log(`✅ Productos creados: ${productData.length}`);

    // ========================================
    // RESUMEN
    // ========================================
    const totalHouses = await House.count();
    const totalFragrances = await Fragrance.count();
    const totalProducts = await Product.count();
    const totalCategories = await Category.count();

    console.log('\n========================================');
    console.log('📊 RESUMEN DE DATOS CREADOS');
    console.log('========================================');
    console.log(`🏠 Casas:      ${totalHouses}`);
    console.log(`🌸 Fragancias: ${totalFragrances}`);
    console.log(`🧴 Productos:  ${totalProducts}`);
    console.log(`📦 Categorías: ${totalCategories}`);
    console.log('========================================');
    console.log('\n✅ Seed completado exitosamente!');
    console.log('\n💡 Ahora puedes iniciar el servidor con: npm run dev');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error durante el seed:', error);
    process.exit(1);
  }
};

seedData();
