import * as fs from 'fs';
import * as path from 'path';

const exercisesDir = path.join(process.cwd(), 'public', 'exercises');

const EXCLUDED_STEMS = new Set([
  'avanzado',
  'banda-elastica',
  'barra',
  'barra-ez',
  'bicicleta-para-spinning-guia-completa-para-tu-rutina-de-cardio',
  'intermedio',
  'mancuernas',
  'maquina',
  'peso-corporal',
  'principiante',
  'polea',
  'pesas-rusas',
  'ozempic-o-nutricion-equilibrada',
  'abdominales',
  'barra-recta',
  'polea-al-pecho'
]);

// Spanish grammar and word capitalization map
const accentMap: Record<string, string> = {
  "biceps": "Bíceps",
  "triceps": "Tríceps",
  "extension": "Extensión",
  "extensiones": "Extensiones",
  "pantorrilla": "Pantorrilla",
  "pantorrillas": "Pantorrillas",
  "elevacion": "Elevación",
  "elevaciones": "Elevaciones",
  "abdominales": "Abdominales",
  "maquina": "Máquina",
  "unilateral": "Unilateral",
  "polea": "Polea",
  "con": "con",
  "de": "de",
  "en": "en",
  "un": "un",
  "una": "una",
  "sobre": "sobre",
  "al": "al",
  "del": "del",
  "el": "el",
  "la": "la",
  "los": "los",
  "tras": "tras"
};

function formatExerciseName(stem: string): string {
  return stem
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((word, index) => {
      const lowerWord = word.toLowerCase();
      if (accentMap[lowerWord]) {
        if (index === 0) {
          return accentMap[lowerWord].charAt(0).toUpperCase() + accentMap[lowerWord].slice(1);
        }
        return accentMap[lowerWord];
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

// Keep original glutes and cardio lists
const glutesOriginal = [
  { n: "Hip Thrust", m: "glutes", i: "/exercises/GLUTES/hip-thrust.jpg" },
  { n: "Patada de Glúteo", m: "glutes", i: "/exercises/GLUTES/glute-kickback.jpg" },
  { n: "Abducción de Cadera", m: "glutes", i: "/exercises/GLUTES/hip-abduction.jpg" },
  { n: "Puente de Glúteos", m: "glutes", i: "/exercises/GLUTES/glute-bridge.jpg" }
];

const cardioOriginal = [
  { n: "Cinta de Correr", m: "cardio", i: "/exercises/CARDIO/treadmill.jpg" },
  { n: "Cinta de Correr", m: "cardio", i: "/exercises/CARDIO/treadmill-dos.jpg" },
  { n: "Bicicleta Estática", m: "cardio", i: "/exercises/CARDIO/stationary-bike.jpg" },
  { n: "Elíptica", m: "cardio", i: "/exercises/CARDIO/elliptical.jpg" },
  { n: "Elíptica", m: "cardio", i: "/exercises/CARDIO/cross-tainer.jpg" },
  { n: "Elíptica", m: "cardio", i: "/exercises/CARDIO/cross-trainer-dos.jpg" },
  { n: "Saltar la Cuerda", m: "cardio", i: "/exercises/CARDIO/jump-rope.jpg" },
  { n: "Burpees", m: "cardio", i: "/exercises/CARDIO/burpees.jpg" },
  { n: "Remo Ergómetro", m: "cardio", i: "/exercises/CARDIO/rowing-machine.jpg" },
  { n: "Escaladora", m: "cardio", i: "/exercises/CARDIO/stair-mill.jpg" }
];

const folderMapping: Record<string, string> = {
  'Abdomen': 'core',
  'Biceps': 'biceps',
  'Espalda': 'back',
  'Pantorrillas': 'pantorrillas',
  'Piernas': 'legs',
  'Triceps': 'triceps',
  'Pectorales': 'pectoral',
  'Hombros': 'shoulders'
};

const newExercises: any[] = [];

const folders = Object.keys(folderMapping);

for (const folder of folders) {
  const dirPath = path.join(exercisesDir, folder);
  if (!fs.existsSync(dirPath)) continue;

  const files = fs.readdirSync(dirPath);
  const images = files.filter(f => f.endsWith('.jpg') || f.endsWith('.png') || f.endsWith('.jpeg'));

  for (const img of images) {
    const stem = path.parse(img).name;
    if (EXCLUDED_STEMS.has(stem)) continue;

    const category = folderMapping[folder];
    const imagePath = `/exercises/${folder}/${img}`;
    
    // Check if MP4 video exists
    const mp4Name = `${stem}.mp4`;
    const hasVideo = files.includes(mp4Name);
    const videoPath = hasVideo ? `/exercises/${folder}/${mp4Name}` : undefined;

    const formattedName = formatExerciseName(stem);

    newExercises.push({
      n: formattedName,
      m: category,
      i: imagePath,
      v: videoPath
    });
  }
}

// Generate the TS file contents
const fileContent = `
// Generated file. Do not edit manually.
export const EXDB = [
    // --- Glúteos (Originales) ---
${glutesOriginal.map(ex => `    { n: "${ex.n}", m: "${ex.m}", i: "${ex.i}" }`).join(',\n')},

    // --- Cardio (Originales) ---
${cardioOriginal.map(ex => `    { n: "${ex.n}", m: "${ex.m}", i: "${ex.i}" }`).join(',\n')},

    // --- Nuevos Ejercicios ---
${newExercises.map(ex => {
  const videoStr = ex.v ? `, v: "${ex.v}"` : '';
  return `    { n: "${ex.n}", m: "${ex.m}", i: "${ex.i}"${videoStr} }`;
}).join(',\n')}
];

export const mNames: Record<string, string> = {
    pectoral: "Pectorales",
    back: "Espalda",
    legs: "Piernas",
    shoulders: "Hombros",
    biceps: "Bíceps",
    triceps: "Tríceps",
    core: "Abdomen",
    cardio: "Cardio",
    glutes: "Glúteos",
    pantorrillas: "Pantorrillas"
};

export const cNames: Record<string, string> = {
    upper: "Tren Superior",
    lower: "Tren Inferior",
    full: "Full Body",
    cardio: "Cardio"
};
`;

fs.writeFileSync(path.join(process.cwd(), 'src', 'data', 'exerciseDB.ts'), fileContent.trim() + '\n');
console.log(`Generated src/data/exerciseDB.ts with ${glutesOriginal.length + cardioOriginal.length + newExercises.length} total exercises!`);
