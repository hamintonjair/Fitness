import { Jimp } from 'jimp';
import path from 'path';

async function updateIcons() {
  try {
    console.log('Reading /assets/icon.png with Jimp...');
    const sourceIcon = await Jimp.read('assets/icon.png');

    // 1. Generate Favicon (64x64)
    console.log('Generating favicon.png...');
    const favicon = sourceIcon.clone().resize({ w: 64, h: 64 });
    await favicon.write('public/favicon.png');

    // 2. Generate PWA 192x192
    console.log('Generating PWA 192x192 icon...');
    const pwa192 = sourceIcon.clone().resize({ w: 192, h: 192 });
    await pwa192.write('public/pwa-192x192.png');

    // 3. Generate PWA 512x512
    console.log('Generating PWA 512x512 icon...');
    const pwa512 = sourceIcon.clone().resize({ w: 512, h: 512 });
    await pwa512.write('public/pwa-512x512.png');

    console.log('✅ Web and PWA icons updated successfully from assets/icon.png!');
  } catch (error) {
    console.error('❌ Error generating icons:', error);
  }
}

updateIcons();
