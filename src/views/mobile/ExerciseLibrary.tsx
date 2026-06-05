import { useEffect, useState } from 'react';
import { exerciseService, Exercise } from '../../services/exerciseService';
import { Search, Dumbbell, ChevronRight, Filter, Info, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getExerciseImage } from '../../lib/exerciseImages';

export function ExerciseLibrary() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');

  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);

  useEffect(() => {
    async function loadExercises() {
      try {
        const data = await exerciseService.getAll();
        setExercises(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    loadExercises();
  }, []);

  const categories = ['Todos', 'Pecho', 'Espalda', 'Piernas', 'Hombros', 'Brazos', 'Core', 'Glúteos', 'Cardio'];

  const filteredExercises = exercises.filter(ex => {
    const matchesSearch = ex.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ex.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'Todos' || ex.category?.toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  const getEmbedUrl = (url?: string) => {
    if (!url) return null;
    if (url.includes('youtube.com/embed/')) return url;
    if (url.includes('youtube.com/shorts/')) return url.replace('youtube.com/shorts/', 'youtube.com/embed/');
    if (url.includes('youtube.com/watch?v=')) {
      const id = url.split('v=')[1].split('&')[0];
      return `https://www.youtube.com/embed/${id}`;
    }
    if (url.includes('youtu.be/')) {
      const id = url.split('/').pop()?.split('?')[0];
      return `https://www.youtube.com/embed/${id}`;
    }
    return url;
  };

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white p-6 pb-40">
      <div className="space-y-8 pt-8 px-2">
        <header className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-1 bg-indigo-500 rounded-full" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-500">Referencia Técnica</span>
          </div>
          <h1 className="text-5xl font-black italic uppercase tracking-tighter leading-none">Ejercicios</h1>
        </header>
        
        <div className="relative group">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600 transition-colors group-focus-within:text-indigo-400" />
          <input 
            type="text"
            placeholder="Buscar ejercicio o músculo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/80 rounded-3xl pl-16 pr-8 py-5 text-sm focus:outline-none focus:border-indigo-500/50 transition-all font-bold placeholder:text-zinc-700"
          />
        </div>

        {/* Category Filter */}
        <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar -mx-2 px-2">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-6 py-3 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all border ${
                selectedCategory === cat 
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-[0_10px_20px_rgba(79,70,229,0.3)]' 
                  : 'bg-zinc-900/50 text-zinc-500 border-zinc-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Category Details Banner */}
        <AnimatePresence mode="wait">
          {selectedCategory !== 'Todos' && (
            <motion.div
              key={selectedCategory}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-[#151520] border border-white/10 rounded-[2rem] p-5 shadow-xl leading-relaxed mx-2"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm">💪</span>
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Grupo: {selectedCategory}</span>
              </div>
              <p className="text-zinc-300 text-xs font-semibold leading-relaxed">
                {selectedCategory === 'Pecho' && 'Ejercicios de empuje dirigidos a desarrollar pectorales principales y estabilizadores. Involucra el press horizontal y aperturas.'}
                {selectedCategory === 'Espalda' && 'Ejercicios de tracción enfocados en el dorsal ancho, redondo mayor, trapecio superior/medio y erectores de columna.'}
                {selectedCategory === 'Piernas' && 'Ejercicios multiarticulares para el desarrollo de cuádriceps, glúteos de empuje, femorales y pantorrillas.'}
                {selectedCategory === 'Hombros' && 'Ejercicios enfocados en las tres cabezas del deltoides (anterior, lateral, posterior) y trapecio superior.'}
                {selectedCategory === 'Brazos' && 'Movimientos específicos de flexo-extensión para el bíceps braquial, tríceps posterior, y muscles de antebrazo.'}
                {selectedCategory === 'Core' && 'Desarrollo de resistencia y estabilidad de la sección media: recto abdominal, oblicuos internos y externos.'}
                {selectedCategory === 'Glúteos' && 'Movimientos enfocados en la extensión libre, empuje y abducción para glúteo mayor, medio y menor.'}
                {selectedCategory === 'Cardio' && 'Sesiones de acondicionamiento metabólico continuo, saltos e intervalos para quemar calorías e incrementar VO2 máx.'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* List */}
      <div className="mt-8 space-y-4 px-2">
        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Resultados</h3>
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 bg-[#151520] rounded-[2.5rem] animate-pulse border border-white/5" />
          ))
        ) : filteredExercises.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            <AnimatePresence mode="popLayout">
              {filteredExercises.map((ex, i) => (
                <motion.div
                  key={ex.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => setSelectedExercise(ex)}
                  className="group bg-[#151520] border border-white/5 p-4 rounded-[2.5rem] flex items-center gap-5 hover:border-indigo-500/50 transition-all active:scale-[0.98] cursor-pointer"
                >
                  <div className="w-20 h-20 bg-zinc-900 rounded-3xl overflow-hidden border border-zinc-800 flex items-center justify-center relative shrink-0">
                    <img 
                      src={ex.image_url || getExerciseImage(ex.name, ex.category)} 
                      alt={ex.name} 
                      className="w-full h-full object-cover rounded-2xl" 
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[8px] font-black uppercase tracking-widest text-indigo-400">{ex.category}</span>
                      <span className="w-1 h-1 bg-zinc-800 rounded-full" />
                      <span className="text-[8px] font-black uppercase tracking-widest text-zinc-600">{ex.difficulty}</span>
                    </div>
                    <h3 className="text-base font-black text-white uppercase tracking-tight truncate leading-tight">{ex.name}</h3>
                    <p className="text-[10px] text-zinc-500 font-medium line-clamp-1 mt-1">{ex.description || 'Consulta la técnica correcta para este movimiento.'}</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-zinc-900 flex items-center justify-center border border-zinc-800 group-hover:bg-indigo-600 transition-all shrink-0">
                    <ChevronRight className="w-5 h-5 text-zinc-700 group-hover:text-white" />
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="pt-20 text-center space-y-6">
            <div className="w-20 h-20 bg-[#151520] rounded-full flex items-center justify-center mx-auto text-zinc-800 border border-dashed border-zinc-700">
              <Search className="w-8 h-8" />
            </div>
            <p className="text-zinc-600 font-black uppercase text-[10px] tracking-[0.3em]">No hay coincidencias</p>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedExercise && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedExercise(null)}
              className="absolute inset-0 bg-black/90 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-[#0A0A0F] border border-white/10 rounded-[3rem] overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              <button 
                onClick={() => setSelectedExercise(null)}
                className="absolute top-6 right-6 w-10 h-10 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white z-10 border border-white/10"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="overflow-y-auto no-scrollbar">
                <div className="h-64 bg-zinc-900 relative overflow-hidden">
                  <img 
                    src={selectedExercise.image_url || getExerciseImage(selectedExercise.name, selectedExercise.category)} 
                    alt={selectedExercise.name} 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0F] via-transparent to-transparent" />
                </div>

                <div className="p-8 space-y-8">
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20">
                        {selectedExercise.category}
                      </span>
                      {selectedExercise.difficulty && (
                        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 bg-zinc-900 px-3 py-1 rounded-full border border-zinc-800">
                          {selectedExercise.difficulty}
                        </span>
                      )}
                    </div>
                    <h2 className="text-4xl font-black text-white uppercase italic tracking-tighter leading-none">{selectedExercise.name}</h2>
                  </div>

                  {selectedExercise.description && (
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Instrucciones</h4>
                      <p className="text-zinc-400 text-sm leading-relaxed font-medium">
                        {selectedExercise.description}
                      </p>
                    </div>
                  )}

                  {selectedExercise.video_url && getEmbedUrl(selectedExercise.video_url) && (
                    <div className="space-y-4">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Video de Ejecución</h4>
                      <div className="aspect-video rounded-3xl overflow-hidden border border-white/10 bg-zinc-900 relative group/video">
                        <iframe 
                          src={getEmbedUrl(selectedExercise.video_url)!} 
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                          allowFullScreen
                        />
                      </div>
                    </div>
                  )}

                  <div className="pt-4">
                    <button 
                      onClick={() => setSelectedExercise(null)}
                      className="w-full py-5 bg-zinc-900 hover:bg-zinc-800 text-white font-black uppercase text-xs tracking-widest rounded-3xl transition-all border border-white/5 active:scale-95"
                    >
                      Cerrar Vista
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
