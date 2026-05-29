export function getExerciseImage(exerciseName: string, category: string): string {
  const catLower = category?.toLowerCase().trim() || '';
  let folderCat = 'CHEST'; // default fallback

  // Map Spanish category names to English folder names
  // Also try to detect folder from exercise name if category is too broad (like Tren Superior)
  const nameLower = exerciseName?.toLowerCase().trim() || '';
  
  if (catLower.includes('pecho') || catLower.includes('chest')) {
    folderCat = 'CHEST';
  } else if (catLower.includes('espalda') || catLower.includes('back') || nameLower.includes('dominada') || nameLower.includes('pull-up') || nameLower.includes('remo')) {
    folderCat = 'BACK';
  } else if (catLower.includes('pierna') || catLower.includes('leg') || nameLower.includes('sentadilla') || nameLower.includes('prensa') || nameLower.includes('femoral') || nameLower.includes('gemelo') || nameLower.includes('pantorrilla') || nameLower.includes('zancada') || nameLower.includes('squat')) {
    folderCat = 'LEGS';
  } else if (catLower.includes('hombro') || catLower.includes('shoulder') || nameLower.includes('press militar') || nameLower.includes('lateral raise') || nameLower.includes('vuelos')) {
    folderCat = 'SHOULDERS';
  } else if (catLower.includes('brazo') || catLower.includes('arm') || nameLower.includes('curl') || nameLower.includes('tricep') || nameLower.includes('bicep')) {
    folderCat = 'ARMS';
  } else if (catLower.includes('core') || catLower.includes('abs') || catLower.includes('abdomen') || nameLower.includes('crunch') || nameLower.includes('plancha')) {
    folderCat = 'CORE';
  } else if (catLower.includes('glúteo') || catLower.includes('gluteo') || catLower.includes('glute') || nameLower.includes('hip thrust')) {
    folderCat = 'GLUTES';
  } else if (catLower.includes('cardio')) {
    folderCat = 'CARDIO';
  }

  // Normalize name to map database names to physical file names
  const normalizedInput = exerciseName?.toLowerCase().trim() || '';
  let filename = normalizedInput.replace(/\s+/g, '-');

  const exerciseMap: Record<string, string> = {
    // Chest / Pecho
    'press-de-banca-plano': 'bench-press',
    'press-de-banca': 'bench-press',
    'press-banca': 'bench-press',
    'pecho-plano': 'bench-press',
    'press-de-banca-inclinado': 'incline-bench-press',
    'press-de-banca-declinado': 'decline-bench-press',
    'remo-sentado-polea': 'Seated-Cable-Row',
    'remo-sentado': 'Seated-Cable-Row',
    'aperturas-con-mancuernas': 'dumbbell-fly',
    'apertura-con-mancuerna': 'dumbbell-fly',
    'apertucar-con-mancuerna': 'dumbbell-fly',
    'aperturas-pecho': 'dumbbell-fly',
    'press-con-mancuernas-plano': 'dumbbell-press',
    'press-de-banca-pecho': 'bench-press',
    'press-banca-pecho': 'bench-press',
    'fondos-en-paralelas': 'parallel-dips',
    'cruces-en-polea-alta': 'cable-crossovers',
    'press-en-máquina-pecho': 'machine-press',

    // Shoulders / Hombros
    'press-militar-con-barra': 'military-press-barbbell',
    'press-militar-con-mancuernas': 'military-press-dumbbell',
    'press-militar': 'military-press-barbbell',
    'elevaciones-laterales': 'lateral-raises',
    'elevaciones-laterales-mancuerna': 'lateral-raises',
    'vuelos-laterales': 'lateral-raises',
    'vuelos': 'lateral-raises',
    'elevaciones-frontales': 'front-raises',
    'elevaciones-frontales-mancuerna': 'front-raises',
    'pájaros-(delt.-posterior)': 'reverse-fly',
    'pájaros-delt-posterior': 'reverse-fly',
    'pajaros-(delt.-posterior)': 'reverse-fly',
    'pajaros-posteriores': 'reverse-fly',
    'pajaros': 'reverse-fly',
    'face-pull': 'face-pull',
    'encogimientos': 'shrugs',
    'encogimiento-hombros': 'shrugs',

    // Back / Espalda
    'remo-con-barra': 'barbell-rows',
    'remo-barra': 'barbell-rows',
    'jalón-al-pecho': 'lat-pulldown',
    'jalon-al-pecho': 'lat-pulldown',
    'jalón-frontal': 'lat-pulldown',
    'jalon-frontal': 'lat-pulldown',
    'remo-con-mancuerna': 'dumbbell-rows',
    'remo-mancuerna': 'dumbbell-rows',
    'remo-en-polea-baja': 'low-pulley-row',
    'remo-polea': 'low-pulley-row',
    'pull-over-en-polea': 'pull-over',
    'pull-over': 'pull-over',
    'dominadas': 'pull-ups',
    'dominada': 'pull-ups',
    'dominada-pronacion': 'pull-ups',
    'pull-ups': 'pull-ups',
    'peso-muerto-convencional': 'deadlift',
    'peso-muerto': 'deadlift',
    'remo-barra-t': 't-bar-row',
    'jalón-agarre-cerrado': 'close-grip-pulldown',
    'jalon-agarre-cerrado': 'close-grip-pulldown',
    'remo-invertido': 'inverted-row',
    'good-mornings': 'good-mornings',
    'hiperextensiones': 'hyperextensions',

    // Glutes / Glúteos
    'hip-thrust': 'hip-thrust',
    'patada-de-glúteo': 'glute-kickback',
    'patada-de-gluteo': 'glute-kickback',
    'abducción-de-cadera': 'hip-abduction',
    'abduccion-de-cadera': 'hip-abduction',
    'puente-de-glúteos': 'glute-bridge',
    'puente-de-gluteos': 'glute-bridge',

    // Legs / Piernas
    'sentadilla-libre': 'squats',
    'sentadilla': 'squats',
    'sentadillas': 'squats',
    'sentadilla-con-barra': 'squats',
    'sentadilla-profunda': 'squats',
    'sentadilla-bulgara': 'bulgarian-split-squat',
    'sentadilla-búlgara': 'bulgarian-split-squat',
    'prensa-de-piernas': 'leg-press',
    'prensa': 'leg-press',
    'prensa-45': 'leg-press',
    'extension-de-piernas': 'leg-extension',
    'extensión-de-piernas': 'leg-extension',
    'extensiones': 'leg-extension',
    'curl-femoral': 'leg-curl',
    'curl-femoral-tumbado': 'leg-curl',
    'curl-femoral-sentado': 'leg-curl',
    'femoral-tumbado': 'leg-curl',
    'femoral-sentado': 'leg-curl',
    'femorales': 'leg-curl',
    'peso-muerto-rumano': 'romanian-deadlift',
    'rumano': 'romanian-deadlift',
    'zancadas': 'lunges',
    'estocadas': 'lunges',
    'estocada': 'lunges',
    'elevacion-de-gemelos': 'calf-raises',
    'elevación-de-gemelos': 'calf-raises',
    'gemelos': 'calf-raises',
    'pantorrillas': 'calf-raises',
    'elevacion-talones': 'calf-raises',
    'sentadilla-hack': 'hack-squat',
    'hack': 'hack-squat',
    'step-up': 'step-up',
    'subida-al-cajon': 'step-up',

    // Arms / Brazos
    'curl-bíceps-con-barra': 'barbell-curl',
    'curl-biceps-con-barra': 'barbell-curl',
    'curl-bíceps-mancuernas': 'bicep-curls',
    'curl-biceps-mancuernas': 'bicep-curls',
    'curl-martillo': 'hammer-curls',
    'curl-en-polea': 'cable-curls',
    'curl-concentrado': 'concentration-curl',
    'tríceps-en-polea-alta': 'tricep-pushdown',
    'triceps-en-polea-alta': 'tricep-pushdown',
    'press-francés': 'french-press',
    'press-frances': 'french-press',
    'fondos-en-banco-(tríceps)': 'bench-dips',
    'fondos-en-banco-(triceps)': 'bench-dips',
    'fondos-en-banco-triceps': 'bench-dips',
    'extensión-tríceps-mancuerna': 'dumbbell-tricep-extension',
    'extension-triceps-mancuerna': 'dumbbell-tricep-extension',

    // Core / Core
    'plancha-frontal': 'front-plank',
    'crunch': 'crunches',
    'elevación-de-piernas': 'leg-raises',
    'elevacion-de-piernas': 'leg-raises',
    'russian-twist': 'russian-twists',
    'mountain-climbers': 'mountain-climbers',
    'ab-wheel': 'ab-wheel',
    'plancha-lateral': 'side-plank',
    'crunch-en-máquina': 'machine-crunch',
    'crunch-en-maquina': 'machine-crunch',

    // Cardio / Cardio
    'cinta-de-correr': 'treadmill',
    'bicicleta-estática': 'stationary-bike',
    'bicicleta-estatica': 'stationary-bike',
    'elíptica': 'elliptical',
    'eliptica': 'elliptical',
    'saltar-la-cuerda': 'jump-rope',
    'burpees': 'burpees',
    'remo-ergómetro': 'rowing-machine',
    'remo-ergometro': 'rowing-machine',
    'escaladora': 'stair-mill',
  };

  if (exerciseMap[filename]) {
    filename = exerciseMap[filename];
  } else {
    // Strip accents and diacritics just in case if there is no exact map
    filename = filename.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  // Extensions per English folder name
  const extensions: Record<string, string> = {
    'ARMS': 'png',
    'BACK': 'png',
    'CARDIO': 'jpg',
    'CHEST': 'jpg',
    'CORE': 'jpg',
    'GLUTES': 'jpg',
    'LEGS': 'jpg',
    'SHOULDERS': 'jpg'
  };

  const ext = extensions[folderCat] || 'png';

  // Returns path from public folder
  return `/exercises/${folderCat}/${filename}.${ext}`;
}

