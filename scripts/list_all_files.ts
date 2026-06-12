import * as fs from 'fs';
import * as path from 'path';

const exercisesDir = path.join(process.cwd(), 'public', 'exercises');
const folders = ['Abdomen', 'Biceps', 'Espalda', 'Pantorrillas', 'Piernas', 'Triceps'];

for (const folder of folders) {
  const dirPath = path.join(exercisesDir, folder);
  if (fs.existsSync(dirPath)) {
    const files = fs.readdirSync(dirPath);
    console.log(`\n=== Folder: ${folder} ===`);
    console.log(files.map(f => `  ${f}`).join('\n'));
  } else {
    console.log(`\n=== Folder ${folder} does not exist! ===`);
  }
}
