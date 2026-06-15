import React, { useEffect, useState } from 'react';
import { Search, Play, Clock, Dumbbell, Star, ChevronRight, Zap, Target, X, Trash2, UserCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { routineService, Routine } from '../../services/routineService';
import { settingsService } from '../../services/settingsService';
import { useAuthStore } from '../../store/useAuthStore';
import { useWorkoutStore } from '../../store/useWorkoutStore';
import { Link } from 'react-router-dom';
import { RoutineModal } from '../../components/layout/RoutineModal';
import { QuickWorkoutModal } from '../../components/layout/QuickWorkoutModal';
import { getExerciseImage, getSafeExerciseImage } from '../../lib/exerciseImages';

import { supabase } from '../../lib/supabase';

export function RoutineLibrary() {
  const { profile } = useAuthStore();
  const { isActive } = useWorkoutStore();
  const activeRoutineId = localStorage.getItem('flexflow-active-routine-id');
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isQuickModalOpen, setIsQuickModalOpen] = useState(false);
  const [settings, setSettings] = useState<any>(settingsService.getLocalSettings());
  const [routineToDelete, setRoutineToDelete] = useState<string | null>(null);

  useEffect(() => {
    const isAnyModalOpen = isModalOpen || isQuickModalOpen || !!routineToDelete;
    const event = new CustomEvent('mobile-modal-state', {
      detail: { open: isAnyModalOpen }
    });
    window.dispatchEvent(event);
  }, [isModalOpen, isQuickModalOpen, routineToDelete]);

  useEffect(() => {
    loadData();

    if (!supabase || !profile?.id) return;

    // Subscribe to realtime changes for routines to catch new assignments
    const channel = supabase
      .channel(`routine-library-refresh-${profile.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'routines',
          filter: `user_id=eq.${profile.id}`
        },
        () => {
          loadData();
        }
      )
      .subscribe();

    return () => {
      if (supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [profile?.id]);

  async function loadData() {
    setLoading(true);
    try {
      const [allRoutines, sData] = await Promise.all([
        routineService.getRoutines().catch(err => {
          console.error('Error loading routines in RoutineLibrary loadData:', err);
          return [];
        }),
        settingsService.getSettings().catch(err => {
          console.error('Error loading settings in RoutineLibrary loadData:', err);
          return settingsService.getLocalSettings();
        })
      ]);
      setRoutines(allRoutines || []);
      setSettings(sData);
    } catch (error) {
      console.error('Error loading library data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadRoutines() {
    try {
      const data = await routineService.getRoutines();
      setRoutines(data || []);
    } catch (error) {
      console.error('Error loading routines:', error);
    }
  }

  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');

  const categories = React.useMemo(() => {
    const baseCategories = [
      { id: 'Todas', name: 'Todas' },
      { id: 'Tren Superior', name: 'Tren Superior' },
      { id: 'Tren Inferior', name: 'Tren Inferior' },
      { id: 'Full Body', name: 'Full Body' },
      { id: 'Cardio', name: 'Cardio' },
    ];
    
    const existing = new Set(baseCategories.map(c => c.id));
    routines.forEach(r => {
      if (r.category && !existing.has(r.category)) {
        baseCategories.push({ id: r.category, name: r.category });
        existing.add(r.category);
      }
    });
    return baseCategories;
  }, [routines]);

  const filteredRoutines = routines.filter(r => 
    (r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.description?.toLowerCase().includes(searchTerm.toLowerCase())) &&
    (selectedCategory === 'Todas' || r.category === selectedCategory)
  );

  // Logic to separate Personal/Master routines from Assigned ones
  const myRoutines = filteredRoutines.filter(r => {
    // If routine is owned by me and has no coach_id (or it's me), it's a "Master/Personal" routine
    return r.user_id === profile?.id && (!r.coach_id || r.coach_id === profile?.id);
  });
  
  const coachRoutines = filteredRoutines.filter(r => {
    // Routine assigned to me by someone else (my coach)
    return r.user_id === profile?.id && !!r.coach_id && r.coach_id !== profile?.id;
  });

  const renderRoutineCard = (routine: Routine, idx?: number) => {
    const exercisesCount = (routine as any).routine_exercises?.length || 0;
    const totalSeries = (routine as any).routine_exercises?.reduce((acc: number, ex: any) => acc + (ex.sets || 3), 0) || 0;
    const totalReps = (routine as any).routine_exercises?.reduce((acc: number, ex: any) => acc + ((ex.sets || 3) * (ex.reps || 10)), 0) || 0;

    return (
      <motion.div
        key={routine.id || `routine-${idx}`}
        className="bg-[#151520] border border-white/5 rounded-[2.5rem] p-8 space-y-6 shadow-2xl relative overflow-hidden group"
      >
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <h4 className="text-xl font-black text-white italic uppercase tracking-tighter flex items-center gap-2">
              {routine.name}
              {isActive && activeRoutineId === routine.id && (
                <span className="bg-amber-500 text-black text-[8px] font-black uppercase px-2 py-0.5 rounded-full animate-pulse font-sans">
                  En Curso
                </span>
              )}
              {profile?.coach_id === routine.user_id && (
                <span className="bg-lime-400 text-black text-[8px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Star className="w-2 h-2 fill-black" />
                  Coach
                </span>
              )}
            </h4>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">{routine.category}</span>
            </div>
          </div>
          <span className="text-[8px] font-black uppercase px-3 py-1 rounded-full border"
                style={{ backgroundColor: `${settings?.primary_color || '#6366f1'}1A`, color: settings?.primary_color || '#6366f1', borderColor: `${settings?.primary_color || '#6366f1'}33` }}>
            {routine.category}
          </span>
        </div>

        {/* Quick Stats Bar */}
        <div className="grid grid-cols-3 gap-3 bg-[#0A0A0F]/50 p-4 rounded-3xl border border-white/5">
          <div className="text-center space-y-1">
            <span className="block text-lg font-black text-white leading-none">{exercisesCount}</span>
            <span className="block text-[8px] font-black uppercase tracking-widest text-zinc-600">Ejercicios</span>
          </div>
          <div className="text-center space-y-1 border-x border-white/10">
            <span className="block text-lg font-black text-white leading-none">{totalSeries}</span>
            <span className="block text-[8px] font-black uppercase tracking-widest text-zinc-600">Series</span>
          </div>
          <div className="text-center space-y-1">
            <span className="block text-lg font-black text-white leading-none">{totalReps}</span>
            <span className="block text-[8px] font-black uppercase tracking-widest text-zinc-600">Total Reps</span>
          </div>
        </div>

        {/* Exercises List Preview */}
        <div className="space-y-2">
          {(routine as any).routine_exercises?.slice(0, 4).map((ex: any, idx: number) => (
            <div key={ex.id || `re-${idx}`} className="bg-[#0A0A0F]/40 p-3 rounded-2xl flex items-center justify-between border border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-24 h-24 bg-zinc-950 rounded-lg overflow-hidden border border-white/5 shrink-0">
                   <img 
                     src={getSafeExerciseImage(ex.exercise?.image_url, ex.exercise?.name, ex.exercise?.category)} 
                     alt={ex.exercise?.name} 
                     className="w-full h-full object-contain opacity-60" 
                     referrerPolicy="no-referrer"
                     onError={(e) => {
                       (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=200&auto=format&fit=crop';
                     }}
                   />
                </div>
                <div className="flex flex-col">
                  <span className="text-[11px] font-black uppercase tracking-tight text-zinc-300">{ex.exercise?.name}</span>
                  <span className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest">{ex.exercise?.category}</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                 <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black"
                      style={{ backgroundColor: `${settings?.primary_color || '#6366f1'}33`, color: settings?.primary_color || '#6366f1' }}>
                   {ex.sets || 3}
                 </div>
                 <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">
                   {ex.reps || 10} reps
                 </span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-4 pt-2">
          {isActive && activeRoutineId === routine.id ? (
            <Link 
              to="/mobile/active"
              state={{ continueSession: true }}
              className="flex-1 text-black py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-xl animate-pulse"
              style={{ 
                backgroundColor: '#f59e0b',
                boxShadow: `0 10px 20px rgba(245, 158, 11, 0.4)`
              }}
            >
              <Zap className="w-3.5 h-3.5 fill-black text-black" />
              Continuar
            </Link>
          ) : (
            <Link 
              to="/mobile/active"
              state={{ routineId: routine.id }}
              className="flex-1 text-white py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-xl"
              style={{ 
                backgroundColor: settings?.primary_color || '#6366f1',
                boxShadow: `0 10px 20px ${settings?.primary_color || '#6366f1'}4D`
              }}
            >
              <Play className="w-3 h-3 fill-current" />
              Iniciar
            </Link>
          )}
          <button 
            onClick={() => setRoutineToDelete(routine.id)}
            className="w-1/3 bg-red-500/10 text-red-500 border border-red-500/20 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest cursor-pointer hover:bg-red-500/20 active:scale-95 transition-all"
          >
            Eliminar
          </button>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white p-6 pb-40">
      <div className="space-y-8 pt-8">
        {/* Step 3 Banner Style Header */}
        <div className="bg-[#151520] border border-white/5 rounded-[2.5rem] p-6 relative overflow-hidden flex items-center gap-6 shadow-2xl">
          <div className="w-14 h-14 rounded-full bg-amber-500 flex items-center justify-center text-xl font-black text-black shrink-0 shadow-lg shadow-amber-500/20">
            3
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-black text-white italic uppercase tracking-tighter">Empieza a Entrenar</h1>
            <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-[0.2em] leading-tight">
              Inicia tu rutina y registra tus series, reps y peso
            </p>
          </div>
          {/* Accent decoration */}
          <div className="absolute top-0 right-0 w-24 h-24 opacity-5 translate-x-8 -translate-y-8">
            <Zap className="w-full h-full text-white" />
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar px-1">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-6 py-3 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all border ${
                selectedCategory === cat.id 
                  ? 'text-white' 
                  : 'bg-zinc-900/50 text-zinc-500 border-zinc-800'
              }`}
              style={selectedCategory === cat.id ? { 
                backgroundColor: settings?.primary_color || '#6366f1',
                borderColor: settings?.primary_color || '#6366f1',
                boxShadow: `0 10px 20px ${settings?.primary_color || '#6366f1'}4D`
              } : {}}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-2 gap-4">
          <motion.button 
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsModalOpen(true)}
            className="bg-[#151520] border border-white/5 rounded-[2.5rem] p-8 flex flex-col items-center gap-4 group transition-all hover:bg-white/5"
          >
            <div className="w-14 h-14 bg-white/5 rounded-full flex items-center justify-center transition-all group-hover:bg-white/10">
              <span className="text-3xl font-light" style={{ color: settings?.primary_color || '#6366f1' }}>+</span>
            </div>
            <div className="text-center">
              <h4 className="text-[11px] font-black uppercase tracking-tight text-white italic">Nueva Rutina</h4>
            </div>
          </motion.button>

          <motion.button 
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsQuickModalOpen(true)}
            className="bg-[#151520] border border-white/5 rounded-[2.5rem] p-8 flex flex-col items-center gap-4 group transition-all hover:bg-white/5"
          >
            <div className="w-14 h-14 bg-white/5 rounded-full flex items-center justify-center group-hover:bg-amber-600/20 transition-all">
              <Zap className="w-6 h-6 text-amber-500 fill-amber-500" />
            </div>
            <div className="text-center">
              <h4 className="text-[11px] font-black uppercase tracking-tight text-white italic">Entreno Rápido</h4>
            </div>
          </motion.button>
        </div>

        {/* Existing Routines List */}
        <div className="space-y-12">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-48 bg-[#151520] rounded-[2.5rem] animate-pulse border border-white/5" />
            ))
          ) : (
            <>
              {/* Mis Rutinas Propias */}
              <div className="space-y-6">
                <div className="flex items-center gap-3 px-2">
                  <span className="text-xl">🏋️</span>
                  <h3 className="text-sm font-black uppercase tracking-widest text-white italic">Mis Rutinas Propias</h3>
                </div>
                {myRoutines.length > 0 ? (
                  <div className="space-y-6">
                    {myRoutines.map((routine, idx) => renderRoutineCard(routine, idx))}
                  </div>
                ) : (
                  <div className="bg-[#151520] border border-dashed border-zinc-800 rounded-[3rem] p-12 text-center space-y-4">
                    <Dumbbell className="w-10 h-10 text-zinc-800 mx-auto" />
                    <p className="text-zinc-600 font-black uppercase text-[10px] tracking-widest">No has creado rutinas propias</p>
                  </div>
                )}
              </div>

              {/* Rutinas Asignadas por Coach */}
              {profile?.role === 'user' && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 px-2">
                    <span className="text-xl">🎯</span>
                    <h3 className="text-sm font-black uppercase tracking-widest text-white italic">Rutinas de tu Coach</h3>
                  </div>
                  {coachRoutines.length > 0 ? (
                    <div className="space-y-6">
                      {coachRoutines.map((routine, idx) => renderRoutineCard(routine, idx))}
                    </div>
                  ) : (
                    <div className="bg-[#151520] border border-dashed border-zinc-800 rounded-[3rem] p-12 text-center space-y-4">
                      <Target className="w-10 h-10 text-zinc-800 mx-auto" />
                      <p className="text-zinc-600 font-black uppercase text-[10px] tracking-widest">No hay rutinas asignadas</p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <RoutineModal 
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onSave={() => loadRoutines()}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isQuickModalOpen && (
          <QuickWorkoutModal 
            isOpen={isQuickModalOpen}
            onClose={() => setIsQuickModalOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Delete Routine Confirmation Modal */}
      <AnimatePresence>
        {routineToDelete && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-black/95 backdrop-blur-xl">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm space-y-10 text-center"
            >
              <div className="space-y-4">
                <div className="w-20 h-20 bg-red-500/10 border border-red-500/20 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl">
                  <Trash2 className="w-10 h-10 text-red-500" />
                </div>
                <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter">¿Eliminar Rutina?</h3>
                <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest leading-relaxed">
                  ¿Estás seguro de que deseas eliminar esta rutina de tu biblioteca? El historial y estadísticas de tus entrenamientos ya completados NO se verán afectados.
                </p>
              </div>

              <div className="flex flex-col gap-3 w-full pt-4">
                <button 
                  onClick={() => {
                    routineService.deleteRoutine(routineToDelete).then(() => {
                      loadRoutines();
                      setRoutineToDelete(null);
                    });
                  }}
                  className="w-full bg-red-500 font-black py-5 rounded-3xl text-sm uppercase tracking-widest hover:bg-red-600 active:scale-95 transition-all text-white cursor-pointer shadow-lg"
                >
                  Sí, Eliminar Rutina
                </button>
                <button 
                  onClick={() => setRoutineToDelete(null)}
                  className="w-full bg-[#151520]/65 border border-white/5 text-zinc-400 hover:text-white font-black py-5 rounded-3xl text-[10px] uppercase tracking-widest transition-all cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
