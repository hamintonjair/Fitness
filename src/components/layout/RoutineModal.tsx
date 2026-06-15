import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Search, Dumbbell, Zap, Play, Check, ChevronRight, Plus, Minus } from 'lucide-react';
import { exerciseService, Exercise } from '../../services/exerciseService';
import { routineService } from '../../services/routineService';
import { settingsService } from '../../services/settingsService';
import { getExerciseImage, getSafeExerciseImage } from '../../lib/exerciseImages';

interface RoutineModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

export function RoutineModal({ isOpen, onClose, onSave }: RoutineModalProps) {
  const [step, setStep] = useState(1); // 1: Info, 2: Exercises
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Tren Superior');
  const [customCategory, setCustomCategory] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<{ exercise: Exercise, sets: number, reps: number }[]>([]);
  
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<string>('Todos');
  const [settings, setSettings] = useState<any>(null);

  const muscles = ['Todos', 'Abdomen', 'Bíceps', 'Cardio', 'Espalda', 'Glúteos', 'Hombros', 'Pantorrillas', 'Pectorales', 'Piernas', 'Tríceps'];

  useEffect(() => {
    async function loadSettings() {
      const settData = await settingsService.getSettings();
      setSettings(settData);
    }
    loadSettings();
  }, []);

  useEffect(() => {
    if (isOpen) {
      window.dispatchEvent(new CustomEvent('mobile-modal-state', { detail: { open: true } }));
      setName('');
      setCategory('Tren Superior');
      setCustomCategory('');
      setSelectedExercises([]);
      setStep(1);
    } else {
      window.dispatchEvent(new CustomEvent('mobile-modal-state', { detail: { open: false } }));
    }
    return () => {
      window.dispatchEvent(new CustomEvent('mobile-modal-state', { detail: { open: false } }));
    };
  }, [isOpen]);

  useEffect(() => {
    if (step === 2 && exercises.length === 0) {
      loadExercises();
    }
  }, [step]);

  async function loadExercises() {
    setLoading(true);
    try {
      const data = await exerciseService.getAll();
      setExercises(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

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

  const getMuscleCount = (m: string) => {
    if (m === 'Todos') return exercises.length;
    return exercises.filter(ex => isCategoryMatch(ex.category, m)).length;
  };

  const filteredExercises = exercises.filter(ex => {
    const matchesSearch = ex.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesMuscle = isCategoryMatch(ex.category, selectedMuscle);
    return matchesSearch && matchesMuscle;
  });

  const handleToggleExercise = (ex: Exercise) => {
    const exists = selectedExercises.find(s => s.exercise.id === ex.id);
    if (exists) {
      setSelectedExercises(selectedExercises.filter(s => s.exercise.id !== ex.id));
    } else {
      setSelectedExercises([...selectedExercises, { exercise: ex, sets: 3, reps: 12 }]);
    }
  };

  const updateExerciseSets = (id: string, delta: number) => {
    setSelectedExercises(selectedExercises.map(s => 
      s.exercise.id === id ? { ...s, sets: Math.max(1, s.sets + delta) } : s
    ));
  };

  const updateExerciseReps = (id: string, delta: number) => {
    setSelectedExercises(selectedExercises.map(s => 
      s.exercise.id === id ? { ...s, reps: Math.max(1, s.reps + delta) } : s
    ));
  };

  const ROUTINE_DESCRIPTIONS: Record<string, string> = {
    'Tren Superior': 'Enfocado en el desarrollo del torso superior. Trabaja Pecho, Espalda, Hombros, Brazos (Bíceps/Tríceps), Trapecio y Core.',
    'Tren Inferior': 'Enfocado en el desarrollo de la musculatura de las piernas y la cadera. Trabaja Cuádriceps, Isquiotibiales, Glúteos y Pantorrillas.',
    'Full Body': 'Entrenamiento global de alta demanda que involucra simultáneamente grandes cadenas musculares tanto del tren superior como del inferior, junto a una estabilización masiva del core.',
    'Cardio': 'Enfocado en mejorar la resistencia aeróbica y anaeróbica, optimizar la salud cardíaca y elevar el gasto calórico general.'
  };

  const handleSave = async () => {
    try {
      const finalCategory = category === '__custom__' ? (customCategory.trim() || 'Personalizada') : category;
      const routine = await routineService.create({
        name,
        category: finalCategory,
        description: category === '__custom__' 
          ? `Rutina personalizada para entrenamiento de ${customCategory.trim() || 'fuerza'}.` 
          : (ROUTINE_DESCRIPTIONS[category] || ''),
        user_id: '', // Handled by service
        is_public: false
      });

      if (selectedExercises.length > 0) {
        await routineService.addExercisesToRoutine(
          routine.id, 
          selectedExercises.map(s => ({
            exercise_id: s.exercise.id,
            sets: s.sets,
            reps: s.reps
          }))
        );
      }

      onSave();
      onClose();
    } catch (error) {
      console.error(error);
      alert('Error al guardar la rutina');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm">
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        className="w-full max-w-xl bg-[#151520] rounded-t-[3rem] sm:rounded-[3rem] overflow-hidden flex flex-col relative h-[90vh] sm:h-auto sm:max-h-[85vh] border border-white/10 shadow-2xl"
      >
        {/* Header */}
        <div className="p-6 flex items-center justify-between border-b border-white/5 bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <span className="text-xl">✨</span>
            <h2 className="text-xl font-black uppercase tracking-tight text-white italic">
              {step === 1 ? 'Nueva Rutina' : 'Seleccionar Ejercicios'}
            </h2>
          </div>
          <button onClick={onClose} className="p-2 bg-zinc-800 rounded-full text-zinc-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 pb-36 no-scrollbar">
          {step === 1 ? (
            <div className="space-y-8">
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-2">Nombre de la Rutina</label>
                <input 
                  type="text"
                  placeholder="Ej: Push Day, Pierna..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#0A0A0F] border border-zinc-800 rounded-3xl p-5 text-sm outline-none transition-all font-bold placeholder:text-zinc-700"
                  style={{ 
                    borderColor: name ? settings?.primary_color || '#6366f1' : undefined,
                    boxShadow: name ? `0 0 20px ${settings?.primary_color || '#6366f1'}1A` : undefined
                  }}
                />
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-2">Categoría</label>
                <div className="space-y-3">
                  <select 
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[#0A0A0F] border border-zinc-800 rounded-3xl p-5 text-sm focus:border-opacity-50 outline-none transition-all font-bold appearance-none"
                    style={{ borderColor: settings?.primary_color || '#6366f1' }}
                  >
                    <option value="Tren Superior">Tren Superior</option>
                    <option value="Tren Inferior">Tren Inferior</option>
                    <option value="Full Body">Full Body</option>
                    <option value="Cardio">Cardio</option>
                    <option value="__custom__">➕ Crear Categoría Personalizada...</option>
                  </select>

                  {category === '__custom__' && (
                    <motion.div 
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-2 mt-2"
                    >
                      <label 
                        className="text-[10px] font-black uppercase tracking-widest block pl-2" 
                        style={{ color: settings?.primary_color || '#6366f1' }}
                      >
                        Nombre de tu Categoría Personalizada
                      </label>
                      <input
                        type="text"
                        placeholder="Ej: Fuerza Max, HIIT Core, Pierna Pesada..."
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        className="w-full bg-[#0A0A0F] border border-zinc-800 rounded-3xl p-5 text-sm outline-none transition-all font-bold"
                        style={{ 
                          borderColor: customCategory ? (settings?.primary_color || '#6366f1') : undefined,
                          boxShadow: customCategory ? `0 0 20px ${settings?.primary_color || '#6366f1'}1A` : undefined
                        }}
                      />
                    </motion.div>
                  )}

                  {category !== '__custom__' && ROUTINE_DESCRIPTIONS[category] && (
                    <motion.div 
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white/5 border border-white/10 rounded-2xl p-4 text-[11px] font-semibold text-zinc-400 leading-relaxed"
                    >
                      <span className="text-[9px] font-black uppercase tracking-widest block mb-1 text-zinc-500">¿Qué abarca la categoría?</span>
                      {ROUTINE_DESCRIPTIONS[category]}
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Selected Exercises Preview */}
              <div className="space-y-4">
                <div className="flex items-center justify-between px-2">
                   <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Ejercicios</h4>
                </div>

                <div className="space-y-3">
                  {selectedExercises.map((s) => (
                    <div key={s.exercise.id} className="bg-[#0A0A0F]/50 border border-white/5 p-5 rounded-[2rem] flex items-center justify-between group">
                      <div className="flex flex-col gap-1">
                        <h4 className="text-[13px] font-black uppercase tracking-tight text-white italic">{s.exercise.name}</h4>
                        <span className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest">{s.exercise.category}</span>
                      </div>
                      <button 
                        onClick={() => setSelectedExercises(selectedExercises.filter(ex => ex.exercise.id !== s.exercise.id))}
                        className="p-2 text-zinc-700 hover:text-red-500 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  
                  <motion.button 
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setStep(2)}
                    className="w-full py-5 rounded-[2rem] border border-dashed border-zinc-800 flex items-center justify-center gap-3 group transition-all"
                    style={{ '--hover-border': settings?.primary_color || '#6366f1' } as any}
                  >
                    <div className="w-6 h-6 bg-zinc-900 rounded-full flex items-center justify-center text-zinc-700 transition-all group-hover:text-white"
                         style={{ '--group-hover-bg': settings?.primary_color || '#6366f1' } as any}>
                       <Plus className="w-3 h-3" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-600 transition-colors group-hover:text-white">Agregar Ejercicio</span>
                  </motion.button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
               <div className="flex items-center gap-3 px-2">
                 <Search className="w-5 h-5" style={{ color: settings?.primary_color || '#6366f1' }} />
                 <h3 className="text-xl font-black uppercase tracking-tight text-white italic">Seleccionar Ejercicio</h3>
               </div>

               {/* Search */}
               <div className="relative group">
                <input 
                  type="text"
                  placeholder="Buscar ejercicio..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-[#0A0A0F] border rounded-2xl px-6 py-4 text-sm outline-none transition-all font-bold placeholder:text-zinc-700"
                  style={{ 
                    borderColor: searchTerm ? settings?.primary_color || '#6366f1' : '#27272a',
                    boxShadow: searchTerm ? `0 0 20px ${settings?.primary_color || '#6366f1'}1A` : undefined
                  }}
                />
              </div>

              {/* Muscle Filters */}
              <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar -mx-1 px-1">
                {muscles.map((m) => (
                  <button
                    key={m}
                    onClick={() => setSelectedMuscle(m)}
                    className={`px-6 py-3 rounded-full text-[9px] font-black uppercase tracking-widest whitespace-nowrap transition-all border ${
                      selectedMuscle === m 
                        ? 'text-white' 
                        : 'bg-zinc-900/50 text-zinc-500 border-zinc-800'
                    }`}
                    style={selectedMuscle === m ? {
                      backgroundColor: settings?.primary_color || '#6366f1',
                      borderColor: settings?.primary_color || '#6366f1',
                      boxShadow: `0 8px 16px ${settings?.primary_color || '#6366f1'}4D`
                    } : {}}
                  >
                    {m} ({getMuscleCount(m)})
                  </button>
                ))}
              </div>

              {/* Exercises List */}
              <div className="space-y-3 pb-48">
                {loading ? (
                  <div className="text-center py-20 animate-pulse text-zinc-500 text-xs font-black italic uppercase">Cargando ejercicios...</div>
                ) : filteredExercises.map((ex) => {
                  const isSelected = selectedExercises.some(s => s.exercise.id === ex.id);
                  return (
                    <motion.div
                      key={ex.id}
                      onClick={() => handleToggleExercise(ex)}
                      className={`relative overflow-hidden bg-[#151520] border transition-all p-5 rounded-[2rem] flex items-center gap-6 cursor-pointer ${
                        isSelected ? 'ring-1' : 'border-white/5'
                      }`}
                      style={isSelected ? { 
                        borderColor: settings?.primary_color || '#6366f1',
                        boxShadow: `0 0 20px ${settings?.primary_color || '#6366f1'}1A`
                      } : {}}
                    >
                      <div className="w-48 h-32 bg-zinc-950 rounded-2xl overflow-hidden flex items-center justify-center relative shrink-0 border border-white/5">
                         <img 
                           src={getSafeExerciseImage(ex.image_url, ex.name, ex.category)} 
                           alt={ex.name} 
                           className="w-full h-full object-contain" 
                         />
                         {isSelected && (
                           <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: `${settings?.primary_color || '#6366f1'}CC` }}>
                             <Check className="w-6 h-6 text-white" />
                           </div>
                         )}
                      </div>
                      <div className="flex-1 space-y-1">
                        <span className="text-[7px] font-black uppercase tracking-widest bg-red-500/10 text-red-400 px-2 py-0.5 rounded-full border border-red-500/10">{ex.category}</span>
                        <h4 className="text-[15px] font-black uppercase tracking-tight text-white leading-tight italic">{ex.name}</h4>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-8 bg-[#0A0A0F]/95 backdrop-blur-xl border-t border-white/5 flex gap-4 z-20">
          {step === 2 ? (
            <button 
              onClick={() => setStep(1)}
              className="flex-1 bg-zinc-900 border border-white/5 text-zinc-400 font-black py-6 rounded-[2rem] text-xs uppercase tracking-widest hover:text-white active:scale-95 transition-all"
            >
              Volver
            </button>
          ) : (
            <button 
              onClick={onClose}
              className="flex-1 bg-zinc-900 border border-white/5 text-zinc-400 font-black py-6 rounded-[2rem] text-xs uppercase tracking-widest hover:text-white active:scale-95 transition-all"
            >
              Cancelar
            </button>
          )}
          <button 
            disabled={!name || (category === '__custom__' && !customCategory.trim()) || (step === 1 && selectedExercises.length === 0)}
            onClick={step === 1 ? handleSave : () => setStep(1)}
            className={`flex-[2] font-black py-6 rounded-[2rem] text-xs uppercase tracking-widest flex items-center justify-center gap-3 active:scale-95 transition-all shadow-2xl ${
              (!name || (category === '__custom__' && !customCategory.trim()) || (step === 1 && selectedExercises.length === 0))
                ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed opacity-50'
                : 'text-white'
            }`}
            style={(!name || (category === '__custom__' && !customCategory.trim()) || (step === 1 && selectedExercises.length === 0)) ? {} : { 
              backgroundColor: settings?.primary_color || '#6366f1',
              boxShadow: `0 8px 25px ${(settings?.primary_color || '#6366f1')}66`
            }}
          >
            {step === 1 ? (
              <>💾 Guardar Rutina</>
            ) : (
              <>Continuar <ChevronRight className="w-5 h-5 text-current" /></>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
