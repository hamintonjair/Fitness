import React, { useEffect, useState } from 'react';
import { routineService, Exercise } from '../../services/routineService';
import { Plus, Search, Dumbbell, Edit2, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function Exercises() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [newExercise, setNewExercise] = useState({
    name: '',
    muscle_group: 'Pecho',
    description: '',
    equipment: 'Mancuernas',
    video_url: ''
  });

  useEffect(() => {
    loadExercises();
  }, []);

  async function loadExercises() {
    try {
      const data = await routineService.getExercises();
      setExercises(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingExercise) {
        await routineService.updateExercise(editingExercise.id, newExercise);
      } else {
        await routineService.addExercise(newExercise);
      }
      setIsModalOpen(false);
      setEditingExercise(null);
      loadExercises();
      setNewExercise({ name: '', muscle_group: 'Pecho', description: '', equipment: 'Mancuernas', video_url: '' });
    } catch (error) {
      console.error(error);
    }
  };

  const handleEdit = (ex: Exercise) => {
    setEditingExercise(ex);
    setNewExercise({
      name: ex.name,
      muscle_group: ex.muscle_group,
      description: ex.description,
      equipment: ex.equipment,
      video_url: ex.video_url || ''
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar este ejercicio?')) return;
    try {
      await routineService.deleteExercise(id);
      loadExercises();
    } catch (error) {
      console.error(error);
    }
  };

  const muscleGroups = ['Pecho', 'Espalda', 'Piernas', 'Hombros', 'Brazos', 'Core', 'Cardio'];

  const filteredExercises = (exercises || []).filter(ex => 
    ex.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ex.muscle_group.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row gap-6 md:items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter">Biblioteca de Ejercicios</h1>
          <p className="text-zinc-500 font-medium italic">Gestiona el catálogo maestro para tus usuarios</p>
        </div>
        <button 
          onClick={() => {
            setEditingExercise(null);
            setNewExercise({ name: '', muscle_group: 'Pecho', description: '', equipment: 'Mancuernas', video_url: '' });
            setIsModalOpen(true);
          }}
          className="bg-lime-400 text-black font-black uppercase text-xs px-8 py-4 rounded-2xl flex items-center gap-2 hover:bg-lime-500 transition-all active:scale-95 shadow-[0_10px_30px_rgba(163,230,53,0.2)]"
        >
          <Plus className="w-4 h-4" />
          Añadir Ejercicio
        </button>
      </div>

      <div className="relative group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600 group-focus-within:text-lime-400 transition-colors" />
        <input
          type="text"
          placeholder="Buscar por ejercicio o grupo muscular..."
          className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-5 pl-12 pr-4 text-white focus:outline-none focus:border-lime-400 transition-all font-medium placeholder:text-zinc-700"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <motion.div 
                key={`loading-${i}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-48 bg-zinc-900 rounded-3xl animate-pulse border border-zinc-800" 
              />
            ))
          ) : filteredExercises.length > 0 ? filteredExercises.map((ex) => (
            <motion.div
              key={ex.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-zinc-900 border border-zinc-800 p-6 rounded-[2.5rem] hover:border-lime-400/30 transition-all group relative overflow-hidden"
            >
              <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => handleEdit(ex)}
                  className="p-2 text-zinc-400 hover:text-lime-400 border border-zinc-800 hover:border-lime-400/20 rounded-xl transition-all bg-zinc-950 shadow-xl"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => handleDelete(ex.id)}
                  className="p-2 text-zinc-400 hover:text-red-400 border border-zinc-800 hover:border-red-400/20 rounded-xl transition-all bg-zinc-950 shadow-xl"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="w-14 h-14 bg-zinc-950 rounded-2xl flex items-center justify-center text-zinc-700 border border-zinc-800 group-hover:bg-lime-400 group-hover:text-black transition-all group-hover:rotate-6">
                  <Dumbbell className="w-6 h-6" />
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-white group-hover:text-lime-400 transition-colors leading-tight">{ex.name}</h3>
                  <div className="flex gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-600 bg-zinc-950 px-2 py-1 rounded-md border border-zinc-800">{ex.muscle_group}</span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-600 bg-zinc-950 px-2 py-1 rounded-md border border-zinc-800">{ex.equipment}</span>
                  </div>
                </div>
                
                <p className="text-sm text-zinc-500 line-clamp-2 leading-relaxed">{ex.description || 'Optimiza tu progresión con este ejercicio especializado.'}</p>
              </div>
            </motion.div>
          )) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="col-span-full py-20 text-center space-y-4"
            >
              <Dumbbell className="w-16 h-16 text-zinc-900 mx-auto" />
              <div className="space-y-1">
                <p className="text-xl font-bold text-zinc-500">¿Buscando algo específico?</p>
                <p className="text-zinc-700 text-sm">No encontramos resultados para "{searchTerm}"</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Modal Añadir */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 p-10 rounded-[3rem] shadow-2xl"
            >
              <div className="space-y-2 mb-10">
                <h2 className="text-3xl font-black text-white italic uppercase tracking-tighter">Nuevo Ejercicio</h2>
                <p className="text-zinc-500 text-sm font-bold uppercase tracking-widest">Base de Datos de Entrenamiento</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.2em] ml-2">Nombre del Ejercicio</label>
                  <input
                    required
                    type="text"
                    placeholder="Ej: Press Militar con Barra"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-5 text-white focus:border-lime-400 outline-none transition-all placeholder:text-zinc-700 font-bold"
                    value={newExercise.name}
                    onChange={(e) => setNewExercise({...newExercise, name: e.target.value})}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.2em] ml-2">Grupo Muscular</label>
                    <select
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-5 text-white focus:border-lime-400 outline-none transition-all font-bold appearance-none"
                      value={newExercise.muscle_group}
                      onChange={(e) => setNewExercise({...newExercise, muscle_group: e.target.value})}
                    >
                      {muscleGroups.map(mg => (
                        <option key={mg} value={mg}>{mg}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.2em] ml-2">Equipamiento</label>
                    <input
                      required
                      type="text"
                      placeholder="Mancuernas"
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-5 text-white focus:border-lime-400 outline-none transition-all placeholder:text-zinc-700 font-bold"
                      value={newExercise.equipment}
                      onChange={(e) => setNewExercise({...newExercise, equipment: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.2em] ml-2">Técnica y Detalles</label>
                  <textarea
                    placeholder="Describe los puntos clave de la ejecución..."
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-5 text-white focus:border-lime-400 outline-none h-32 resize-none transition-all placeholder:text-zinc-700 font-medium"
                    value={newExercise.description}
                    onChange={(e) => setNewExercise({...newExercise, description: e.target.value})}
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.2em] ml-2">URL del Video (YouTube)</label>
                  <input
                    type="text"
                    placeholder="Ej: https://www.youtube.com/watch?v=... o shorts"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-5 text-white focus:border-lime-400 outline-none transition-all placeholder:text-zinc-700 font-bold"
                    value={newExercise.video_url}
                    onChange={(e) => {
                      let url = e.target.value;
                      // Auto-convert shorts to embed format if needed for previewing later
                      if (url.includes('youtube.com/shorts/')) {
                        url = url.replace('youtube.com/shorts/', 'youtube.com/embed/');
                      }
                      setNewExercise({...newExercise, video_url: url});
                    }}
                  />
                  <p className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest ml-2 italic">
                    Soporta Shorts y videos estándar de YouTube.
                  </p>
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-8 py-5 bg-zinc-900 text-zinc-500 font-black rounded-3xl uppercase text-[10px] tracking-[0.15em] hover:bg-zinc-800 transition-all"
                  >
                    Cerrar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-8 py-5 bg-lime-400 text-black font-black rounded-3xl uppercase text-[10px] tracking-[0.15em] hover:bg-lime-500 transition-all shadow-[0_10px_30px_rgba(163,230,53,0.3)] hover:scale-[1.02] active:scale-[0.98]"
                  >
                    Guardar Ejercicio
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
