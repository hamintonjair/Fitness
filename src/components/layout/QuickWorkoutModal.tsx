import React, { useState, useEffect } from 'react';
import { X, Search, Dumbbell, Zap, Plus, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { exerciseService, Exercise } from '../../services/exerciseService';
import { settingsService } from '../../services/settingsService';
import { useWorkoutStore } from '../../store/useWorkoutStore';
import { useNavigate } from 'react-router-dom';
import { getExerciseImage, getSafeExerciseImage } from '../../lib/exerciseImages';

interface QuickWorkoutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function QuickWorkoutModal({ isOpen, onClose }: QuickWorkoutModalProps) {
  const navigate = useNavigate();
  const [name, setName] = useState('Entreno Rápido');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selectedExercises, setSelectedExercises] = useState<Exercise[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [settings] = useState<any>(settingsService.getLocalSettings());

  useEffect(() => {
    async function loadExercises() {
      const data = await exerciseService.getAll();
      setExercises(data || []);
      setLoading(false);
    }
    loadExercises();
  }, []);

  useEffect(() => {
    if (isOpen) {
      window.dispatchEvent(new CustomEvent('mobile-modal-state', { detail: { open: true } }));
    } else {
      window.dispatchEvent(new CustomEvent('mobile-modal-state', { detail: { open: false } }));
    }
    return () => {
      window.dispatchEvent(new CustomEvent('mobile-modal-state', { detail: { open: false } }));
    };
  }, [isOpen]);

  const filteredExercises = exercises.filter(ex => 
    ex.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ex.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleExercise = (ex: Exercise) => {
    if (selectedExercises.find(s => s.id === ex.id)) {
      setSelectedExercises(selectedExercises.filter(s => s.id !== ex.id));
    } else {
      setSelectedExercises([...selectedExercises, ex]);
    }
  };

  const handleStart = () => {
    if (selectedExercises.length === 0) return;
    
    // Pass the custom workout data to the active workout view
    navigate('/mobile/active', { 
      state: { 
        customRoutine: {
          name,
          exercises: selectedExercises.map(ex => ({
            exercise: ex,
            sets: 3,
            reps: 10
          }))
        }
      } 
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/90 backdrop-blur-sm">
      <motion.div 
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative bg-[#0A0A0F] border-t sm:border border-white/10 w-full max-w-lg h-[90vh] sm:h-auto sm:max-h-[85vh] rounded-t-[3rem] sm:rounded-[3.5rem] flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Compact Header */}
        <div className="px-8 py-5 border-b border-white/5 bg-zinc-950/20 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center border border-amber-500/20">
              <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
            </div>
            <h3 className="text-xl font-black italic uppercase tracking-tighter text-white">Entreno Rápido</h3>
          </div>
          <button 
            onClick={onClose}
            className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center active:scale-95 transition-all"
          >
            <X className="w-5 h-5 text-zinc-500" />
          </button>
        </div>

        {/* Scrollable Container */}
        <div className="flex-1 overflow-y-auto px-8 py-6 space-y-6 no-scrollbar pb-36">
          
          {/* Workout Name Field */}
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-4">
              Nombre del Entrenamiento
            </label>
            <input 
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Sesión Express"
              className="w-full bg-[#151520] border border-white/5 rounded-[2rem] px-8 py-5 text-white font-bold tracking-wide focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all"
            />
          </div>

          {/* Search Field */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-4">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">
                Ejercicios ({selectedExercises.length})
              </label>
            </div>
            
            <div className="relative">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
              <input 
                type="text"
                placeholder="Buscar ejercicios..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#151520] border border-white/5 rounded-[2rem] pl-16 pr-8 py-5 text-sm text-zinc-300 font-bold focus:outline-none focus:ring-2 focus:ring-white/10 transition-all shadow-xl shadow-black/5"
              />
            </div>
          </div>

          {/* Exercises List */}
          <div className="space-y-3 pt-2">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-20 bg-white/5 rounded-3xl animate-pulse border border-white/5" />
              ))
            ) : (
              filteredExercises.map((ex) => {
                const isSelected = !!selectedExercises.find(s => s.id === ex.id);
                return (
                  <button
                    key={ex.id}
                    onClick={() => toggleExercise(ex)}
                    className={`w-full p-4 rounded-[2rem] border transition-all flex items-center justify-between group active:scale-[0.98] ${
                      isSelected 
                        ? 'bg-amber-500/10 border-amber-500/30' 
                        : 'bg-[#151520]/50 border-white/5 hover:bg-[#151520]'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-24 h-16 bg-black rounded-xl overflow-hidden border border-white/5 shrink-0 flex items-center justify-center">
                        <img 
                          src={getSafeExerciseImage(ex.image_url, ex.name, ex.category)} 
                          alt={ex.name} 
                          className="w-full h-full object-contain opacity-70" 
                        />
                      </div>
                      <div className="text-left space-y-1 min-w-0 pr-2">
                        <p className={`text-xs font-black uppercase italic tracking-tight transition-colors truncate ${isSelected ? 'text-amber-500' : 'text-zinc-300 group-hover:text-white'}`}>
                          {ex.name}
                        </p>
                        <p className="text-[8px] font-black uppercase tracking-widest text-zinc-600">
                          {ex.category}
                        </p>
                      </div>
                    </div>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
                      isSelected ? 'bg-amber-500' : 'bg-white/5 border border-white/10'
                    }`}>
                      {isSelected ? <Check className="w-4 h-4 text-black font-bold" /> : <Plus className="w-4 h-4 text-zinc-500 group-hover:text-white" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="absolute bottom-0 left-0 right-0 p-8 bg-[#0A0A0F]/95 backdrop-blur-xl border-t border-white/5 flex gap-4 z-20">
          <button 
            onClick={onClose}
            className="flex-1 bg-zinc-900 border border-white/5 text-zinc-500 font-black py-6 rounded-[2rem] text-xs uppercase tracking-widest hover:text-white active:scale-95 transition-all"
          >
            Cancelar
          </button>
          <button 
            onClick={handleStart}
            disabled={selectedExercises.length === 0}
            className={`flex-1 font-black py-6 rounded-[2rem] text-xs uppercase tracking-widest flex items-center justify-center gap-3 active:scale-95 transition-all shadow-2xl ${
              selectedExercises.length > 0 
                ? 'bg-emerald-500 text-white shadow-emerald-500/20' 
                : 'bg-zinc-800 text-zinc-500 cursor-not-allowed opacity-50'
            }`}
          >
            🏋️ Comenzar
          </button>
        </div>
      </motion.div>
    </div>
  );
}
