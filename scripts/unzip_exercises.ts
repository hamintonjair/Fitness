import * as fs from 'fs';
import * as path from 'path';
import decompress from 'decompress';

async function unzipAll() {
  const rootDir = process.cwd();
  const targetRoot = path.join(rootDir, 'public', 'exercises');
  
  if (!fs.existsSync(targetRoot)) {
    fs.mkdirSync(targetRoot, { recursive: true });
  }

  const files = fs.readdirSync(rootDir);
  const zips = files.filter(f => f.endsWith('.zip'));

  console.log(`Found ${zips.length} zip files to process...`);

  for (const zip of zips) {
    console.log(`Extracting ${zip} to ${targetRoot}...`);
    try {
      await decompress(zip, targetRoot);
      console.log(`Successfully extracted ${zip}`);
    } catch (err) {
      console.error(`Failed to extract ${zip}:`, err);
    }
  }
}

unzipAll().then(() => console.log('Finished unzipping all exercises.'));
