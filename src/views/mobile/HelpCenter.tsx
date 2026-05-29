import React, { useState, useMemo } from 'react';
import { 
  Search, 
  ChevronLeft, 
  BookOpen, 
  Dumbbell, 
  TrendingUp, 
  ShoppingBag, 
  Apple, 
  Settings, 
  CreditCard,
  Target,
  Clock,
  WifiOff,
  Filter,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';

interface HelpTopic {
  id: string;
  category: 'training' | 'nutrition' | 'account' | 'general' | 'store';
  title: string;
  description: string;
  purpose: string;
  icon: typeof BookOpen;
}

const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'playbook',
    category: 'training',
    title: 'Playbook Diario',
    description: 'Es tu centro de entrenamiento diario. Aquí verás las rutinas asignadas por tu coach para el día de hoy.',
    purpose: 'Guiarte paso a paso en tu entrenamiento, registrando series, pesos y repeticiones en tiempo real.',
    icon: Clock
  },
  {
    id: 'library',
    category: 'training',
    title: 'Biblioteca de Rutinas',
    description: 'Acceso a todas las rutinas públicas y planes específicos guardados.',
    purpose: 'Permitirte explorar diferentes modalidades de entrenamiento incluso fuera de tu plan diario.',
    icon: Dumbbell
  },
  {
    id: 'metrics',
    category: 'account',
    title: 'Métricas Antropométricas',
    description: 'Registro de medidas corporales, peso, grasa y progresos visuales.',
    purpose: 'Monitorear tu evolución física de forma objetiva a través de gráficas y comparativas.',
    icon: TrendingUp
  },
  {
    id: 'store',
    category: 'store',
    title: 'Tienda / Cafetería',
    description: 'Catálogo de productos, suplementos y snacks disponibles en el gym.',
    purpose: 'Facilitar la compra de suplementación y el control de tus saldos internos.',
    icon: ShoppingBag
  },
  {
    id: 'nutrition',
    category: 'nutrition',
    title: 'Plan Nutricional',
    description: 'Visualización de tus dietas, macros y recomendaciones alimenticias.',
    purpose: 'Alinear tu alimentación con tus objetivos de entrenamiento para maximizar resultados.',
    icon: Apple
  },
  {
    id: 'offline',
    category: 'general',
    title: 'Soporte Offline',
    description: 'Funcionalidad que permite seguir registrando tus entrenos sin conexión a internet.',
    purpose: 'Garantizar que nunca pierdas el progreso de un entreno si falla el WiFi del gimnasio.',
    icon: WifiOff
  },
  {
    id: 'membership',
    category: 'account',
    title: 'Gestión de Membresía',
    description: 'Información sobre tu plan activo, fecha de vencimiento y pagos.',
    purpose: 'Darte visibilidad total sobre tu estatus legal y financiero con el gimnasio.',
    icon: CreditCard
  }
];

const CATEGORIES = [
  { id: 'all', label: 'Todos', icon: BookOpen },
  { id: 'training', label: 'Entreno', icon: Dumbbell },
  { id: 'nutrition', label: 'Nutrición', icon: Apple },
  { id: 'account', label: 'Cuenta', icon: Settings },
  { id: 'store', label: 'Tienda', icon: ShoppingBag }
];

export default function HelpCenter() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const filteredTopics = useMemo(() => {
    return HELP_TOPICS.filter(topic => {
      const matchesSearch = 
        topic.title.toLowerCase().includes(search.toLowerCase()) ||
        topic.description.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || topic.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [search, selectedCategory]);

  return (
    <div className="min-h-screen bg-zinc-950 text-white pb-20">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-zinc-950/80 backdrop-blur-xl border-b border-white/5 px-4 py-4">
        <div className="flex items-center gap-4 mb-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-full hover:bg-white/5 transition-colors"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-xl font-black uppercase italic tracking-tighter">Centro de Ayuda</h1>
            <p className="text-xs text-zinc-500 font-medium tracking-wide">Descubre cómo funciona tu App</p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Buscar funcionalidad o módulo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-zinc-900 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm font-medium focus:outline-none focus:border-lime-400 transition-all placeholder:text-zinc-600"
          />
          {search && (
            <button 
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-white/10"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </header>

      {/* Filters */}
      <div className="flex gap-2 p-4 overflow-x-auto no-scrollbar">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap ${
              selectedCategory === cat.id 
                ? 'bg-lime-400 text-black shadow-[0_0_15px_rgba(163,230,53,0.3)]' 
                : 'bg-zinc-900 text-zinc-500 border border-white/5'
            }`}
          >
            <cat.icon className="w-3.5 h-3.5" />
            {cat.label}
          </button>
        ))}
      </div>

      {/* Results */}
      <main className="px-4 space-y-4">
        {filteredTopics.length > 0 ? (
          filteredTopics.map((topic, index) => (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              key={topic.id}
              className="bg-zinc-900/50 border border-white/5 rounded-3xl p-6 relative overflow-hidden group"
            >
              <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className={`p-3 rounded-2xl ${
                    selectedCategory === 'all' ? 'bg-lime-400/10' : 'bg-white/5'
                  }`}>
                    <topic.icon className={`w-6 h-6 ${
                      selectedCategory === 'all' ? 'text-lime-400' : 'text-zinc-400'
                    }`} />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-600 bg-zinc-950 px-3 py-1 rounded-full">
                    {topic.category}
                  </span>
                </div>

                <h3 className="text-lg font-black uppercase italic tracking-tight mb-2 group-hover:text-lime-400 transition-colors">
                  {topic.title}
                </h3>
                
                <p className="text-sm text-zinc-400 font-medium leading-relaxed mb-4">
                  {topic.description}
                </p>

                <div className="bg-zinc-950/50 rounded-2xl p-4 border border-white/5">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Target className="w-3.5 h-3.5 text-lime-400" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Objetivo</span>
                  </div>
                  <p className="text-xs text-zinc-300 font-medium">
                    {topic.purpose}
                  </p>
                </div>
              </div>

              {/* Decorative background element */}
              <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 group-hover:scale-110 transition-all">
                <topic.icon className="w-32 h-32" />
              </div>
            </motion.div>
          ))
        ) : (
          <div className="py-20 text-center">
            <div className="bg-zinc-900 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/5">
              <Search className="w-6 h-6 text-zinc-600" />
            </div>
            <h3 className="text-zinc-500 font-black uppercase italic tracking-tight">No hay resultados</h3>
            <p className="text-xs text-zinc-600">Intenta con otra palabra clave</p>
          </div>
        )}
      </main>

      {/* Footer Support */}
      <footer className="p-8 text-center">
        <p className="text-xs text-zinc-600 font-medium mb-4">¿Aún tienes dudas?</p>
        <button className="bg-white text-black text-xs font-black uppercase tracking-[0.2em] px-8 py-4 rounded-2xl hover:bg-lime-400 transition-all italic">
          Contactar Administrador
        </button>
      </footer>
    </div>
  );
}
