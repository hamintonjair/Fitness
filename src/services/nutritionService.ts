
import { supabase } from '../lib/supabase';

export interface MealLog {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  timestamp: string;
}

export interface Supplement {
  id: string;
  name: string;
  description: string;
  category: string;
  image_url: string;
  benefits: string[];
  usage: string;
  advantages: string[];
  disadvantages: string[];
}

export interface HealthyFood {
  id: string;
  name: string;
  description: string;
  category: string;
  image_url: string;
  macros: {
    protein: number;
    carbs: number;
    fats: number;
    calories: number;
  };
  benefits: string[];
  preparation: string;
}

export interface NutritionTip {
  id: string;
  title: string;
  content: string;
  icon: string;
}

export const nutritionService = {
  getDailyLogs(): MealLog[] {
    const today = new Date().toISOString().split('T')[0];
    const logs = localStorage.getItem(`flexflow_meals_${today}`);
    return logs ? JSON.parse(logs) : [];
  },

  addMeal(meal: Omit<MealLog, 'id' | 'timestamp'>) {
    const today = new Date().toISOString().split('T')[0];
    const currentLogs = this.getDailyLogs();
    
    const newLog: MealLog = {
      ...meal,
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString()
    };
    
    const updated = [...currentLogs, newLog];
    localStorage.setItem(`flexflow_meals_${today}`, JSON.stringify(updated));
    return newLog;
  },

  deleteMeal(id: string) {
    const today = new Date().toISOString().split('T')[0];
    const currentLogs = this.getDailyLogs();
    const updated = currentLogs.filter(m => m.id !== id);
    localStorage.setItem(`flexflow_meals_${today}`, JSON.stringify(updated));
  },

  calculateMacros(weight: number, height: number, age: number, gender: 'male' | 'female' | 'other', activity: string) {
    // Formula Harris-Benedict
    let bmr = 0;
    if (gender === 'male') {
      bmr = 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
    } else {
      bmr = 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
    }

    const activityMultipliers: Record<string, number> = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      very_active: 1.9
    };

    const tdee = bmr * (activityMultipliers[activity] || 1.2);
    
    return {
      calories: Math.round(tdee),
      protein: Math.round(weight * 2), // 2g per kg
      fats: Math.round(weight * 0.8), // 0.8g per kg
      carbs: Math.round((tdee - (weight * 2 * 4) - (weight * 0.8 * 9)) / 4)
    };
  },

  getSupplements(): Supplement[] {
    return [
      {
        id: 's1',
        name: 'Whey Protein',
        category: 'Proteínas',
        image_url: '/images/supplements/whey-protein.jpg',
        description: 'Proteína de suero de leche de alta pureza, diseñada para una absorción ultra-rápida.',
        benefits: [
          'Reparación inmediata de microfibras musculares',
          'Estimula la síntesis de proteína post-esfuerzo',
          'Previene el catabolismo tras entrenamientos intensos'
        ],
        advantages: [
          'Perfil completo de aminoácidos esenciales',
          'Muy baja en grasas y carbohidratos',
          'Fácil de mezclar y sabores agradables'
        ],
        disadvantages: [
          'Contiene derivados lácteos (lactosa)',
          'No apto para dietas estrictamente veganas'
        ],
        usage: 'Mezclar 1 scoop (30g) con 250ml de agua o leche desnatada inmediatamente después de entrenar.'
      },
      {
        id: 's2',
        name: 'Creatine Monohydrate',
        category: 'Rendimiento',
        image_url: '/images/supplements/creatine-monohydrate.jpg',
        description: 'Creatina monohidratada micronizada para máxima solubilidad y absorción celular.',
        benefits: [
          'Incremento notable en la fuerza explosiva',
          'Mejora el rendimiento en sprints y levantamientos',
          'Aumenta el volumen celular por hidratación'
        ],
        advantages: [
          'El suplemento con mayor respaldo científico',
          'Costo muy bajo por dosis efectiva',
          'Seguro para uso prolongado'
        ],
        disadvantages: [
          'Puede causar un ligero aumento de peso inicial (agua)',
          'Requiere constancia diaria para notar efectos'
        ],
        usage: 'Tomar 5g diarios (un scoop raso) mezclado con agua o batido, preferiblemente cerca del entrenamiento.'
      },
      {
        id: 's3',
        name: 'Multivitamin Complex',
        category: 'Salud General',
        image_url: '/images/supplements/multivitamin-complex.jpg',
        description: 'Espectro completo de micronutrientes esenciales para optimizar el metabolismo deportivo.',
        benefits: [
          'Cubre brechas nutricionales de dietas exigentes',
          'Mejora la recuperación inmunológica',
          'Optimiza la producción de energía celular'
        ],
        advantages: [
          'Formulado específicamente para personas activas',
          'Comodidad de una sola toma al día',
          'Mejora el bienestar general y vitalidad'
        ],
        disadvantages: [
          'No reemplaza el consumo de frutas y verduras frescas',
          'Exceso de ciertas vitaminas no es beneficioso'
        ],
        usage: 'Tomar 1 cápsula al día con el desayuno para mejorar la absorción de vitaminas liposolubles.'
      },
      {
        id: 's4',
        name: 'Pre-Workout Explosion',
        category: 'Energía',
        image_url: '/images/supplements/pre-workout-explosion.jpg',
        description: 'Fórmula explosiva con cafeína, beta-alanina y precursores de óxido nítrico.',
        benefits: [
          'Aumento inmediato del enfoque y energía mental',
          'Retrasa la aparición de la fatiga muscular',
          'Mejor flujo sanguíneo y bombeo muscular'
        ],
        advantages: [
          'Saca el máximo provecho a días de bajo ánimo',
          'Mejora la conexión mente-músculo',
          'Efecto termogénico leve'
        ],
        disadvantages: [
          'Puede causar hormigueo temporal (parestesia)',
          'Riesgo de insomnio si se toma cerca de la noche'
        ],
        usage: 'Mezclar 1 servicio en 200ml de agua fría 20-30 minutos antes de comenzar el entrenamiento.'
      },
      {
        id: 's5',
        name: 'BCAA Recovery',
        category: 'Recuperación',
        image_url: '/images/supplements/bcaa-recovery.jpg',
        description: 'Aminoácidos ramificados (Leucina, Isoleucina, Valina) en proporción 2:1:1.',
        benefits: [
          'Protege el músculo durante entrenamientos de ayuno',
          'Reduce el dolor muscular post-entrenamiento (DOMS)',
          'Aporta energía extra durante sesiones largas'
        ],
        advantages: [
          'Sin azúcar ni calorías añadidas',
          'Muy refrescante como bebida intra-entreno',
          'Digestión instantánea sin pesadez'
        ],
        disadvantages: [
          'Menos proteico que un batido de suero completo',
          'Resultados menos visibles que la creatina'
        ],
        usage: 'Diluir 1 scoop en 500ml de agua y beber a sorbos pequeños durante el entrenamiento.'
      },
      {
        id: 's6',
        name: 'Mass Gainer',
        category: 'Volumen',
        image_url: '/images/supplements/mass-gainer.jpg',
        description: 'Hipercalórico diseñado para atletas con metabolismo ultra-rápido o fase de volumen.',
        benefits: [
          'Asegura el superávit calórico necesario para crecer',
          'Carga de carbohidratos complejos y simples',
          'Proteína de alta calidad por servicio'
        ],
        advantages: [
          'Sustituto de comida ocasional si falta tiempo',
          'Fácil de alcanzar metas calóricas altas (400kcal+)',
          'Incluye vitaminas y minerales añadidos'
        ],
        disadvantages: [
          'Sabor puede ser empalagoso por los carbohidratos',
          'Puede causar pesadez si se toma muy rápido'
        ],
        usage: 'Mezclar 2-3 scoops con leche entera o agua entre comidas principales para añadir calorías.'
      }
    ];
  },

  getHealthyFoods(): HealthyFood[] {
    return [
      {
        id: 'f1',
        name: 'Pollo Desmenuzado',
        category: 'Proteína Magra',
        description: 'Pechuga de pollo cocida y desmenuzada, ideal para ensaladas o sándwiches.',
        image_url: '/images/nutrition/pollo-desmenuzado.jpg',
        macros: { protein: 30, carbs: 0, fats: 3, calories: 150 },
        benefits: ['Alta densidad proteica', 'Bajo en grasas saturadas', 'Saciante'],
        preparation: 'Sumerja la pechuga en agua hirviendo con sal marina, laurel y pimienta. Cocine a fuego medio por 20 min. Deje enfriar y desmenuce con tenedores para máxima textura.'
      },
      {
        id: 'f2',
        name: 'Huevo Duro',
        category: 'Proteína Completa',
        description: 'La mejor fuente de proteína de alto valor biológico en formato práctico.',
        image_url: '/images/nutrition/huevo-duro.jpg',
        macros: { protein: 12, carbs: 1, fats: 10, calories: 140 },
        benefits: ['Aminoácidos completos', 'Rico en colina', 'Versátil'],
        preparation: 'Coloque los huevos en agua fría con una pizca de sal. Al romper hervor, cuente exactamente 9 minutos. Traslade a un baño de agua con hielo para detener la cocción y facilitar el pelado.'
      },
      {
        id: 'f3',
        name: 'Arroz Integral',
        category: 'Carbohidratos',
        description: 'Grano entero que aporta energía sostenida por su contenido en fibra.',
        image_url: '/images/nutrition/arroz-integral.jpg',
        macros: { protein: 3, carbs: 23, fats: 1, calories: 110 },
        benefits: ['Energía duradera', 'Mejora la digestión', 'Rico en magnesio'],
        preparation: 'Lave el grano para eliminar exceso de almidón. Use una proporción de 2.5 tazas de agua por 1 de arroz. Añada sal y una gota de aceite de oliva; cocine tapado a fuego mínimo por 35-40 min.'
      },
      {
        id: 'f4',
        name: 'Yogur Griego',
        category: 'Lácteos/Proteína',
        description: 'Yogur colado con el doble de proteína que el yogur regular.',
        image_url: '/images/nutrition/yogur-griego.jpg',
        macros: { protein: 10, carbs: 4, fats: 0, calories: 59 },
        benefits: ['Probióticos para la salud intestinal', 'Cálcio para los huesos', 'Muy saciante'],
        preparation: 'Sirva frío en un bowl. Para potenciar su perfil, combine con 15g de semillas de chía o nueces picadas. Evite endulzantes artificiales si busca máxima pureza nutricional.'
      },
      {
        id: 'f5',
        name: 'Espinacas Baby',
        category: 'Verduras/Micros',
        description: 'Hojas tiernas cargadas de hierro, vitaminas y antioxidantes.',
        image_url: '/images/nutrition/espinacas-baby.jpg',
        macros: { protein: 3, carbs: 4, fats: 0.5, calories: 23 },
        benefits: ['Mejora el transporte de oxígeno', 'Baja en calorías', 'Antioxidante'],
        preparation: 'Para preservar nutrientes, consuma crudas en ensalada con limón (la vitamina C mejora absorción de hierro) o realice un salteado "flash" de 30 segundos con ajo laminado y aceite de coco.'
      },
      {
        id: 'f6',
        name: 'Almendras Tostadas',
        category: 'Grasas Saludables',
        description: 'Frutos secos densos en nutrientes y grasas monoinsaturadas.',
        image_url: '/images/nutrition/almendras-tostadas.jpg',
        macros: { protein: 21, carbs: 22, fats: 49, calories: 579 },
        benefits: ['Salud del corazón', 'Vitamina E', 'Control del hambre'],
        preparation: 'Tueste las almendras crudas en una sartén sin aceite a fuego lento hasta que desprendan aroma. Deje enfriar por completo para que recuperen su textura crujiente antes de consumir.'
      },
      {
        id: 'f7',
        name: 'Manzana Verde',
        category: 'Frutas',
        description: 'Fuente de fibra insoluble y antioxidantes refrescantes.',
        image_url: '/images/nutrition/manzana-verde.jpg',
        macros: { protein: 0.3, carbs: 14, fats: 0.2, calories: 52 },
        benefits: ['Mejora el tránsito intestinal', 'Efecto saciante', 'Hidratante'],
        preparation: 'Lave con agua y vinagre para eliminar residuos externos. Consuma entera con cáscara para aprovechar el 100% de la pectina. Ideal como pre-entreno ligero por su azúcar natural de absorción lenta.'
      },
      {
        id: 'f8',
        name: 'Camote al Horno',
        category: 'Carbohidratos',
        description: 'Carbohidrato complejo rico en Vitamina A y betacarotenos.',
        image_url: '/images/nutrition/camote-al-horno.jpg',
        macros: { protein: 1.6, carbs: 20, fats: 0.1, calories: 86 },
        benefits: ['Salud ocular', 'Energía pre-entreno', 'Índice glucémico moderado'],
        preparation: 'Envuelva en papel aluminio con una pizca de canela y sal. Hornee a 200°C por 45 min. Este método carameliza sus azúcares naturales sin necesidad de aditivos grasos.'
      },
      {
        id: 'f9',
        name: 'Carne Picada Magra',
        category: 'Proteína',
        description: 'Carne de res con menos del 5% de grasa para construir músculo.',
        image_url: '/images/nutrition/carne-picada-magra.jpg',
        macros: { protein: 26, carbs: 0, fats: 5, calories: 149 },
        benefits: ['Rica en Hierro y Zinc', 'Vitamina B12', 'Máxima absorción'],
        preparation: 'Cocine en sartén antiadherente bien caliente. Añada comino, ajo en polvo y orégano. Escurra cualquier exceso de líquido tras la cocción para asegurar el perfil magro declarado.'
      },
      {
        id: 'f10',
        name: 'Pavo',
        category: 'Proteína Blanca',
        description: 'Proteína ultra-limpia con casi cero grasa y bajísima en calorías.',
        image_url: '/images/nutrition/pavo.jpg',
        macros: { protein: 29, carbs: 0, fats: 1, calories: 135 },
        benefits: ['Bajo en purinas', 'Ligero de digerir', 'Ideal para cenas'],
        preparation: 'Corte en filetes delgados. Selle a la plancha a fuego alto por 3 min por lado con pimienta negra y una pizca de sal rosa. Evite sobrecocinar para mantener la jugosidad de la fibra muscular.'
      },
      {
        id: 'f11',
        name: 'Agua de Coco',
        category: 'Hidratación',
        description: 'Fuente natural de electrolitos para reponer tras el sudor.',
        image_url: '/images/nutrition/agua-de-coco.jpg',
        macros: { protein: 0.7, carbs: 3.7, fats: 0.2, calories: 19 },
        benefits: ['Hidratación natural', 'Rica en Potasio', 'Baja en calorías'],
        preparation: 'Mantenga bajo refrigeración a 4°C. Consuma inmediatamente después de la apertura para evitar oxidación de nutrientes. Excelente base para batidos de proteínas post-entreno.'
      },
      {
        id: 'f12',
        name: 'Atún en Lata',
        category: 'Proteína Rápida',
        description: 'Proteína marina conveniente y lista para consumir.',
        image_url: '/images/nutrition/atun-en-lata.jpg',
        macros: { protein: 24, carbs: 0, fats: 1, calories: 110 },
        benefits: ['Alta proteína', 'Omega-3', 'Bajo en carbohidratos'],
        preparation: 'Seleccione lomo en agua para minimizar calorías vacías. Drene totalmente el líquido. Combine con cebolla morada picada finamente y una pizca de mostaza Dijon para potenciar sabor sin grasas.'
      },
      {
        id: 'f13',
        name: 'Garbanzos',
        category: 'Legumbres',
        description: 'Legumbre versátil con buen balance de fibra y proteína vegetal.',
        image_url: '/images/nutrition/garbanzos.jpg',
        macros: { protein: 19, carbs: 61, fats: 6, calories: 364 },
        benefits: ['Saciantes', 'Salud digestiva', 'Fósforo y Hierro'],
        preparation: 'Si usa enlatados, enjuague vigorosamente para eliminar el exceso de sodio. Para hummus: licúe con tahini y jugo de limón fresco. Para snack: hornee a 190°C con pimentón hasta que estén crujientes.'
      },
      {
        id: 'f14',
        name: 'Mantequilla de Maní',
        category: 'Grasas Saludables',
        description: 'Crema densa en energía y grasas insaturadas.',
        image_url: '/images/nutrition/mantequilla-de-mani.jpg',
        macros: { protein: 25, carbs: 20, fats: 50, calories: 588 },
        benefits: ['Energía prolongada', 'Grasas buenas', 'Proteína vegetal'],
        preparation: 'Asegúrese de usar una versión 100% natural, sin aceites añadidos ni azúcar. Sirva 15g (una cucharada) sobre rodajas de manzana verde o pan de masa madre integral para una absorción lenta.'
      },
      {
        id: 'f15',
        name: 'Pez Espada',
        category: 'Proteína Marina',
        description: 'Pescado firme con alto contenido proteico.',
        image_url: '/images/nutrition/pez-espada.jpg',
        macros: { protein: 20, carbs: 0, fats: 4, calories: 121 },
        benefits: ['Proteína de alta calidad', 'Magnesio', 'Vitamina B12'],
        preparation: 'Adobe con sal marina y eneldo. Selle en sartén caliente por 4 min por lado. La estructura firme del pez espada permite terminarlo a la parrilla sin que se deshaga, manteniendo sus jugos.'
      },
      {
        id: 'f16',
        name: 'Tofu Fresco',
        category: 'Proteína Vegana',
        description: 'Proteína completa derivada de la soja.',
        image_url: '/images/nutrition/tofu-fresco.jpg',
        macros: { protein: 8, carbs: 2, fats: 4, calories: 76 },
        benefits: ['Cero colesterol', 'Proteína completa', 'Isoflavonas'],
        preparation: 'Prensa el tofu por 20 min para extraer la humedad excedente. Corte en cubos y marine con salsa de soja baja en sodio y jengibre. Selle en sartén hasta lograr una costra dorada por todos sus lados.'
      },
      {
        id: 'f17',
        name: 'Avena con Frutas',
        category: 'Carbohidratos',
        description: 'Desayuno clásico cargado de fibra y energía.',
        image_url: '/images/nutrition/arroz-integral.jpg', // Placeholder
        macros: { protein: 6, carbs: 34, fats: 4, calories: 190 },
        benefits: ['Energía duradera', 'Salud del corazón', 'Fibra soluble'],
        preparation: 'Cocine en agua hirviendo con una pizca de sal (proporción 1:2). Al apagar el fuego, añada 50g de frutos rojos y una cucharada de mantequilla de maní. Deje reposar tapada por 3 min antes de servir.'
      },
      {
        id: 'f18',
        name: 'Papaya con Chía',
        category: 'Frutas',
        description: 'Semillas con potencia masiva de Omega-3 y fibra acompañando fruta fresca.',
        image_url: '/images/nutrition/papaya-con-chia.jpg',
        macros: { protein: 3, carbs: 12, fats: 4, calories: 95 },
        benefits: ['Digestivo', 'Omega-3 vegetal', 'Poder antiinflamatorio'],
        preparation: 'Hidrate 10g de semillas de chía en 50ml de agua por 15 min hasta formar un gel. Vierta sobre papaya picada en cubos grandes. El gel de chía maximiza la absorción de nutrientes.'
      },
      {
        id: 'f19',
        name: 'Pimiento Rojo',
        category: 'Vegetales',
        description: 'Vegetal vibrante cargado con más Vitamina C que una naranja.',
        image_url: '/images/nutrition/pimiento-rojo.jpg',
        macros: { protein: 1, carbs: 6, fats: 0.3, calories: 31 },
        benefits: ['Inmunidad alta', 'Visión saludable', 'Metabolismo'],
        preparation: 'Para ensaladas nutritivas, corte en tiras delgadas eliminando venas y semillas. Para guarnición, asar a fuego directo hasta quemar la piel, retirar la piel quemada y marinar con ajo picado.'
      },
      {
        id: 'f20',
        name: 'Champiñones',
        category: 'Hongos',
        description: 'Bajos en calorías con perfil umami único.',
        image_url: '/images/nutrition/champinones.jpg',
        macros: { protein: 3, carbs: 3, fats: 0.3, calories: 22 },
        benefits: ['Inmunoprotectores', 'Antioxidantes', 'Bajos en Kcal'],
        preparation: 'Lave con un trapo húmedo (no sumergir en agua). Saltee en sartén muy caliente con poco aceite de oliva y abundante ajo laminado. Añada perejil fresco al final para realzar su perfil vitamínico.'
      },
      {
        id: 'f21',
        name: 'Berenjena Asada',
        category: 'Vegetales',
        description: 'Berenjena tierna asada con especias.',
        image_url: '/images/nutrition/berenjena-asada.jpg',
        macros: { protein: 1, carbs: 6, fats: 0.2, calories: 25 },
        benefits: ['Salud cerebral', 'Antioxidante', 'Baja en sodio'],
        preparation: 'Corte en rodajas gruesas y espolvoree sal para "desflemar" (reducir amargor) por 15 min. Enjuague, seque bien y hornee a 200°C con orégano y un toque de aceite de oliva hasta que estén tiernas.'
      },
      {
        id: 'f22',
        name: 'Arvejas',
        category: 'Legumbres',
        description: 'Pequeñas esferas de energía y proteína.',
        image_url: '/images/nutrition/arvejas.jpg',
        macros: { protein: 5, carbs: 14, fats: 0.4, calories: 81 },
        benefits: ['Control de glucosa', 'Energía muscular', 'Vitamina K'],
        preparation: 'Sumerja en agua hirviendo con sal por solo 5 min para mantener su textura firme y color verde brillante. Escurra y saltee rápidamente con jamón magro o consuma frías en ensaladas de grano.'
      },
      {
        id: 'f23',
        name: 'Batido de Fresas',
        category: 'Bebidas',
        description: 'Mezcla refrescante de fruta natural.',
        image_url: '/images/nutrition/batido-de-fresas.jpg',
        macros: { protein: 4, carbs: 12, fats: 2, calories: 85 },
        benefits: ['Vitamina C', 'Refrescante', 'Bajo en grasas'],
        preparation: 'Procese 200g de fresas maduras con 250ml de leche vegetal o desnatada. Añada hielo picado y una medida de proteína (opcional) para un post-entreno refrescante y bajo en azúcar refinada.'
      },
      {
        id: 'f24',
        name: 'Kiwi',
        category: 'Frutas',
        description: 'Fruta exótica con potencia digestiva.',
        image_url: '/images/nutrition/kiwi.jpg',
        macros: { protein: 1.1, carbs: 15, fats: 0.5, calories: 61 },
        benefits: ['Digestión', 'Vitamina C extrema', 'Mejora el sueño'],
        preparation: 'Corte por la mitad y consuma con cuchara para aprovechar al máximo su jugo. La enzima actinidina ayuda a digerir proteínas pesadas, por lo que es ideal como postre tras carnes rojas.'
      },
      {
        id: 'f25',
        name: 'Piña Natural',
        category: 'Frutas',
        description: 'Fruta tropical conocida por su bromelina.',
        image_url: '/images/nutrition/pina-natural.jpg',
        macros: { protein: 0.5, carbs: 13, fats: 0.1, calories: 50 },
        benefits: ['Antiinflamatorio', 'Ayuda a la digestión', 'Diurética'],
        preparation: 'Retire la corteza y el núcleo fibroso. Corte en rodajas transversales. Gracias a la bromelina, es una excelente opción pre-entreno para reducir inflamación muscular preventiva.'
      },
      {
        id: 'f26',
        name: 'Queso Cottage con Piña',
        category: 'Lácteos',
        description: 'Combinación clásica de queso suave rico en caseína con fruta fresca.',
        image_url: '/images/nutrition/queso-cottage-con-pina.jpg',
        macros: { protein: 12, carbs: 8, fats: 3, calories: 115 },
        benefits: ['Proteína de liberación lenta', 'Enzimas digestivas (bromelina)', 'Bajo en grasas'],
        preparation: 'Sirva 150g de queso cottage bajo en grasa en un bowl. Añada 50g de piña natural picada en cubos de 1cm. Mezcle suavemente para que los jugos de la piña aromaticen el queso. Ideal como cena para nutrición nocturna sostenida.'
      },
      {
        id: 'f27',
        name: 'Pasta Integral',
        category: 'Carbohidratos',
        description: 'Versión integral para energía prolongada.',
        image_url: '/images/nutrition/pasta-de-trigo-integral.jpg',
        macros: { protein: 6, carbs: 28, fats: 1, calories: 145 },
        benefits: ['Energía duradera', 'Alta en fibra', 'Saciante'],
        preparation: 'Hervir en abundante agua con sal marina. Cocine estrictamente "al dente" (2 min menos de lo que indica el envase) para mantener un índice glucémico más bajo. Acompañe con salsa de tomate natural.'
      },
      {
        id: 'f28',
        name: 'Uvas Verdes',
        category: 'Frutas',
        description: 'BOMBAS DE hidratación y energía rápida.',
        image_url: '/images/nutrition/uvas-verdes.jpg',
        macros: { protein: 0.7, carbs: 18, fats: 0.2, calories: 69 },
        benefits: ['Hidratación', 'Salud arterial', 'Energía rápida'],
        preparation: 'Lave y sumerja en agua fría con unas gotas de desinfectante. Son el snack perfecto pre-entreno inmediato, ya que su fructosa se convierte en glucosa muscular rápidamente para esfuerzos cortos.'
      },
      {
        id: 'f29',
        name: 'Zucchini',
        category: 'Vegetales',
        description: 'Vegetal hidratante y versátil.',
        image_url: '/images/nutrition/zucchini.png',
        macros: { protein: 1.2, carbs: 3.1, fats: 0.3, calories: 17 },
        benefits: ['Salud ocular', 'Control de peso', 'Hidratante'],
        preparation: 'Use un espiralizador para crear "zoodles" (espaguetis de vegetal). Saltee en sartén por solo 2 min con ajo y una gota de aceite. Este método sustituye pastas densas en calorías por volumen hidratante.'
      },
      {
        id: 'f30',
        name: 'Coliflor al Vapor',
        category: 'Vegetales',
        description: 'Vegetal crucífero ideal como sustituto ligero.',
        image_url: '/images/nutrition/coliflor-al-vapor.jpg',
        macros: { protein: 1.9, carbs: 5, fats: 0.3, calories: 25 },
        benefits: ['Protección celular', 'Alta en Colina', 'Bajísimas calorías'],
        preparation: 'Separe en ramilletes pequeños. Cocine al vapor por 8-10 min hasta que el tenedor entre con facilidad pero el vegetal no se deshaga. Aderece con curry en polvo para potenciar propiedades antiinflamatorias.'
      },
      {
        id: 'f31',
        name: 'Espárragos',
        category: 'Verduras',
        description: 'Tallos verdes con propiedades diuréticas.',
        image_url: '/images/nutrition/esparragos.jpg',
        macros: { protein: 2.2, carbs: 3.9, fats: 0.1, calories: 20 },
        benefits: ['Diurético natural', 'Rico en fibra', 'Salud renal'],
        preparation: 'Retire la base leñosa (2-3 cm). Selle en plancha muy caliente con sal gruesa y limón por 6 min, rotando constantemente. Este proceso mantiene la clorofila intacta y asegura una textura crocante.'
      },
      {
        id: 'f32',
        name: 'Hummus',
        category: 'Snacks',
        description: 'Crema de legumbres ideal para acompañar.',
        image_url: '/images/nutrition/hummus-de-garbanzo.jpg',
        macros: { protein: 8, carbs: 14, fats: 10, calories: 166 },
        benefits: ['Grasas saludables', 'Saciante', 'Versátil'],
        preparation: 'Procese garbanzos cocidos con 2 cucharadas de tahini, jugo de 1 limón, 1 diente de ajo y agua de la cocción. Debe lograr una textura sedosa. Sirva con pimentón de la vera y bastones de zanahoria cruda.'
      },
      {
        id: 'f33',
        name: 'Nueces',
        category: 'Frutos Secos',
        description: 'Excelente fuente de Omega-3 vegetal.',
        image_url: '/images/nutrition/nueces.jpg',
        macros: { protein: 15, carbs: 14, fats: 65, calories: 654 },
        benefits: ['Salud cerebral', 'Antiinflamatorio', 'Corazón sano'],
        preparation: 'Consuma crudas para preservar los ácidos grasos poliinsaturados sensibles al calor. Un puñado diario (unas 7 mitades) es suficiente para cubrir requerimientos de grasas esenciales pro-salud.'
      },
      {
        id: 'f34',
        name: 'Pepino',
        category: 'Vegetales',
        description: 'Snack ultra-hidratante y bajo en calorías.',
        image_url: '/images/nutrition/pepino-con-limon.jpg',
        macros: { protein: 0.7, carbs: 3.6, fats: 0.1, calories: 15 },
        benefits: ['Hidratante', 'Depurativo', 'Bajo en Kcal'],
        preparation: 'Corte en rodajas finas sin retirar la cáscara (donde reside el 70% de la vitamina K). Aderece con jugo de limón fresco y sal marina. Consuma de inmediato para evitar que el vegetal suelte demasiada agua.'
      },
      {
        id: 'f35',
        name: 'Pera',
        category: 'Frutas',
        description: 'Fruta dulce con mucha fibra soluble.',
        image_url: '/images/nutrition/pera.jpg',
        macros: { protein: 0.4, carbs: 15, fats: 0.1, calories: 57 },
        benefits: ['Salud intestinal', 'Bajo IG', 'Hidratante'],
        preparation: 'Lave bien y consuma con piel. La fibra pectina ayuda a regular el colesterol y la glucemia sistémica. Ideal para consumir 30 min antes de la comida principal para aumentar la saciedad estomacal.'
      },
      {
        id: 'f36',
        name: 'Remolacha',
        category: 'Vegetales',
        description: 'Rica en nitratos que mejora el rendimiento.',
        image_url: '/images/nutrition/remolacha-cocida.jpg',
        macros: { protein: 1.6, carbs: 10, fats: 0.2, calories: 43 },
        benefits: ['Flujo sanguíneo', 'Antioxidante', 'Vigorizante'],
        preparation: 'Cocine al vapor o hierva con piel para evitar que pierda sus nitratos pro-rendimiento. Corte en cubos pequeños tras pelar. Combine con aceite de linaza para un perfil pre-entreno vasodilatador.'
      },
      {
        id: 'f37',
        name: 'Repollo Morado',
        category: 'Vegetales',
        description: 'Crucífera con potentes antocianinas.',
        image_url: '/images/nutrition/repollo-morado.jpg',
        macros: { protein: 1.4, carbs: 7, fats: 0.2, calories: 31 },
        benefits: ['Salud arterial', 'Vitamina K', 'Saciante'],
        preparation: 'Pique finamente en juliana. Para suavizar la fibra y mejorar digestión, añada una pizca de sal y "masajee" el repollo con las manos por 2 min antes de incorporar a su ensalada de verduras.'
      },
      {
        id: 'f38',
        name: 'Semillas de Girasol',
        category: 'Semillas',
        description: 'Ricas en Vitamina E y grasas buenas.',
        image_url: '/images/nutrition/semillas-de-girasol.jpg',
        macros: { protein: 21, carbs: 20, fats: 51, calories: 584 },
        benefits: ['Salud de la piel', 'Magnesio', 'Densidad nutricional'],
        preparation: 'Consuma peladas y preferiblemente sin sal añadida. Tueste levemente para potenciar su contenido de vitamina E biodisponible. Un topping perfecto para ensaladas o cremas de vegetales calientes.'
      },
      {
        id: 'f39',
        name: 'Sopa de Vegetales',
        category: 'Platos',
        description: 'Caldo nutritivo cargado de micronutrientes.',
        image_url: '/images/nutrition/sopa-de-vegetales.jpg',
        macros: { protein: 2, carbs: 8, fats: 1, calories: 45 },
        benefits: ['Hidratación', 'Saciante', 'Fácil digestión'],
        preparation: 'Hervir apio, zanahoria, cebolla y calabaza en 1 litro de agua mineral. Use fuego bajo por 60 min para extraer todos los minerales. Evite caldos industriales con alto contenido de glutamato y sodio.'
      },
      {
        id: 'f40',
        name: 'Melón',
        category: 'Frutas',
        description: 'Fruta de verano balanceada e hidratante.',
        image_url: '/images/nutrition/melon-picado.jpg',
        macros: { protein: 0.8, carbs: 8, fats: 0.2, calories: 34 },
        benefits: ['Vitamina A', 'Hidratante', 'Bajo en Kcal'],
        preparation: 'Picado en cubos de 2x2 cm. Consuma solo o con una rebanada de jamón serrano magro para un balance de dulce y salado. Su alto contenido de agua lo hace el recuperador de hidratación ideal.'
      },
      {
        id: 'f41',
        name: 'Frutillas Frescas',
        category: 'Frutas',
        description: 'Frutillas ricas en antioxidantes y bajas en calorías.',
        image_url: '/images/nutrition/frutillas-frescas-new.jpg',
        macros: { protein: 0.7, carbs: 8, fats: 0.3, calories: 33 },
        benefits: ['Vitamina C', 'Bajo índice glucémico', 'Antioxidantes'],
        preparation: 'Seleccione frutillas de color rojo intenso. Lave bajo agua corriente sin retirar el tallo verde para evitar la entrada de agua al receptáculo. Seque con papel absorbente. Justo antes de servir, retire el pedúnculo. Acompañar con una pizca de pimienta negra puede potenciar sus antioxidantes.'
      },
      {
        id: 'f42',
        name: 'Pavo al Horno',
        category: 'Proteína Blanca',
        description: 'Cortes de pavo horneados con hierbas aromáticas.',
        image_url: '/images/nutrition/pavos.jpg',
        macros: { protein: 28, carbs: 0, fats: 2, calories: 130 },
        benefits: ['Bajo en grasa', 'Saciedad alta', 'Proteína pura'],
        preparation: 'Selle la pieza en sartén caliente primero. Luego hornee a 180°C con romero, tomillo y 100ml de caldo de verduras para evitar resequedad. Use termómetro: la temperatura interna debe ser de 74°C.'
      },
      {
        id: 'f43',
        name: 'Arvejas Tiernas',
        category: 'Legumbres',
        description: 'Arvejas dulces y tiernas listas para consumir.',
        image_url: '/images/nutrition/arveejas.jpg',
        macros: { protein: 5, carbs: 14, fats: 0.4, calories: 81 },
        benefits: ['Fibra soluble', 'Proteína vegetal', 'Saciedad'],
        preparation: 'Saltee arvejas precocidas con ajo picado, cebolla blanca en brunoise y una pizca de menta fresca. La menta potencia su dulzor natural y ayuda a mitigar posibles gases digestivos post-consumo.'
      },
      {
        id: 'f44',
        name: 'Filete Blanco (Flaito)',
        category: 'Proteína Marina',
        description: 'Pescado blanco suave y magro.',
        image_url: '/images/nutrition/flaito.jpg',
        macros: { protein: 18, carbs: 0, fats: 1, calories: 82 },
        benefits: ['Ligero', 'Omega 3', 'Bajo en sodio'],
        preparation: 'Cuele el filete a la plancha sobre una cama de limones rodajeados. Esto evita que la piel se pegue y aromatiza el tejido muscular suavemente. Cocine por 4 min o hasta que la carne esté opaca.',
      },
      {
        id: 'f45',
        name: 'Banano y Avena',
        category: 'Energía',
        description: 'Combinación energética perfecta para pre-entrenamiento.',
        image_url: '/images/nutrition/banano-y-avena.jpg',
        macros: { protein: 8, carbs: 45, fats: 5, calories: 260 },
        benefits: ['Energía inmediata', 'Fácil digestión', 'Potasio alto'],
        preparation: 'Triture medio banano maduro y mézclelo con 40g de avena instantánea. Añada 100ml de agua caliente o leche desnatada. Deje reposar 2 min. Decore con el resto del banano en rodajas y una pizca de canela.'
      },
      {
        id: 'f46',
        name: 'Batido Avena-Maní-Proteína',
        category: 'Batidos',
        description: 'Batido denso en nutrientes para ganancia muscular.',
        image_url: '/images/nutrition/batido-avena-mani-proteina-leche.jpg',
        macros: { protein: 35, carbs: 40, fats: 12, calories: 410 },
        benefits: ['Superávit calórico limpio', 'Proteína completa', 'Grasas sanas'],
        preparation: 'Coloque en la licuadora: 1 scoop de proteína de vainilla, 30g de avena, 1 cucharada de mantequilla de maní y 300ml de leche desnatada o agua. Procese por 1 min hasta lograr una textura homogénea sin grumos.'
      },
      {
        id: 'f47',
        name: 'Batido Choco-Avena-Banano',
        category: 'Batidos',
        description: 'Post-entreno delicioso y recuperador de glucógeno.',
        image_url: '/images/nutrition/batido-de-chocolate-avena-banano.jpg',
        macros: { protein: 12, carbs: 55, fats: 6, calories: 320 },
        benefits: ['Recuperación rápida', 'Satisface antojo dulce', 'Fibra saciante'],
        preparation: 'Licúe 1 banano congelado, 30g de avena, 1 cucharada de cacao puro en polvo y 250ml de leche. El banano congelado le dará una textura de "smoothie" espesa y refrescante sin necesidad de hielo.'
      },
      {
        id: 'f48',
        name: 'Batido Frutos Rojos',
        category: 'Bebidas',
        description: 'Bebida antioxidante ligera y revitalizante.',
        image_url: '/images/nutrition/batido-frutos-rojos.jpg',
        macros: { protein: 5, carbs: 22, fats: 2, calories: 130 },
        benefits: ['Carga de antioxidantes', 'Inmunoprotector', 'Bajo en Calorías'],
        preparation: 'Combine 100g de mezcla de frutos rojos (arándanos, frambuesas, moras) con 200ml de agua de coco. Licúe a máxima potencia. No filtre para aprovechar toda la fibra de las semillas pequeñas de los frutos.'
      },
      {
        id: 'f49',
        name: 'Carne con Camote y Aguacate',
        category: 'Platos Completos',
        description: 'Almuerzo balanceado con macros perfectos para atletas.',
        image_url: '/images/nutrition/carne-magra-con-camote-y-aguacate.jpg',
        macros: { protein: 32, carbs: 28, fats: 15, calories: 375 },
        benefits: ['Balance de macros', 'Rico en Zinc', 'Grasas saludables'],
        preparation: 'Selle 150g de carne magra a la plancha. Sirva con 100g de camote asado en cubos y 1/4 de aguacate en láminas. Aderece solo con sal marina y limón para resaltar los sabores naturales.'
      },
      {
        id: 'f50',
        name: 'Batido Aguacate y Cacao',
        category: 'Grasas Saludables',
        description: 'Batido cremoso rico en grasas buenas y energía mental.',
        image_url: '/images/nutrition/batido-aguacate-cacao-proteina-leche.jpg',
        macros: { protein: 25, carbs: 12, fats: 18, calories: 310 },
        benefits: ['Salud cerebral', 'Textura increíble', 'Saciedad prolongada'],
        preparation: 'Licúe 1/4 de aguacate maduro, 1 scoop de proteína de chocolate, 1 cucharada de cacao amargo y 200ml de leche de almendras. El aguacate reemplaza la grasa de la leche dando una cremosidad superior.'
      },
      {
        id: 'f51',
        name: 'Claras con Espinaca y Tomate',
        category: 'Proteína',
        description: 'Desayuno ultra-ligero y rico en micronutrientes.',
        image_url: '/images/nutrition/claras-de-huevo-con-espinaca-y-tomate.jpg',
        macros: { protein: 20, carbs: 5, fats: 1, calories: 110 },
        benefits: ['Inmunidad', 'Bajo en grasa', 'Vitamina K'],
        preparation: 'Bata 4 claras de huevo. En una sartén antiadherente, saltee un puñado de espinacas y tomates cherry picados. Vierta las claras y cocine a fuego bajo hasta que cuajen. No use aceite extra.'
      },
      {
        id: 'f52',
        name: 'Atún con Aguacate',
        category: 'Proteína Rápida',
        description: 'Ensalada rápida y nutritiva sin necesidad de cocción.',
        image_url: '/images/nutrition/ensalada-de-atun-con-aguacate.jpg',
        macros: { protein: 26, carbs: 8, fats: 14, calories: 260 },
        benefits: ['Omega 3 doble', 'Rápido de preparar', 'Salud cardiovascular'],
        preparation: 'Mezcle 1 lata de atún al natural (drenada) con medio aguacate triturado. Añada cebolla morada picada finamente y cilantro. Use el aguacate como sustituto saludable de la mayonesa tradicional.'
      },
      {
        id: 'f53',
        name: 'Plato Saludable Completo',
        category: 'Platos Completos',
        description: 'Ejemplo visual de un plato balanceado con todos los grupos.',
        image_url: '/images/nutrition/plato-saludable-completo.jpg',
        macros: { protein: 30, carbs: 35, fats: 12, calories: 370 },
        benefits: ['Máxima nutrición', 'Saciante', 'Variedad de micros'],
        preparation: 'Distribuya su plato: 1/2 de vegetales variados al vapor, 1/4 de proteína magra (pollo o pescado) y 1/4 de carbohidratos complejos (quinoa o arroz integral). Es la regla de oro de la nutrición deportiva.'
      },
      {
        id: 'f54',
        name: 'Frutos Secos Variados',
        category: 'Grasas Saludables',
        description: 'Mix de energía para snacking inteligente.',
        image_url: '/images/nutrition/frutos-secos-variados.jpg',
        macros: { protein: 18, carbs: 15, fats: 55, calories: 620 },
        benefits: ['Minerales traza', 'Energía estable', 'Salud hormonal'],
        preparation: 'Combine 10g de cada uno: nueces, almendras, castañas de cajú y semillas de calabaza. Tueste ligeramente a fuego seco por 3 min para activar sus aceites naturales y mejorar la digestibilidad.'
      },
      {
        id: 'f55',
        name: 'Huevos Cocidos Snack',
        category: 'Proteína',
        description: 'Pack de proteína transportable para cualquier momento.',
        image_url: '/images/nutrition/huevos-cocidos.jpg',
        macros: { protein: 13, carbs: 1, fats: 10, calories: 145 },
        benefits: ['Saciedad rápida', 'Transportable', 'Económico'],
        preparation: 'Cocine los huevos 10 min. Pélelos y guárdelos en un recipiente hermético con un toque de sal marina y pimienta. Se mantienen perfectos hasta por 48 horas en refrigeración.'
      },
      {
        id: 'f56',
        name: 'Manzana con Crema de Maní',
        category: 'Snacks',
        description: 'Merienda balanceada entre dulce, crocante y saciante.',
        image_url: '/images/nutrition/manzana-con-crema-de-mani.jpg',
        macros: { protein: 6, carbs: 18, fats: 14, calories: 220 },
        benefits: ['Fibra soluble', 'Control de glucosa', 'Energía'],
        preparation: 'Corte una manzana Fuji en gajos. Unte cada gajo con media cucharadita de mantequilla de maní natural. La grasa del maní ralentiza la absorción del azúcar de la fruta, evitando picos de insulina.'
      },
      {
        id: 'f57',
        name: 'Merluza con Vegetales',
        category: 'Proteína Marina',
        description: 'Pescado blanco al horno, ligero y nutritivo.',
        image_url: '/images/nutrition/merluza-al-horno-con-papas-y-verduras.jpg',
        macros: { protein: 22, carbs: 20, fats: 4, calories: 205 },
        benefits: ['Muy bajo en Kcal', 'Fácil digestión', 'Rico en Selenio'],
        preparation: 'Coloque el filete sobre una cama de papas laminadas y pimientos. Añada un chorrito de vino blanco y limón. Hornee a 190°C por 15 min. La merluza debe quedar blanca y firme al tacto.'
      },
      {
        id: 'f58',
        name: 'Pollo con Quinoa y Brócoli',
        category: 'Platos Completos',
        description: 'Trilogía sagrada del fitness para construcción muscular.',
        image_url: '/images/nutrition/pechuga-de-pollo-con-quinoa-y-brocoli.jpg',
        macros: { protein: 35, carbs: 30, fats: 6, calories: 315 },
        benefits: ['Perfil completo de aminoácidos', 'Fibra alta', 'Saciedad extrema'],
        preparation: 'Cocine la quinoa (1:2 agua) por 15 min. Saltee el brócoli "al dente" para no perder vitaminas. Combine con 150g de pechuga a la plancha. Aderece con salsa de soja baja en sodio y jengibre rallado.'
      },
      {
        id: 'f59',
        name: 'Pollo y Arroz Integral',
        category: 'Platos Completos',
        description: 'El estándar de oro para el rendimiento deportivo.',
        image_url: '/images/nutrition/pollo-a-la-plancha-y-arroz-integral.jpg',
        macros: { protein: 32, carbs: 40, fats: 5, calories: 335 },
        benefits: ['Energía de larga duración', 'Proteína magra', 'Económico'],
        preparation: 'Prepare el arroz integral con antelación (remojo previo de 2 horas). Cocine 150g de pollo grillé con romero. Sirva 120g de arroz por porción. Es la comida base fundamental para cualquier fase de entrenamiento.'
      },
      {
        id: 'f61',
        name: 'Yogur Griego con Frutas',
        category: 'Lácteos/Proteína',
        description: 'Versión enriquecida con frutas de estación para más micros.',
        image_url: '/images/nutrition/yogur-griego-con-frutas.jpg',
        macros: { protein: 12, carbs: 18, fats: 4, calories: 155 },
        benefits: ['Probióticos', 'Vitaminas frescas', 'Densidad nutricional'],
        preparation: 'En un bowl, coloque 150g de yogur griego natural. Añada por encima trozos de kiwi, frutillas y arándanos. No mezcle demasiado para mantener las texturas individuales de las frutas frescas.'
      },
      {
        id: 'f62',
        name: 'Zucchini Asado y Chips',
        category: 'Vegetales',
        description: 'Snack crocante de vegetales bajo en calorías.',
        image_url: '/images/nutrition/zucchini-asado-y-chips.jpg',
        macros: { protein: 2, carbs: 8, fats: 4, calories: 75 },
        benefits: ['Bajísimo en Kcal', 'Sustituto de papas fritas', 'Alto en potasio'],
        preparation: 'Lamine el zucchini muy fino. Pincelada leve con aceite de oliva y sal. Hornee a 150°C por 20 min o hasta que deshidraten y queden crocantes como chips. Ideales para calmar la ansiedad por masticar.'
      }
    ];
  },

  getHealthyTips(): NutritionTip[] {
    return [
      {
        id: '1',
        title: 'Hidratación Constante',
        content: 'Bebe al menos 3 litros de agua al día para mantener tus músculos hidratados y mejorar el transporte de nutrientes.',
        icon: 'Droplets'
      },
      {
        id: '2',
        title: 'Timing Nutricional',
        content: 'Consume carbohidratos complejos antes de entrenar y proteínas rápidas después para optimizar resultados.',
        icon: 'Zap'
      }
    ];
  }
};

