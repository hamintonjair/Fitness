import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const zipFiles = fs.readdirSync('.').filter(f => f.endsWith('.zip'));
console.log('Zip files found in root:', zipFiles);

for (const zip of zipFiles) {
  console.log(`\n--- Inspecting ${zip} ---`);
  try {
    // List zip contents using local unzip command
    const list = execSync(`unzip -l "${zip}"`).toString();
    console.log(list.substring(0, 500) + (list.length > 500 ? '\n...truncated...' : ''));
  } catch (error) {
    console.error(`Error listing ${zip}:`, (error as Error).message);
  }
}
