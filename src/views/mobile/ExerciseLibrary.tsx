import { useEffect, useState } from 'react';
import { exerciseService, Exercise } from '../../services/exerciseService';
import { Search, ChevronRight, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getExerciseImage, getSafeExerciseImage } from '../../lib/exerciseImages';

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

  const categories = ['Todos', 'Abdomen', 'Bíceps', 'Cardio', 'Espalda', 'Glúteos', 'Hombros', 'Pantorrillas', 'Pectorales', 'Piernas', 'Tríceps'];

  const isCategoryMatch = (exCategory: string | undefined | null, targetCat: string) => {
    if (targetCat === 'Todos') return true;
    if (!exCategory) return false;

    const catVal = exCategory.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const filterVal = targetCat.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    if (catVal === filterVal) return true;

    // Custom mapping rules for robust matching
    if (filterVal === 'abdomen' && (catVal === 'core' || catVal === 'abdomen')) return true;
    if (filterVal === 'biceps' && (catVal === 'biceps' || catVal === 'brazos')) return true;
    if (filterVal === 'triceps' && (catVal === 'triceps' || catVal === 'brazos')) return true;
    if (filterVal === 'pectorales' && (catVal === 'pectoral' || catVal === 'pectorales' || catVal === 'pecho' || catVal === 'chest')) return true;
    if (filterVal === 'piernas' && (catVal === 'piernas' || catVal === 'legs')) return true;
    if (filterVal === 'gluteos' && (catVal === 'gluteos' || catVal === 'glutes')) return true;
    if (filterVal === 'hombros' && (catVal === 'hombros' || catVal === 'shoulders')) return true;
    if (filterVal === 'espalda' && (catVal === 'espalda' || catVal === 'back')) return true;
    
    return false;
  };

  const getCategoryCount = (cat: string) => {
    if (cat === 'Todos') return exercises.length;
    return exercises.filter(ex => isCategoryMatch(ex.category, cat)).length;
  };

  const filteredExercises = exercises.filter(ex => {
    const matchesSearch = ex.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ex.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = isCategoryMatch(ex.category, selectedCategory);
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white p-6 pb-40">
      <div className="space-y-8 pt-8 px-2">
        <header className="space-y-3">
          <h1 className="text-4xl font-black italic uppercase tracking-tighter leading-none">Ejercicios</h1>
        </header>

        <div className="relative group">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600 transition-colors group-focus-within:text-indigo-400" />
          <input 
            type="text"
            placeholder="Buscar ejercicio..."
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
                  ? 'bg-emerald-500 text-white border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)]' 
                  : 'bg-zinc-900/50 text-zinc-400 border-zinc-800'
              }`}
            >
              {cat} ({getCategoryCount(cat)})
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="mt-8 space-y-4 px-2">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-40 bg-[#151520] rounded-[2rem] animate-pulse border border-white/5" />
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
                  className="group bg-[#151520] border border-white/5 p-4 rounded-[2rem] flex flex-row gap-4 hover:border-emerald-500/50 transition-all active:scale-[0.98] cursor-pointer"
                >
                  <div className="w-52 h-40 bg-zinc-900 rounded-[1.5rem] overflow-hidden border border-zinc-800/50 flex items-center justify-center relative shrink-0">
                    <img 
                      src={getSafeExerciseImage(ex.image_url, ex.name, ex.category)} 
                      alt={ex.name} 
                      className="w-full h-full object-contain" 
                    />
                  </div>
                  <div className="flex flex-col justify-center gap-1">
                    <h3 className="text-base font-black text-white uppercase tracking-tight leading-tight">{ex.name}</h3>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">{ex.category}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="pt-20 text-center space-y-6">
            <p className="text-zinc-600 font-black uppercase text-[10px] tracking-[0.3em]">No hay ejercicios</p>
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
                <div className="h-96 bg-zinc-900 relative overflow-hidden">
                  <img 
                    src={getSafeExerciseImage(selectedExercise.image_url, selectedExercise.name, selectedExercise.category)} 
                    alt={selectedExercise.name} 
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0F] via-transparent to-transparent" />
                </div>

                <div className="p-8 space-y-8">
                  <div className="space-y-3">
                    <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter leading-none">{selectedExercise.name}</h2>
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 inline-block">
                        {selectedExercise.category}
                    </span>
                  </div>

                  {selectedExercise.video_url ? (
                    <div className="space-y-4">
                      <div className="aspect-video rounded-3xl overflow-hidden border border-white/10 bg-zinc-900">
                           <video 
                             src={selectedExercise.video_url} 
                             className="w-full h-full object-contain"
                             controls
                             playsInline
                             autoPlay
                             loop
                             muted
                           />
                      </div>
                    </div>
                  ) : (
                      <div className="h-96 w-full rounded-3xl overflow-hidden border border-white/10 bg-zinc-900">
                        <img 
                            src={getSafeExerciseImage(selectedExercise.image_url, selectedExercise.name, selectedExercise.category)} 
                            alt={selectedExercise.name} 
                            className="w-full h-full object-contain"
                        />
                      </div>
                  )}

                  <div className="pt-4">
                    <button 
                      onClick={() => setSelectedExercise(null)}
                      className="w-full py-5 bg-zinc-900 hover:bg-zinc-800 text-white font-black uppercase text-xs tracking-widest rounded-3xl transition-all border border-white/5 active:scale-95"
                    >
                      Cerrar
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

