import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const exercisesDir = path.join(process.cwd(), 'public', 'exercises');

// Delete directories we don't want to keep (only keeping GLUTES and CARDIO)
const oldDirsToDelete = ['CHEST', 'BACK', 'LEGS', 'ARMS', 'SHOULDERS', 'CORE'];
for (const dir of oldDirsToDelete) {
  const dirPath = path.join(exercisesDir, dir);
  if (fs.existsSync(dirPath)) {
    console.log(`Deleting old directory: ${dirPath}`);
    fs.rmSync(dirPath, { recursive: true, force: true });
  }
}

// Locate all zip files
const zipFiles = fs.readdirSync('.').filter(f => f.endsWith('.zip'));
console.log('Zip files found to unzip:', zipFiles);

for (const zip of zipFiles) {
  const zipPath = path.resolve(zip);
  console.log(`Unzipping ${zip} into ${exercisesDir}...`);
  try {
    // Unzip directly inside the exercises folder.
    // Specifying -o to overwrite just in case and -d to specify output dir
    execSync(`unzip -o "${zipPath}" -d "${exercisesDir}"`);
    console.log(`Successfully unzipped ${zip}`);
  } catch (err) {
    console.error(`Error unzipping ${zip}:`, (err as Error).message);
  }
}

// Let's inspect the currently available subdirectories inside /public/exercises
const subDirs = fs.readdirSync(exercisesDir).filter(f => {
  return fs.statSync(path.join(exercisesDir, f)).isDirectory();
});

console.log('\nSubdirectories currently in public/exercises:', subDirs);

// Let's print out all files in each folder to see their naming
for (const dir of subDirs) {
  const dirPath = path.join(exercisesDir, dir);
  const files = fs.readdirSync(dirPath);
  console.log(`\nFolder: ${dir} (${files.length} files)`);
  console.log(files.slice(0, 15).map(f => ` - ${f}`).join('\n') + (files.length > 15 ? '\n ...truncated...' : ''));
}
