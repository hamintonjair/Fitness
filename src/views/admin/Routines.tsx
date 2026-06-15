import React, { useEffect, useState } from 'react';
import { routineService, Routine, Exercise } from '../../services/routineService';
import { Calendar, Plus, Search, Trash2, Eye, Users, CheckCircle2, ChevronRight, X, Dumbbell, Play } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuthStore } from '../../store/useAuthStore';

export function Routines() {
  const { user } = useAuthStore();
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Create Routine State
  const [newRoutine, setNewRoutine] = useState({
    name: '',
    description: '',
    category: 'Tren Superior',
    is_public: true
  });
  const [selectedExercises, setSelectedExercises] = useState<{ exercise_id: string, sets: number, reps: number, name: string }[]>([]);
  const [customCategory, setCustomCategory] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [routinesData, exercisesData] = await Promise.all([
        routineService.getAllAdmin(),
        routineService.getExercises()
      ]);
      setRoutines(routinesData);
      setExercises(exercisesData);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  const handleAddExercise = (ex: Exercise) => {
    if (selectedExercises.find(s => s.exercise_id === ex.id)) return;
    setSelectedExercises([...selectedExercises, { exercise_id: ex.id, name: ex.name, sets: 3, reps: 12 }]);
  };

  const handleRemoveExercise = (exId: string) => {
    setSelectedExercises(selectedExercises.filter(s => s.exercise_id !== exId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const finalCategory = newRoutine.category === '__custom__' ? (customCategory.trim() || 'Personalizada') : newRoutine.category;
      const routine = await routineService.create({
        ...newRoutine,
        category: finalCategory,
        user_id: user.id
      });
      
      if (selectedExercises.length > 0) {
        await routineService.addExercisesToRoutine(routine.id, selectedExercises.map(({ name, ...rest }) => rest));
      }
      
      setIsModalOpen(false);
      setNewRoutine({ name: '', description: '', category: 'Tren Superior', is_public: true });
      setCustomCategory('');
      setSelectedExercises([]);
      loadData();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Seguro que quieres eliminar esta rutina?')) return;
    try {
      await routineService.deleteRoutine(id);
      loadData();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="space-y-8 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter">Programas Maestros</h1>
          <p className="text-zinc-500 font-medium italic text-sm">Gestiona las rutinas que tus atletas verán en sus móviles</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-lime-400 text-black font-black uppercase text-xs px-8 py-4 rounded-2xl flex items-center gap-2 hover:bg-lime-500 transition-all active:scale-95 shadow-xl shadow-lime-400/20"
        >
          <Plus className="w-4 h-4" />
          Crear Plantilla
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 bg-zinc-900 rounded-[2.5rem] animate-pulse border border-zinc-800" />
            ))
          ) : (
            routines.map((routine) => (
              <motion.div
                layout
                key={routine.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-zinc-900 border border-zinc-800 p-8 rounded-[2.5rem] space-y-6 hover:border-lime-400/30 transition-all group relative overflow-hidden flex flex-col justify-between"
              >
                <div className="space-y-6">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {routine.is_public ? (
                          <span className="text-[9px] font-black uppercase tracking-widest text-lime-400 bg-lime-400/10 px-2 py-0.5 rounded-full border border-lime-400/20">Plantilla Pública</span>
                        ) : (
                          <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 bg-zinc-800 px-2 py-0.5 rounded-full">Usuario</span>
                        )}
                        {routine.category && (
                          <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 bg-zinc-800/80 px-2 py-0.5 rounded-full border border-zinc-800">{routine.category}</span>
                        )}
                      </div>
                      <h3 className="text-xl font-black text-white italic uppercase tracking-tight">{routine.name}</h3>
                    </div>
                    <div className="w-12 h-12 bg-zinc-800 rounded-2xl flex items-center justify-center border border-zinc-700">
                      <Calendar className="w-6 h-6 text-zinc-500 group-hover:text-lime-400 transition-colors" />
                    </div>
                  </div>

                  <p className="text-xs text-zinc-500 line-clamp-2 italic font-medium">{routine.description || 'Sin descripción'}</p>

                  <div className="flex items-center gap-4 text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                    <span className="flex items-center gap-1.5 bg-zinc-950 px-3 py-1.5 rounded-xl border border-zinc-800">
                      <Play className="w-3.5 h-3.5" /> 
                      {(routine as any).routine_exercises?.length || 0} Ejercicios
                    </span>
                    <span className="flex items-center gap-1.5 bg-zinc-950 px-3 py-1.5 rounded-xl border border-zinc-800">
                      <Users className="w-3.5 h-3.5" /> 
                      0 Atletas
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 pt-6">
                  <button className="flex-1 py-3 bg-zinc-800 text-white font-black uppercase text-[10px] tracking-widest rounded-xl hover:bg-zinc-700 transition-all flex items-center justify-center gap-2">
                    <Eye className="w-3.5 h-3.5" />
                    Ver
                  </button>
                  <button 
                    onClick={() => handleDelete(routine.id)}
                    className="p-3 bg-zinc-950 border border-zinc-800 text-zinc-700 rounded-xl hover:text-red-400 hover:border-red-400/20 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* Modal Crear Rutina */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-4xl max-h-[90vh] rounded-[3rem] overflow-hidden flex flex-col shadow-[0_30px_100px_rgba(0,0,0,0.8)]"
            >
              <div className="p-8 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
                <div>
                  <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter">Nueva Plantilla de Rutina</h2>
                  <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Diseña un programa maestro para tus usuarios</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="p-3 hover:bg-zinc-800 rounded-2xl transition-colors">
                  <X className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-10">
                <form id="routine-form" onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                  <div className="space-y-8">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Nombre de la Rutina</label>
                      <input 
                        required
                        type="text" 
                        placeholder="E.g. Full Body Explosivo"
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-6 py-4 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold placeholder:text-zinc-800"
                        value={newRoutine.name}
                        onChange={(e) => setNewRoutine({...newRoutine, name: e.target.value})}
                      />
                    </div>

                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Descripción / Objetivo</label>
                      <textarea 
                        rows={3}
                        placeholder="Describe el propósito de este programa..."
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-6 py-4 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold placeholder:text-zinc-800 resize-none"
                        value={newRoutine.description}
                        onChange={(e) => setNewRoutine({...newRoutine, description: e.target.value})}
                      />
                    </div>

                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Categoría</label>
                      <select 
                        required
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-6 py-4 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold"
                        value={newRoutine.category}
                        onChange={(e) => setNewRoutine({...newRoutine, category: e.target.value})}
                      >
                        <option value="Tren Superior">Tren Superior</option>
                        <option value="Tren Inferior">Tren Inferior</option>
                        <option value="Full Body">Full Body</option>
                        <option value="Cardio">Cardio</option>
                        <option value="__custom__">➕ Crear Categoría Personalizada...</option>
                      </select>

                      {newRoutine.category === '__custom__' && (
                        <div className="space-y-2 mt-2">
                          <label className="text-[10px] font-black uppercase tracking-[0.2em] text-lime-400 ml-1">Nombre de la Categoría Personalizada</label>
                          <input 
                            required
                            type="text" 
                            placeholder="Ej: Pierna Pesada, Fuerza, HIIT, etc."
                            className="w-full bg-zinc-950 border border-zinc-800 text-white px-6 py-4 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold placeholder:text-zinc-800"
                            value={customCategory}
                            onChange={(e) => setCustomCategory(e.target.value)}
                          />
                        </div>
                      )}
                    </div>

                    <div className="bg-zinc-950 border border-zinc-800 p-6 rounded-[2rem] space-y-4">
                      <h3 className="text-sm font-black text-white italic uppercase tracking-tight">Ejercicios Seleccionados ({selectedExercises.length})</h3>
                      <div className="space-y-2">
                        {selectedExercises.length === 0 ? (
                          <p className="text-[10px] text-zinc-700 font-bold uppercase text-center py-8 italic">No has añadido ejercicios aún</p>
                        ) : (
                          selectedExercises.map((se) => (
                            <div key={se.exercise_id} className="flex items-center gap-4 bg-zinc-900 border border-zinc-800 p-4 rounded-2xl">
                              <div className="flex-1">
                                <p className="text-[11px] font-black text-white uppercase truncate">{se.name}</p>
                                <div className="flex gap-4 mt-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[9px] font-bold text-zinc-500">SETS:</span>
                                    <input 
                                      type="number" 
                                      className="w-8 bg-transparent text-lime-400 font-black text-[10px] outline-none"
                                      value={se.sets}
                                      onChange={(e) => {
                                        const val = parseInt(e.target.value);
                                        setSelectedExercises(selectedExercises.map(ex => ex.exercise_id === se.exercise_id ? {...ex, sets: val} : ex));
                                      }}
                                    />
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[9px] font-bold text-zinc-500">REPS:</span>
                                    <input 
                                      type="number" 
                                      className="w-10 bg-transparent text-lime-400 font-black text-[10px] outline-none"
                                      value={se.reps}
                                      onChange={(e) => {
                                        const val = parseInt(e.target.value);
                                        setSelectedExercises(selectedExercises.map(ex => ex.exercise_id === se.exercise_id ? {...ex, reps: val} : ex));
                                      }}
                                    />
                                  </div>
                                </div>
                              </div>
                              <button 
                                type="button"
                                onClick={() => handleRemoveExercise(se.exercise_id)}
                                className="p-2 text-zinc-700 hover:text-red-400 transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input 
                        type="text" 
                        placeholder="Buscar ejercicio en el catálogo..."
                        className="w-full bg-zinc-950 border border-zinc-800 text-white pl-12 pr-6 py-4 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold text-xs"
                      />
                    </div>

                    <div className="bg-zinc-950 border border-zinc-800 rounded-[2rem] overflow-hidden">
                      <div className="max-h-[400px] overflow-y-auto divide-y divide-zinc-900 scrollbar-hide">
                        {exercises.map((ex) => (
                          <div 
                            key={ex.id}
                            className="p-4 flex items-center justify-between hover:bg-zinc-900 transition-colors group"
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-zinc-800 rounded-xl flex items-center justify-center">
                                <Dumbbell className="w-5 h-5 text-zinc-600 group-hover:text-lime-400 transition-colors" />
                              </div>
                              <div>
                                <p className="text-xs font-black text-white uppercase italic">{ex.name}</p>
                                <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">{ex.muscle_group}</p>
                              </div>
                            </div>
                            <button 
                              type="button"
                              onClick={() => handleAddExercise(ex)}
                              disabled={!!selectedExercises.find(s => s.exercise_id === ex.id)}
                              className={`p-2 rounded-xl transition-all ${
                                selectedExercises.find(s => s.exercise_id === ex.id)
                                  ? 'bg-lime-400/10 text-lime-400 cursor-default'
                                  : 'bg-zinc-800 text-zinc-500 hover:text-white hover:bg-zinc-700'
                              }`}
                            >
                              <Plus className="w-5 h-5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </form>
              </div>

              <div className="p-8 bg-zinc-950 border-t border-zinc-800 flex justify-end gap-4">
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="px-8 py-4 text-zinc-500 font-black uppercase text-[10px] tracking-widest hover:text-white transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  form="routine-form"
                  type="submit"
                  disabled={!newRoutine.name || (newRoutine.category === '__custom__' && !customCategory.trim()) || selectedExercises.length === 0}
                  className="bg-lime-400 text-black px-12 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-lime-500 transition-all active:scale-95 shadow-xl shadow-lime-400/10 disabled:opacity-50 disabled:grayscale disabled:scale-100"
                >
                  Publicar Rutina
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
