import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Script para parsear import_grasse_verified.sql y extraer datos de casas y fragancias
 */

const parseSQL = () => {
  const sqlPath = path.join(__dirname, '..', '..', 'import_grasse_verified.sql');
  const sqlContent = fs.readFileSync(sqlPath, 'utf8');

  // Extraer casas
  const houses = [];
  const housesSection = sqlContent.match(/-- INSERT HOUSES[\s\S]+?(?=-- INSERT|INSERT IGNORE INTO fragrances)/i);

  if (housesSection) {
    const houseMatches = housesSection[0].matchAll(/\('([^']+)','([^']+)',NULL,'([^']+)',1,NOW\(\),NOW\(\)\)/g);

    for (const match of houseMatches) {
      houses.push({
        name: match[1],
        description: match[2],
        country: match[3]
      });
    }
  }

  // Extraer fragancias
  const fragrancesRegex = /INSERT IGNORE INTO fragrances[\s\S]+?VALUES\s+\(\s+\(SELECT id FROM houses WHERE name = '([^']+)'\),\s+'([^']+)',\s+'([^']*)',\s+'([^']+)'/g;

  const fragrances = [];
  let match;
  while ((match = fragrancesRegex.exec(sqlContent)) !== null) {
    fragrances.push({
      house_name: match[1],
      name: match[2].trim(),
      description: match[3],
      gender: match[4]
    });
  }

  // Guardar en archivo JSON
  const outputPath = path.join(__dirname, 'import-data.json');
  fs.writeFileSync(outputPath, JSON.stringify({
    houses,
    fragrances
  }, null, 2));

  console.log(`✅ Datos parseados exitosamente:`);
  console.log(`   - Casas: ${houses.length}`);
  console.log(`   - Fragancias: ${fragrances.length}`);
  console.log(`   - Archivo: ${outputPath}`);
};

parseSQL();
