export function resolveExerciseUrl(rawUrl: string | undefined | null): string {
  if (!rawUrl) return '';
  const url = rawUrl.trim();
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  
  let cleanPath = url;
  if (cleanPath.startsWith('/')) {
    cleanPath = cleanPath.substring(1);
  }
  
  if (cleanPath.startsWith('exercises/')) {
    const relativePath = cleanPath.substring('exercises/'.length);
    const parts = relativePath.split('/');
    const folder = parts[0] || '';
    const filename = parts.slice(1).join('/');
    
    const folderLower = folder.toLowerCase().trim();
    let normFolder = '';
    
    if (folderLower === 'abdomen' || folderLower === 'core') {
      normFolder = 'Abdomen';
    } else if (folderLower === 'biceps' || folderLower === 'bicep' || folderLower === 'arms') {
      normFolder = 'Biceps';
    } else if (folderLower === 'cardio') {
      normFolder = 'Cardio';
    } else if (folderLower === 'espalda' || folderLower === 'back') {
      normFolder = 'Espalda';
    } else if (folderLower === 'gluteos' || folderLower === 'gluteo' || folderLower === 'glutes' || folderLower === 'glute') {
      normFolder = 'Gluteos';
    } else if (folderLower === 'hombros' || folderLower === 'hombro' || folderLower === 'shoulders' || folderLower === 'shoulder') {
      normFolder = 'Hombros';
    } else if (folderLower === 'pantorrillas' || folderLower === 'pantorrilla') {
      normFolder = 'Pantorrillas';
    } else if (folderLower === 'pectorales' || folderLower === 'pecho' || folderLower === 'chest') {
      normFolder = 'Pectorales';
    } else if (folderLower === 'piernas' || folderLower === 'pierna' || folderLower === 'legs' || folderLower === 'leg') {
      normFolder = 'Piernas';
    } else if (folderLower === 'triceps' || folderLower === 'tricep') {
      normFolder = 'Triceps';
    } else {
      normFolder = folder.charAt(0).toUpperCase() + folder.slice(1).toLowerCase();
    }
    
    // Use public Supabase Storage Ejercicios bucket
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const baseStorageUrl = supabaseUrl
      ? `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/Ejercicios`
      : 'https://zvahfajfkowlulsfpxmi.supabase.co/storage/v1/object/public/Ejercicios';
      
    return `${baseStorageUrl}/${normFolder}/${filename}`;
  }
  
  return url;
}

export function getExerciseImage(exerciseName: string, category: string): string {
  const catLower = category?.toLowerCase().trim() || '';
  let folderCat = 'Pectorales'; // default fallback

  // Map Spanish category names to English folder names
  // Also try to detect folder from exercise name if category is too broad (like Tren Superior)
  const nameLower = exerciseName?.toLowerCase().trim() || '';
  
  if (catLower.includes('pecho') || catLower.includes('chest') || catLower.includes('pectoral')) {
    folderCat = 'Pectorales';
  } else if (catLower.includes('espalda') || catLower.includes('back') || nameLower.includes('dominada') || nameLower.includes('pull-up') || nameLower.includes('remo')) {
    folderCat = 'Espalda';
  } else if (catLower.includes('pantorrilla') || catLower.includes('gemelo') || catLower.includes('calf')) {
    folderCat = 'Pantorrillas';
  } else if (catLower.includes('pierna') || catLower.includes('leg') || nameLower.includes('sentadilla') || nameLower.includes('prensa') || nameLower.includes('femoral') || nameLower.includes('zancada') || nameLower.includes('squat')) {
    folderCat = 'Piernas';
  } else if (catLower.includes('hombro') || catLower.includes('shoulder') || nameLower.includes('press militar') || nameLower.includes('lateral raise') || nameLower.includes('vuelos')) {
    folderCat = 'Hombros';
  } else if (catLower.includes('bíceps') || catLower.includes('biceps') || nameLower.includes('curl')) {
    folderCat = 'Biceps';
  } else if (catLower.includes('tríceps') || catLower.includes('triceps') || nameLower.includes('tricep') || nameLower.includes('extension-triceps') || nameLower.includes('press frances')) {
    folderCat = 'Triceps';
  } else if (catLower.includes('brazo') || catLower.includes('arm')) {
    folderCat = 'Biceps'; // Fallback to Biceps if just "arms"
  } else if (catLower.includes('core') || catLower.includes('abs') || catLower.includes('abdomen') || nameLower.includes('crunch') || nameLower.includes('plancha')) {
    folderCat = 'Abdomen';
  } else if (catLower.includes('glúteo') || catLower.includes('gluteo') || catLower.includes('glute') || nameLower.includes('hip thrust')) {
    folderCat = 'Gluteos';
  } else if (catLower.includes('cardio')) {
    folderCat = 'Cardio';
  }

  // Normalize name to map database names to physical file names
  const normalizedInput = exerciseName?.toLowerCase().trim() || '';
  let filename = normalizedInput.replace(/\s+/g, '-');

  const exerciseMap: Record<string, string> = {
    // Pectorales / Chest
    'press-de-banca-plano': 'press-de-banca-con-barra',
    'press-de-banca': 'press-de-banca-con-barra',
    'press-banca': 'press-de-banca-con-barra',
    'pecho-plano': 'press-de-banca-con-barra',
    'press-de-banca-inclinado': 'press-de-banca-inclinado-con-barra',
    'press-de-banca-declinado': 'press-declinado-con-barra',
    'aperturas-con-mancuernas': 'aperturas-con-mancuernas',
    'apertura-con-mancuerna': 'aperturas-con-mancuernas',
    'apertucar-con-mancuerna': 'aperturas-con-mancuernas',
    'aperturas-pecho': 'aperturas-con-mancuernas',
    'press-con-mancuernas-plano': 'press-de-banca-con-mancuernas',
    'press-de-banca-pecho': 'press-de-banca-con-barra',
    'press-banca-pecho': 'press-de-banca-con-barra',
    'fondos-en-paralelas': 'fondos-de-pecho',
    'cruces-en-polea-alta': 'cruces-en-polea-alta-crossover',
    'press-en-máquina-pecho': 'press-de-pecho-en-maquina',
    'press-en-maquina': 'press-de-pecho-en-maquina',

    // Hombros / Shoulders
    'press-militar-con-barra': 'press-militar-con-barra-agarre-abierto',
    'press-militar-con-mancuernas': 'press-militar-con-mancuernas-o-barra',
    'press-militar': 'press-militar-con-mancuernas-o-barra',
    'elevaciones-laterales': 'elevaciones-laterales-con-mancuernas',
    'elevaciones-laterales-mancuerna': 'elevaciones-laterales-con-mancuernas',
    'vuelos-laterales': 'elevaciones-laterales-con-mancuernas',
    'vuelos': 'elevaciones-laterales-con-mancuernas',
    'elevaciones-frontales': 'elevacion-frontal-con-mancuernas',
    'elevaciones-frontales-mancuerna': 'elevacion-frontal-con-mancuernas',
    'pájaros-(delt.-posterior)': 'vuelos-posteriores-en-banco-inclinado-con-mancuernas',
    'pájaros-delt-posterior': 'vuelos-posteriores-en-banco-inclinado-con-mancuernas',
    'pajaros-(delt.-posterior)': 'vuelos-posteriores-en-banco-inclinado-con-mancuernas',
    'pajaros-posteriores': 'vuelos-posteriores-en-banco-inclinado-con-mancuernas',
    'pajaros': 'vuelos-posteriores-en-banco-inclinado-con-mancuernas',
    'face-pull': 'face-pull-a-una-mano-en-polea',
    'encogimientos': 'encogimiento-de-hombros-con-mancuernas',
    'encogimiento-hombros': 'encogimiento-de-hombros-con-mancuernas',

    // Espalda / Back
    'remo-con-barra': 'remo-con-barra-en-banco-inclinado',
    'remo-barra': 'remo-con-barra-en-banco-inclinado',
    'jalón-al-pecho': 'jalon-al-pecho-agarre-abierto',
    'jalon-al-pecho': 'jalon-al-pecho-agarre-abierto',
    'jalón-frontal': 'jalon-al-pecho-agarre-abierto',
    'jalon-frontal': 'jalon-al-pecho-agarre-abierto',
    'remo-con-mancuerna': 'remo-con-mancuernas',
    'remo-mancuerna': 'remo-con-mancuernas',
    'remo-unilateral': 'remo-con-mancuerna-unilateral',
    'remo-con-polea': 'remo-sentado-en-polea-baja',
    'remo-en-polea-baja': 'remo-sentado-en-polea-baja',
    'remo-polea': 'remo-sentado-en-polea-baja',
    'remo-sentado-en-polea-baja': 'remo-sentado-en-polea-baja',
    'remo-sentado-en-polea-con-agarre-en-cuerda': 'remo-sentado-en-polea-con-agarre-en-cuerda',
    'remo-sentado-en-polea-con-agarre-abierto': 'remo-sentado-en-polea-con-agarre-abierto',
    'pull-over-en-polea': 'pullover-con-mancuerna',
    'pull-over': 'pullover-con-mancuerna',
    'pullover-con-mancuerna': 'pullover-con-mancuerna',
    'dominadas': 'pull-ups-o-dominadas',
    'dominada': 'pull-ups-o-dominadas',
    'dominada-pronacion': 'pull-ups-o-dominadas',
    'pull-ups': 'pull-ups-o-dominadas',
    'pull-ups-o-dominadas': 'pull-ups-o-dominadas',
    'dominadas-agarre-neutro': 'dominadas-agarre-neutro',
    'peso-muerto-convencional': 'peso-muerto-rumano',
    'peso-muerto': 'peso-muerto-rumano',
    'peso-muerto-rumano': 'peso-muerto-rumano',
    'remo-barra-t': 'remo-en-barra-t',
    'remo-en-barra-t': 'remo-en-barra-t',
    'peso-muerto-torso-recto': 'peso-muerto-rumano',
    'jalon-al-pecho-agarre-abierto': 'jalon-al-pecho-agarre-abierto',
    'jalon-al-pecho-tras-nuca': 'jalon-al-pecho-tras-nuca',
    'jalon-al-pecho-a-una-mano-sentado-con-polea': 'jalon-al-pecho-a-una-mano-sentado-con-polea',
    'polea-al-pecho': 'polea-al-pecho',
    'remo-invertido': 'remo-invertido-agarre-supino',
    'remo-invertido-bueno': 'remo-invertido-agarre-supino',
    'remo-invertido-agarre-supino': 'remo-invertido-agarre-supino',
    'encogimiento-de-hombro-con-barra': 'encogimiento-de-hombro-con-barra',
    'encogimiento-de-hombros-con-mancuernas': 'encogimiento-de-hombros-con-mancuernas',
    'encogimiento-de-hombros-en-maquina-de-discos': 'encogimiento-de-hombros-en-maquina-de-discos',
    'encogimiento-de-hombros-en-maquina-smith-agarre-abierto': 'encogimiento-de-hombros-en-maquina-smith-agarre-abierto',
    'encogimiento-de-hombros-en-polea': 'encogimiento-de-hombros-en-polea',
    'remo-al-cuello-con-banda-elastica': 'remo-al-cuello-con-banda-elastica',
    'remo-a-una-mano-con-barra-landmine': 'remo-a-una-mano-con-barra-landmine',
    'remo-a-una-mano-en-polea-baja': 'remo-a-una-mano-en-polea-baja',
    'remo-con-banda-elastica-de-pie': 'remo-con-banda-elastica-de-pie',
    'remo-con-barra-landmine-agarre-v': 'remo-con-barra-landmine-agarre-v',
    'remo-con-barra-recta': 'remo-con-barra-recta',
    'remo-con-barra-z-agarre-supino': 'remo-con-barra-z-agarre-supino',
    'remo-con-mancuernas': 'remo-con-mancuernas',
    'remo-con-mancuerna-unilateral': 'remo-con-mancuerna-unilateral',
    'remo-de-pie-con-polea-agarre-prono': 'remo-de-pie-con-polea-agarre-prono',
    'remo-en-banco-inclinado-con-mancuernas-agarre-neutro': 'remo-en-banco-inclinado-con-mancuernas-agarre-neutro',
    'remo-en-polea-agarre-supino': 'remo-en-polea-agarre-supino',
    'remo-inclinado-en-banco-con-mancuernas': 'remo-inclinado-en-banco-con-mancuernas',
    'remo-renegado-con-mancuernas': 'remo-renegado-con-mancuernas',
    'remo-sentado-con-banda-elastica': 'remo-sentado-con-banda-elastica',
    'remo-sentado-en-maquina': 'remo-sentado-en-maquina',
    'remo-supino-con-mancuernas': 'remo-supino-con-mancuernas',
    'remo-supino-en-polea-baja-de-pie': 'remo-supino-en-polea-baja-de-pie',
    'twist-superman': 'twist-superman',
    'donkey-calf-raises': 'donkey-calf-raises',
    'elevacion-de-pantorrillas-con-barra': 'elevacion-de-pantorrillas-con-barra',
    'elevacion-de-pantorrillas-sentado-con-mancuernas': 'elevacion-de-pantorrillas-sentado-con-mancuernas',
    'elevacion-de-talones-de-pie-en-maquina': 'elevacion-de-talones-de-pie-en-maquina',
    'elevacion-de-talones-en-prensa': 'elevacion-de-talones-en-prensa',
    'elevacion-de-talones-sentado': 'elevacion-de-talones-sentado',
    'levantamiento-de-pantorrilla-a-una-pierna-con-mancuernas': 'levantamiento-de-pantorrilla-a-una-pierna-con-mancuernas',
    'levantamiento-de-pantorrilla-a-una-pierna-sin-equipo': 'levantamiento-de-pantorrilla-a-una-pierna-sin-equipo',
    'levantamiento-de-pantorrillas-en-maquina-smith': 'levantamiento-de-pantorrillas-en-maquina-smith',
    'press-de-pantorrillas': 'press-de-pantorrillas',
    'patada-de-gluteo-rodilla-flexionada': 'patada-de-gluteo-rodilla-flexionada',
    'hip-thrust': 'hip-thrust',
    'patada-de-glúteo': 'glute-kickback',
    'patada-de-gluteo': 'glute-kickback',
    'patada-gluteo': 'glute-kickback',
    'abducción-de-cadera': 'hip-abduction',
    'abduccion-de-cadera': 'hip-abduction',
    'puente-de-glúteos': 'glute-bridge',
    'puente-de-gluteos': 'glute-bridge',
    'abduccion-cadera': 'hip-abduction',
    'puente-gluteos': 'glute-bridge',

    // Piernas / Legs
    'sentadilla-libre': 'sentadilla-sumo-sin-equipo',
    'sentadilla': 'sentadilla-sumo-sin-equipo',
    'sentadillas': 'sentadilla-sumo-sin-equipo',
    'sentadilla-con-barra': 'sentadilla-sumo-sin-equipo',
    'sentadilla-profunda': 'sentadilla-sumo-sin-equipo',
    'sentadilla-bulgara': 'sentadilla-split-con-mancuernas',
    'sentadilla-búlgara': 'sentadilla-split-con-mancuernas',
    'prensa-de-piernas': 'sentadilla-acostado-en-maquina',
    'prensa': 'sentadilla-acostado-en-maquina',
    'prensa-45': 'sentadilla-acostado-en-maquina',
    'extension-de-piernas': 'sentadilla-acostado-en-maquina',
    'extensión-de-piernas': 'sentadilla-acostado-en-maquina',
    'extensiones': 'sentadilla-acostado-en-maquina',
    'curl-femoral': 'sentadilla-acostado-en-maquina',
    'curl-femoral-tumbado': 'sentadilla-acostado-en-maquina',
    'curl-femoral-sentado': 'sentadilla-acostado-en-maquina',
    'femoral-tumbado': 'sentadilla-acostado-en-maquina',
    'femoral-sentado': 'sentadilla-acostado-en-maquina',
    'femorales': 'sentadilla-acostado-en-maquina',
    'rumano': 'peso-muerto-rumano',
    'zancadas': 'sentadilla-split-con-mancuernas',
    'estocadas': 'sentadilla-split-con-mancuernas',
    'estocada': 'sentadilla-split-con-mancuernas',
    'elevacion-de-gemelos': 'elevacion-de-talones-sentado',
    'elevación-de-gemelos': 'elevacion-de-talones-sentado',
    'gemelos': 'elevacion-de-talones-sentado',
    'pantorrillas': 'elevacion-de-talones-sentado',
    'elevacion-talones': 'elevacion-de-talones-sentado',
    'sentadilla-hack': 'sentadilla-en-maquina-pendulo',
    'hack': 'sentadilla-en-maquina-pendulo',
    'step-up': 'sentadilla-split-con-mancuernas',
    'subida-al-cajon': 'sentadilla-split-con-mancuernas',

    // Brazos / arms (Biceps/Triceps)
    'curl-bíceps-con-barra': 'curl-de-biceps',
    'curl-biceps-con-barra': 'curl-de-biceps',
    'curl-bíceps-mancuernas': 'curl-de-biceps',
    'curl-biceps-mancuernas': 'curl-de-biceps',
    'curl-martillo': 'curl-martillo-con-mancuernas',
    'curl-en-polea': 'curl-a-un-brazo-en-polea',
    'curl-concentrado': 'curl-concentrado-biceps',
    'tríceps-en-polea-alta': 'extension-de-triceps-en-polea-alta',
    'triceps-en-polea-alta': 'extension-de-triceps-en-polea-alta',
    'press-francés': 'press-frances',
    'press-frances': 'press-frances',
    'fondos-en-banco-(tríceps)': 'fondos-en-banco-plano',
    'fondos-en-banco-(triceps)': 'fondos-en-banco-plano',
    'fondos-en-banco-triceps': 'fondos-en-banco-plano',
    'extensión-tríceps-mancuerna': 'extension-de-triceps-tras-nuca-con-mancuerna',
    'extension-triceps-mancuerna': 'extension-de-triceps-tras-nuca-con-mancuerna',

    // Abdomen / Core
    'plancha-frontal': 'ejercicio-plancha',
    'crunch': 'abdominales-cruzados',
    'elevación-de-piernas': 'twist-crunch-con-piernas-elevadas',
    'elevacion-de-piernas': 'twist-crunch-con-piernas-elevadas',
    'russian-twist': 'giro-ruso',
    'mountain-climbers': 'ejercicio-plancha',
    'ab-wheel': 'rueda-abdominal-de-rodillas',
    'plancha-lateral': 'plancha-lateral',
    'crunch-en-máquina': 'crunch-sentado-en-maquina',
    'crunch-en-maquina': 'crunch-sentado-en-maquina',

    // Cardio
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

  // Extensions per Spanish folder name
  const extensions: Record<string, string> = {
    'Abdomen': 'jpg',
    'Biceps': 'jpg',
    'Cardio': 'jpg',
    'Espalda': 'jpg',
    'Gluteos': 'jpg',
    'Hombros': 'jpg',
    'Pantorrillas': 'jpg',
    'Pectorales': 'jpg',
    'Piernas': 'jpg',
    'Triceps': 'jpg'
  };

  const ext = extensions[folderCat] || 'jpg';

  // Returns path from public folder
  return resolveExerciseUrl(`/exercises/${folderCat}/${filename}.${ext}`);
}

export function getSafeExerciseImage(
  imageUrl: string | undefined | null,
  name: string,
  category: string
): string {
  if (imageUrl && (imageUrl.startsWith('http://') || imageUrl.startsWith('https://'))) {
    return imageUrl;
  }
  return getExerciseImage(name, category);
}

