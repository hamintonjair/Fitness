import { Check, ChevronLeft, Timer, MoreHorizontal, Activity, ArrowRight, Plus, Play, X, Zap, Target, Dumbbell, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { useWorkoutStore } from '../../store/useWorkoutStore';
import { settingsService } from '../../services/settingsService';
import { routineService } from '../../services/routineService';
import { exerciseService, Exercise } from '../../services/exerciseService';
import { useEffect, useState, useRef } from 'react';
import { getExerciseImage, getSafeExerciseImage } from '../../lib/exerciseImages';
import { supabase } from '../../lib/supabase';

interface WorkoutSet {
  id: string;
  weight: string;
  reps: string;
  rir: string;
  completed: boolean;
}

interface RoutineExerciseWithSets {
  id: string;
  exercise: Exercise;
  sets: WorkoutSet[];
}

export function ActiveWorkout() {
  const navigate = useNavigate();
  const location = useLocation();
  const routineId = location.state?.routineId;
  const isContinuing = location.state?.continueSession;
  
  const { profile, user } = useAuthStore();
  const { 
    isActive, 
    startTime, 
    elapsedSeconds,
    incrementElapsed,
    finishWorkout,
    startWorkout 
  } = useWorkoutStore();
  
  const [routine, setRoutine] = useState<any>(null);
  const [exercises, setExercises] = useState<RoutineExerciseWithSets[]>([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>(settingsService.getLocalSettings());
  
  // Guard for subscription expiration
  const isParticular = localStorage.getItem("flexflow-experience-type") === "particular" || user?.user_metadata?.user_type === "particular";
  const isStaff = profile?.role === 'admin' || profile?.role === 'recepcionista' || profile?.role === 'coach';
  
  const subscriptionEnd = profile?.subscription_end;
  const isSubscriptionExpired = subscriptionEnd 
    ? new Date(subscriptionEnd).getTime() <= Date.now()
    : true; // Bloquea si no tiene fecha de vencimiento configurada o si ya pasó

  useEffect(() => {
    if (!loading && !isParticular && !isStaff && isSubscriptionExpired) {
      navigate('/mobile');
    }
  }, [loading, isParticular, isStaff, isSubscriptionExpired, navigate]);
  
  const playSound = () => {
    if (!settings?.sound_effects_enabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.2);
    } catch (e) {
      console.warn('Audio feedback failed:', e);
    }
  };

  const triggerVibration = () => {
    if (!settings?.vibration_enabled) return;
    if (navigator.vibrate) {
      navigator.vibrate([100, 50, 100]);
    }
  };
  
  const initialized = useRef(false);
  
  const [activeTimerSet, setActiveTimerSet] = useState<{ exerciseName: string, setId: string, exId: string, reps: string } | null>(null);
  const [restTimeLeft, setRestTimeLeft] = useState(60);
  const [isPaused, setIsPaused] = useState(localStorage.getItem('flexflow-work-paused') === 'true');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isSessionReady, setIsSessionReady] = useState(isContinuing || false);
  const [dbWorkoutId, setDbWorkoutId] = useState<string | null>(localStorage.getItem('flexflow-active-db-id'));
  const [showWeightError, setShowWeightError] = useState<string | null>(null);
  
  // Custom states for protecting current session of another routine
  const [pendingRoutineId, setPendingRoutineId] = useState<string | null>(null);
  const [showOverrideModal, setShowOverrideModal] = useState(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    loadWorkoutData();
    settingsService.getSettings().then(setSettings);
  }, []);

  async function loadWorkoutData() {
    setLoading(true);
    try {
      const customRoutine = location.state?.customRoutine;
      const navRoutineId = location.state?.routineId;
      const cachedExercisesStr = localStorage.getItem('flexflow-active-exercises');
      const cachedRoutineStr = localStorage.getItem('flexflow-active-routine');
      const cachedRoutineIdStr = localStorage.getItem('flexflow-active-routine-id');

      if (customRoutine) {
        // Handle custom quick workout
        const mappedExercises = customRoutine.exercises.map((re: any, idx: number) => ({
          id: `custom-${idx}`,
          exercise: re.exercise,
          sets: Array.from({ length: re.sets || 3 }).map((_, i) => ({
            id: `custom-${idx}-set-${i}`,
            weight: '',
            reps: re.reps?.toString() || '10',
            rir: 'RIR',
            completed: false
          }))
        }));
        setExercises(mappedExercises);
        setRoutine({ name: customRoutine.name || 'Entreno Rápido', id: 'custom' });
        
        localStorage.setItem('flexflow-active-exercises', JSON.stringify(mappedExercises));
        localStorage.setItem('flexflow-active-routine', JSON.stringify({ name: customRoutine.name || 'Entreno Rápido', id: 'custom' }));
        localStorage.setItem('flexflow-active-routine-id', 'custom');

        if (!isActive && !localStorage.getItem('flexflow-active-db-id') && !localStorage.getItem('flexflow-creating-workout')) {
          localStorage.setItem('flexflow-creating-workout', 'true');
          try {
            const workout = await routineService.saveWorkout({
              name: customRoutine.name || 'Entreno Rápido',
              routine_id: undefined,
              duration_minutes: 0,
              calories_burned: 0,
              notes: 'Iniciado...',
              completed_at: null
            });
            setDbWorkoutId(workout.id);
            localStorage.setItem('flexflow-active-db-id', workout.id);
            startWorkout(customRoutine.name || 'Entreno Rápido');
          } finally {
            localStorage.removeItem('flexflow-creating-workout');
          }
        }
        setIsSessionReady(true);
        setLoading(false);
        return;
      }

      if (navRoutineId) {
        if (isActive && cachedRoutineIdStr && cachedRoutineIdStr !== navRoutineId) {
          // Attempting to start a different routine while one is already active!
          // We must protect the active one and display the option to override or keep it.
          setPendingRoutineId(navRoutineId);
          setShowOverrideModal(true);
          
          if (cachedExercisesStr) {
            setExercises(JSON.parse(cachedExercisesStr));
          }
          if (cachedRoutineStr) {
            setRoutine(JSON.parse(cachedRoutineStr));
          }
        } else {
          // Starting the same routine, or no active workout exists
          if (isActive && cachedRoutineIdStr === navRoutineId && cachedExercisesStr) {
            // Continuation of same routine, restore.
            const parsed = JSON.parse(cachedExercisesStr);
            setExercises(parsed);
            if (cachedRoutineStr) {
              setRoutine(JSON.parse(cachedRoutineStr));
            }
            // Ensure we have the DB ID
            if (!dbWorkoutId) {
              const storedDbId = localStorage.getItem('flexflow-active-db-id');
              if (storedDbId) setDbWorkoutId(storedDbId);
            }
            if (isContinuing) setIsSessionReady(true);
          } else {
            // Clean start of selected routine
            const data = await routineService.getRoutineById(navRoutineId);
            setRoutine(data);
            localStorage.setItem('flexflow-active-routine-id', navRoutineId);
            localStorage.setItem('flexflow-active-routine', JSON.stringify(data));
            
            const mappedExercises = data.routine_exercises.map((re: any) => ({
              id: re.id,
              exercise: re.exercise,
              sets: Array.from({ length: re.sets || 3 }).map((_, i) => ({
                id: `${re.id}-set-${i}`,
                weight: '',
                reps: re.reps?.toString() || '10',
                rir: 'RIR',
                completed: false
              }))
            }));
            setExercises(mappedExercises);
            localStorage.setItem('flexflow-active-exercises', JSON.stringify(mappedExercises));
            
            if (!isActive && !localStorage.getItem('flexflow-active-db-id') && !localStorage.getItem('flexflow-creating-workout')) {
              localStorage.setItem('flexflow-creating-workout', 'true');
              try {
                const workout = await routineService.saveWorkout({
                  name: data?.name || 'Nuevo Entrenamiento',
                  routine_id: navRoutineId,
                  duration_minutes: 0,
                  calories_burned: 0,
                  notes: 'Iniciado...',
                  completed_at: null
                });
                setDbWorkoutId(workout.id);
                localStorage.setItem('flexflow-active-db-id', workout.id);
                startWorkout(data?.name || 'Nuevo Entrenamiento');
              } finally {
                localStorage.removeItem('flexflow-creating-workout');
              }
            }
            setIsSessionReady(true);
          }
        }
      } else if (cachedExercisesStr) {
        // Restore from cache even if not active!
        const parsedExercises = JSON.parse(cachedExercisesStr);
        setExercises(parsedExercises);
        
        if (cachedRoutineStr) {
          setRoutine(JSON.parse(cachedRoutineStr));
        }
        // If it was already active in the store, just mark as session ready
        if (isActive) {
          setIsSessionReady(isContinuing || false);
        }
      } else if (cachedRoutineIdStr && isActive) {
        // If there is cached ID but no exercises list yet, reload details
        const data = await routineService.getRoutineById(cachedRoutineIdStr);
        setRoutine(data);
        
        const mappedExercises = data.routine_exercises.map((re: any) => ({
          id: re.id,
          exercise: re.exercise,
          sets: Array.from({ length: re.sets || 3 }).map((_, i) => ({
            id: `${re.id}-set-${i}`,
            weight: '',
            reps: re.reps?.toString() || '10',
            rir: 'RIR',
            completed: false
          }))
        }));
        setExercises(mappedExercises);
        localStorage.setItem('flexflow-active-exercises', JSON.stringify(mappedExercises));
        setIsSessionReady(isContinuing || false);
      } else {
        // No routine selection and no active workout, keep empty
        setExercises([]);
        setRoutine(null);
      }
    } catch (error) {
      console.error('Error loading workout data:', error);
    } finally {
      setLoading(false);
    }
  }

  const confirmOverride = async () => {
    if (!pendingRoutineId) return;
    setLoading(true);
    setShowOverrideModal(false);
    try {
      localStorage.removeItem('flexflow-active-exercises');
      localStorage.removeItem('flexflow-active-routine');
      localStorage.removeItem('flexflow-active-routine-id');
      
      const data = await routineService.getRoutineById(pendingRoutineId);
      setRoutine(data);
      localStorage.setItem('flexflow-active-routine-id', pendingRoutineId);
      localStorage.setItem('flexflow-active-routine', JSON.stringify(data));
      
      const mappedExercises = data.routine_exercises.map((re: any) => ({
        id: re.id,
        exercise: re.exercise,
        sets: Array.from({ length: re.sets || 3 }).map((_, i) => ({
          id: `${re.id}-set-${i}`,
          weight: '',
          reps: re.reps?.toString() || '10',
          rir: 'RIR',
          completed: false
        }))
      }));
      setExercises(mappedExercises);
      localStorage.setItem('flexflow-active-exercises', JSON.stringify(mappedExercises));
      
      // Force start state
      startWorkout(data?.name || 'Nuevo Entrenamiento');
      setPendingRoutineId(null);
    } catch (error) {
      console.error('Error overriding active workout:', error);
    } finally {
      setLoading(false);
    }
  };

  const cancelOverride = () => {
    setShowOverrideModal(false);
    setPendingRoutineId(null);
  };

  const discardPendingAndStartFresh = () => {
    localStorage.removeItem('flexflow-active-exercises');
    localStorage.removeItem('flexflow-active-routine');
    localStorage.removeItem('flexflow-active-routine-id');
    finishWorkout();
    // Refresh components
    setExercises([]);
    setRoutine(null);
  };

  const resumeCachedUnfinishedWorkout = () => {
    const cachedExercisesStr = localStorage.getItem('flexflow-active-exercises');
    const cachedRoutineStr = localStorage.getItem('flexflow-active-routine');
    if (cachedExercisesStr) {
      try {
        setExercises(JSON.parse(cachedExercisesStr));
        if (cachedRoutineStr) {
          const r = JSON.parse(cachedRoutineStr);
          setRoutine(r);
          startWorkout(r.name || 'Nuevo Entrenamiento');
        } else {
          startWorkout('Nuevo Entrenamiento');
        }
        setIsSessionReady(true);
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleStartContinue = () => {
    if (!isActive) {
      resumeCachedUnfinishedWorkout();
    } else {
      const nextPaused = !isPaused;
      setIsPaused(nextPaused);
      
      // Persist pause state locally
      localStorage.setItem('flexflow-work-paused', nextPaused.toString());
      
      // Immediate sync when toggling pause
      syncToDB(exercises, nextPaused);
    }
  };

  // Sync exercises state to DB for real-time coaching - DEBOUNCED
  const syncToDB = async (exercisesData: RoutineExerciseWithSets[], paused: boolean) => {
    if (!dbWorkoutId || !supabase) return;
    
    try {
      const statusTag = paused ? '[PAUSADO] ' : '[ACTIVO] ';
      const summaryNotes = exercisesData.map(ex => {
        const setsDetails = ex.sets.map((s, idx) => {
          const w = s.weight ? `${s.weight}kg` : '0kg';
          const r = s.reps ? `${s.reps} reps` : '0 reps';
          const rirText = s.rir && s.rir !== 'RIR' ? ` (RIR: ${s.rir})` : '';
          const completedTag = s.completed ? '[✅]' : '[⏳]';
          return `S${idx + 1}:${completedTag}${w}x${r}${rirText}`;
        }).join(', ');
        return `${ex.exercise.name} {${setsDetails}}`;
      }).join(' | ');

      await routineService.updateWorkout(dbWorkoutId, {
        notes: statusTag + summaryNotes
      });
    } catch (e) {
      console.error('Error syncing progress to DB:', e);
    }
  };

  useEffect(() => {
    if (isActive && exercises.length > 0) {
      localStorage.setItem('flexflow-active-exercises', JSON.stringify(exercises));
      
      const timeoutId = setTimeout(() => {
        syncToDB(exercises, isPaused);
      }, 2000); // Debounce database sync by 2 seconds

      return () => clearTimeout(timeoutId);
    }
  }, [exercises, isActive, isPaused]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    const handleVisibilityChange = () => {
      if (document.hidden) {
        clearInterval(interval);
      }
    };

    if (isActive && isSessionReady && !showCancelModal && !isPaused) {
      document.addEventListener('visibilitychange', handleVisibilityChange);
      interval = setInterval(() => {
        if (!document.hidden) {
          incrementElapsed();
        }
      }, 1000);
    }
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isActive, isSessionReady, showCancelModal, isPaused, incrementElapsed]);

  // Prevent device screen from dimming/sleeping during active workout
  useEffect(() => {
    let wakeLock: any = null;

    async function requestWakeLock() {
      if ('wakeLock' in navigator) {
        try {
          wakeLock = await (navigator as any).wakeLock.request('screen');
          console.log('Screen Wake Lock acquired successfully');
        } catch (err: any) {
          console.warn(`Screen Wake Lock request failed: ${err.name}, ${err.message}`);
        }
      }
    }

    if (isActive && isSessionReady && !isPaused) {
      requestWakeLock();
    }

    const handleVisibility = () => {
      if (wakeLock !== null && document.visibilityState === 'visible' && isActive && isSessionReady && !isPaused) {
        requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (wakeLock) {
        wakeLock.release().then(() => {
          wakeLock = null;
          console.log('Screen Wake Lock released');
        }).catch((err: any) => {
          console.error('Error releasing screen wake lock:', err);
        });
      }
    };
  }, [isActive, isSessionReady, isPaused]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (activeTimerSet && restTimeLeft > 0 && !isPaused) {
      timer = setInterval(() => {
        setRestTimeLeft((prev) => {
          const next = prev - 1;
          if (next === 0) {
            handleCompleteSet(activeTimerSet.exId, activeTimerSet.setId);
            setActiveTimerSet(null);
            playSound();
            triggerVibration();
          }
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [activeTimerSet, restTimeLeft, isPaused]);

  const [selectedExerciseInfo, setSelectedExerciseInfo] = useState<Exercise | null>(null);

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

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleUpdateSet = (exId: string, setId: string, updates: Partial<WorkoutSet>) => {
    setExercises(exercises.map(ex => {
      if (ex.id === exId) {
        return {
          ...ex,
          sets: ex.sets.map(s => s.id === setId ? { ...s, ...updates } : s)
        };
      }
      return ex;
    }));
  };

  const handleCompleteSet = (exId: string, setId: string) => {
    setExercises(exercises.map(ex => {
      if (ex.id === exId) {
        return {
          ...ex,
          sets: ex.sets.map(s => s.id === setId ? { ...s, completed: true } : s)
        };
      }
      return ex;
    }));
  };

  const handleAddSet = (exId: string) => {
    setExercises(exercises.map(ex => {
      if (ex.id === exId) {
        return {
          ...ex,
          sets: [...ex.sets, {
            id: `${exId}-set-${ex.sets.length}`,
            weight: '',
            reps: '10',
            rir: 'RIR',
            completed: false
          }]
        };
      }
      return ex;
    }));
  };

  const handleCancel = () => {
    setShowCancelModal(true);
  };

  const confirmCancel = async () => {
    // Immediate UI feedback
    setShowCancelModal(false);
    
    const targetDbWorkoutId = dbWorkoutId;
    
    // Clear everything locally
    localStorage.removeItem('flexflow-active-exercises');
    localStorage.removeItem('flexflow-active-routine');
    localStorage.removeItem('flexflow-active-routine-id');
    localStorage.removeItem('flexflow-active-db-id');
    localStorage.removeItem('flexflow-creating-workout');
    localStorage.removeItem('flexflow-work-paused');
    
    finishWorkout();
    navigate('/mobile');
    
    // Delete database record in the background without blocking the UI thread
    if (targetDbWorkoutId) {
      try {
        await routineService.deleteWorkout(targetDbWorkoutId);
      } catch (e) {
        console.error('Error deleting cancelled workout in background:', e);
      }
    }
  };

  const handleFinish = async () => {
    try {
      const { profile } = useAuthStore.getState();
      if (!profile?.id) throw new Error('Usuario no autenticado');

      const completedExercises = exercises.map(ex => ({
        ...ex,
        sets: ex.sets.filter(s => s.completed)
      })).filter(ex => ex.sets.length > 0);

      const totalCompletedSets = completedExercises.reduce((acc, ex) => acc + ex.sets.length, 0);

      if (totalCompletedSets === 0) {
        alert('No has completado ninguna serie de ejercicios. Por favor, marca al menos una serie como completada (con el chulo) antes de finalizar.');
        return;
      }

      const durationMinutes = totalCompletedSets;
      const calories_burned = durationMinutes * 7;

      const summaryNotes = completedExercises.map(ex => {
        const setsDetails = ex.sets.map((s, idx) => {
          const w = s.weight ? `${s.weight}kg` : '0kg';
          const r = s.reps ? `${s.reps} reps` : '0 reps';
          const rirText = s.rir && s.rir !== 'RIR' ? ` (RIR: ${s.rir})` : '';
          return `S${idx + 1}:${w}x${r}${rirText}`;
        }).join(', ');
        return `${ex.exercise.name} [${setsDetails}]`;
      }).join(' | ');

      const finalRoutineId = (routine?.id === 'custom' || routineId === 'custom') 
        ? undefined 
        : (routine?.id || routineId || undefined);

      // 1. Force finish EVERY active session for this user to avoid ghosts
      await routineService.finishAllActiveSessions(profile.id);

      // 2. Insert/Update the workout session with final data (ensuring it's marked as completed)
      if (dbWorkoutId) {
        await routineService.updateWorkout(dbWorkoutId, {
          name: routine?.name || 'Entrenamiento',
          routine_id: finalRoutineId,
          duration_minutes: durationMinutes,
          calories_burned: calories_burned,
          notes: summaryNotes,
          completed_at: new Date().toISOString()
        });
      } else {
         // If for some reason we didn't have a dbWorkoutId, we save it as a new record now
         await routineService.saveWorkout({
            name: routine?.name || 'Entrenamiento',
            routine_id: finalRoutineId,
            duration_minutes: durationMinutes,
            calories_burned: calories_burned,
            notes: summaryNotes,
            completed_at: new Date().toISOString()
         });
      }
      
      console.log('Entreno finalizado correctamente');
    } catch (error) {
      console.error('Error al finalizar entreno:', error);
    } finally {
      localStorage.removeItem('flexflow-active-exercises');
      localStorage.removeItem('flexflow-active-routine');
      localStorage.removeItem('flexflow-active-routine-id');
      localStorage.removeItem('flexflow-active-db-id');
      localStorage.removeItem('flexflow-work-paused');
      finishWorkout();
      navigate('/mobile');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center animate-pulse">
        <div className="font-black uppercase tracking-[0.5em] italic" style={{ color: settings?.primary_color || '#6366f1' }}>Cargando Entrenamiento...</div>
      </div>
    );
  }

  if (exercises.length === 0) {
    return (
      <div className="min-h-screen bg-[#0A0A0F] text-white flex flex-col justify-between pb-12">
        <header className="px-6 py-8 flex items-center justify-between sticky top-0 bg-[#0A0A0F]/80 backdrop-blur-xl z-30">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-all" 
                 onClick={() => navigate('/mobile')}
                 style={{ backgroundColor: `${settings?.primary_color || '#6366f1'}1A` }}>
              <ChevronLeft className="w-5 h-5" style={{ color: settings?.primary_color || '#6366f1' }} />
            </div>
            <h1 className="text-2xl font-black italic uppercase tracking-tighter">Entrenar</h1>
          </div>
        </header>

        <main className="px-6 flex-1 flex flex-col items-center justify-center max-w-sm mx-auto space-y-10 text-center">
          <div className="w-24 h-24 bg-zinc-900/50 border border-zinc-900 rounded-[2rem] flex items-center justify-center shadow-2xl">
            <Dumbbell className="w-10 h-10 text-zinc-700" />
          </div>
          <div className="space-y-4">
            <h2 className="text-3xl font-black uppercase text-white italic tracking-tighter">Sin Entrenamiento Activo</h2>
            <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest leading-relaxed">
              No tienes ningún entrenamiento en curso en este momento. Selecciona una rutina para empezar a registrar series.
            </p>
          </div>
          <div className="flex flex-col gap-3 w-full pt-4">
            <button 
              onClick={() => navigate('/mobile/library')}
              style={{ backgroundColor: settings?.primary_color || '#6366f1' }}
              className="w-full font-black py-5 rounded-3xl text-xs uppercase tracking-widest hover:brightness-110 active:scale-95 transition-all text-white cursor-pointer shadow-lg"
            >
              Ver Mis Rutinas
            </button>
            <button 
              onClick={() => navigate('/mobile')}
              className="w-full bg-[#151520]/65 border border-white/5 text-zinc-400 hover:text-white font-black py-5 rounded-3xl text-[10px] uppercase tracking-widest transition-all cursor-pointer hover:bg-[#151520]"
            >
              Volver al Inicio
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white pb-40">
      <header className="px-6 py-8 flex items-center justify-between sticky top-0 bg-[#0A0A0F]/80 backdrop-blur-xl z-30">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/mobile')}
            className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-all" 
            style={{ backgroundColor: `${settings?.primary_color || '#6366f1'}1A` }}
          >
            <ChevronLeft className="w-5 h-5" style={{ color: settings?.primary_color || '#6366f1' }} />
          </button>
          <h1 className="text-2xl font-black italic uppercase tracking-tighter">Entrenar</h1>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => {
              const nextPaused = !isPaused;
              setIsPaused(nextPaused);
              localStorage.setItem('flexflow-work-paused', nextPaused.toString());
              syncToDB(exercises, nextPaused);
            }}
            className={`px-4 py-2 rounded-full border flex items-center gap-2 transition-all ${isPaused ? 'bg-amber-500/20 border-amber-500/50' : ''}`}
            style={{ 
              backgroundColor: isPaused ? undefined : `${settings?.primary_color || '#6366f1'}1A`, 
              borderColor: isPaused ? undefined : `${settings?.primary_color || '#6366f1'}33` 
            }}
          >
            {isPaused ? <Play className="w-3 h-3 fill-amber-500 text-amber-500" /> : <div className="flex gap-0.5"><div className="w-1 h-3 rounded-full" style={{ backgroundColor: settings?.primary_color || '#6366f1' }}/><div className="w-1 h-3 rounded-full" style={{ backgroundColor: settings?.primary_color || '#6366f1' }}/></div>}
            <span className={`text-[10px] font-black uppercase tracking-widest ${isPaused ? 'text-amber-500' : ''}`} style={isPaused ? {} : { color: settings?.primary_color || '#6366f1' }}>
              {isPaused ? 'Pausado' : 'Activo'}
            </span>
          </button>
          <div className="px-4 py-2 rounded-full border flex items-center gap-2" style={{ backgroundColor: `${settings?.primary_color || '#6366f1'}1A`, borderColor: `${settings?.primary_color || '#6366f1'}33` }}>
            <Timer className={`w-3.5 h-3.5 ${isPaused ? 'text-zinc-500' : ''}`} style={isPaused ? {} : { color: settings?.primary_color || '#6366f1' }} />
            <span className={`text-[10px] font-black uppercase tracking-widest font-mono ${isPaused ? 'text-zinc-500' : ''}`} style={isPaused ? {} : { color: settings?.primary_color || '#6366f1' }}>
              {formatTime(elapsedSeconds)}
            </span>
          </div>
        </div>
      </header>

      <main className="px-6 space-y-12">
        <div className="space-y-2">
          <h2 className="text-4xl font-black text-white italic uppercase tracking-tighter">{routine?.name || 'Entrenamiento'}</h2>
        </div>

        {/* Info Banner */}
        <div className="bg-[#151520] border border-white/5 rounded-3xl p-6 relative overflow-hidden group">
          <div className="flex gap-4">
            <span className="text-xl">💡</span>
            <div className="space-y-1">
              <h4 className="text-[11px] font-black uppercase tracking-widest" style={{ color: settings?.primary_color || '#6366f1' }}>Guía de Entrenamiento</h4>
              <p className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest">
                <span className="text-white">Peso:</span> Carga en kilogramos (ej: 20kg)<br />
                <span className="text-white">Reps:</span> Repeticiones completas (ej: 12)<br />
                <span className="text-white">RIR:</span> Reps in Reserve (0=fallo, 1=1 rep reservada)
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-16">
          {exercises.map((ex, exIdx) => {
            const isFinished = ex.sets.length > 0 && ex.sets.every(s => s.completed);
            
            return (
              <section key={ex.id || `active-ex-${exIdx}`} className="space-y-8">
                <div className="bg-[#151520]/50 border border-white/5 rounded-[2.5rem] p-8 space-y-8 relative overflow-hidden">
                  <div className="flex justify-center mb-4 w-full">
                    <div className="w-full h-96 bg-zinc-950 rounded-3xl overflow-hidden border border-white/10 flex items-center justify-center relative shadow-2xl">
                      {ex.exercise.video_url ? (
                        getEmbedUrl(ex.exercise.video_url) ? (
                          <iframe 
                            src={`${getEmbedUrl(ex.exercise.video_url)}?autoplay=1&mute=1&loop=1&playlist=${getEmbedUrl(ex.exercise.video_url)?.split('/').pop()?.split('?')[0]}&controls=0`}
                            className="w-full h-full object-contain scale-110"
                            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                            style={{ border: 'none' }}
                          />
                        ) : (
                          <video 
                            src={ex.exercise.video_url} 
                            className="w-full h-full object-contain"
                            autoPlay 
                            loop 
                            muted 
                            playsInline 
                          />
                        )
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <img 
                            src={getSafeExerciseImage(ex.exercise.image_url, ex.exercise.name, ex.exercise.category)} 
                            alt={ex.exercise.name} 
                            className="w-full h-full object-contain"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=200&auto=format&fit=crop';
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="bg-red-500/10 text-red-400 text-[8px] font-black uppercase px-3 py-1 rounded-full border border-red-500/20">
                        {ex.exercise.category}
                      </span>
                      <h3 className="text-xl font-black uppercase italic tracking-tight text-white">{ex.exercise.name}</h3>
                    </div>
                    <div className="flex items-center gap-4">
                      <button 
                        onClick={() => setSelectedExerciseInfo(ex.exercise)}
                        className="text-[9px] font-black uppercase tracking-widest text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1.5"
                      >
                        <Info className="w-3.5 h-3.5" />
                        Ver Técnica
                      </button>
                      <div className="flex items-center gap-2 text-zinc-500">
                        <Timer className="w-4 h-4" />
                        <span className="text-[10px] font-black uppercase tracking-widest">60s</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {ex.sets.map((set, idx) => (
                      <div 
                        key={set.id || `active-set-${exIdx}-${idx}`}
                        className={`bg-[#0A0A0F] border rounded-3xl p-5 transition-all ${
                          set.completed ? 'ring-1 shadow-lg' : 'border-white/5'
                        }`}
                        style={set.completed ? { 
                          borderColor: settings?.primary_color || '#6366f1',
                          backgroundColor: `${settings?.primary_color || '#6366f1'}0D`,
                          boxShadow: `0 0 30px ${settings?.primary_color || '#6366f1'}1A`
                        } : {}}
                      >
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3 select-none text-left bg-transparent">
                            <span className="text-xs font-black italic text-zinc-500">Set {idx + 1}</span>
                            <div 
                              title="Se completa automáticamente al finalizar el temporizador"
                              className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors ${
                                set.completed ? 'bg-emerald-500 border-emerald-500' : 'border-zinc-850 bg-zinc-950/50'
                              }`}
                            >
                              {set.completed && <Check className="w-2.5 h-2.5 text-white stroke-[4]" />}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <button 
                              disabled={!set.weight || set.weight === '0'}
                              onClick={() => {
                                if (!set.weight || set.weight === '0') {
                                  setShowWeightError(set.id);
                                  setTimeout(() => setShowWeightError(null), 2000);
                                  return;
                                }
                                setRestTimeLeft(60);
                                setActiveTimerSet({ exerciseName: ex.exercise.name, setId: set.id, exId: ex.id, reps: set.reps });
                              }}
                              className={`text-white px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center gap-2 transition-all ${(!set.weight || set.weight === '0') ? 'opacity-50 grayscale cursor-not-allowed' : ''}`}
                              style={(!set.weight || set.weight === '0') ? {} : { backgroundColor: settings?.primary_color || '#6366f1' }}
                            >
                              <Play className="w-3 h-3 fill-current" />
                              {showWeightError === set.id ? 'Falta Peso' : 'Iniciar'}
                            </button>
                            <button 
                              onClick={() => {
                                setExercises(exercises.map(e => {
                                  if (e.id === ex.id) {
                                    return { ...e, sets: e.sets.filter(s => s.id !== set.id) };
                                  }
                                  return e;
                                }));
                              }}
                              className="p-2 bg-red-500/10 text-red-500 rounded-xl"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="flex gap-2">
                           <div className="flex-1 space-y-1">
                             <span className="text-[7px] font-black uppercase text-zinc-600 ml-1">Peso (kg)</span>
                             <input 
                              type="text" 
                              placeholder="0"
                              value={set.weight}
                              onChange={(e) => handleUpdateSet(ex.id, set.id, { weight: e.target.value })}
                              className="w-full bg-[#151520] border border-white/5 rounded-xl py-3 text-center text-sm font-black italic outline-none transition-all focus:border-opacity-50"
                              style={{ caretColor: settings?.primary_color || '#6366f1' }}
                             />
                           </div>
                           <div className="flex-1 space-y-1">
                              <span className="text-[7px] font-black uppercase text-zinc-600 ml-1">Reps</span>
                              <input 
                                type="text" 
                                placeholder="0"
                                value={set.reps}
                                onChange={(e) => handleUpdateSet(ex.id, set.id, { reps: e.target.value })}
                                className="w-full bg-[#151520] border border-white/5 rounded-xl py-3 text-center text-sm font-black italic outline-none transition-all focus:border-opacity-50"
                                style={{ caretColor: settings?.primary_color || '#6366f1' }}
                              />
                           </div>
                           <div className="flex-1 space-y-1">
                              <span className="text-[7px] font-black uppercase text-zinc-600 ml-1">RIR</span>
                              <input 
                                type="text" 
                                placeholder="0"
                                value={set.rir}
                                onChange={(e) => handleUpdateSet(ex.id, set.id, { rir: e.target.value })}
                                className="w-full bg-[#151520] border border-white/5 rounded-xl py-3 text-center text-sm font-black italic outline-none transition-all focus:border-opacity-50"
                                style={{ caretColor: settings?.primary_color || '#6366f1' }}
                              />
                           </div>
                        </div>
                      </div>
                    ))}

                    <button 
                      onClick={() => handleAddSet(ex.id)}
                      className="w-full py-4 border border-dashed border-zinc-800 rounded-3xl text-[9px] font-black text-zinc-600 uppercase tracking-[0.3em] hover:border-zinc-700 transition-all"
                    >
                      + Agregar Serie
                    </button>
                  </div>

                  {isFinished && (
                    <div className="absolute top-4 right-4 animate-bounce">
                      <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/30">
                        <Check className="w-5 h-5 text-white" />
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 pb-12 sm:grid-cols-3">
          <button 
            onClick={handleCancel}
            className="bg-[#151520] border border-white/5 p-8 rounded-[2.5rem] flex flex-col items-center gap-4 group hover:bg-red-500/5 transition-all"
          >
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center group-hover:bg-red-500/20 transition-all">
              <X className="w-8 h-8 text-red-500" />
            </div>
            <span className="text-sm font-black uppercase text-white italic">Cancelar</span>
          </button>

          <button 
            onClick={handleStartContinue}
            className={`p-8 rounded-[2.5rem] flex flex-col items-center gap-4 group transition-all shadow-2xl ${
              !isActive || isPaused ? 'bg-amber-500 shadow-amber-500/20' : 'bg-[#151520] border border-white/5'
            }`}
          >
            <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
              !isActive || isPaused ? 'bg-black/10 group-hover:bg-black/20' : 'bg-white/5 group-hover:bg-amber-500/20'
            }`}>
              {!isActive || isPaused ? <Play className="w-8 h-8 text-black fill-black" /> : <div className="flex gap-1.5"><div className="w-1.5 h-8 bg-amber-500 rounded-full" /><div className="w-1.5 h-8 bg-amber-500 rounded-full" /></div>}
            </div>
            <span className={`text-sm font-black uppercase italic ${!isActive || isPaused ? 'text-black' : 'text-white'}`}>
              {!isActive || isPaused ? 'Continuar' : 'Pausar'}
            </span>
          </button>

          <button 
            onClick={handleFinish}
            className="bg-[#151520] border border-white/5 p-8 rounded-[2.5rem] flex flex-col items-center gap-4 group hover:bg-emerald-500/5 transition-all"
          >
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center group-hover:bg-emerald-500/20 transition-all">
              <Check className="w-8 h-8 text-emerald-400" />
            </div>
            <span className="text-sm font-black uppercase text-white italic">Finalizar</span>
          </button>
        </div>
      </main>

      {/* Timer Modal */}
      <AnimatePresence>
        {activeTimerSet && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-black/95 backdrop-blur-xl">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm space-y-12 text-center"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-3 text-zinc-500">
                  <span className="text-lg">🕒</span>
                  <h4 className="text-xs font-black uppercase tracking-widest">Temporizador de Serie</h4>
                </div>
                <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter">{activeTimerSet.exerciseName}</h3>
                <div className="flex items-center justify-center gap-4">
                   <span className="font-bold uppercase tracking-widest text-xs" style={{ color: settings?.primary_color || '#6366f1' }}>{activeTimerSet.reps} Repeticiones</span>
                   <span className="w-1 h-1 bg-zinc-800 rounded-full" />
                   <span className="text-zinc-500 font-bold uppercase tracking-widest text-xs">Set 1</span>
                </div>
              </div>

              <div className="relative w-64 h-64 mx-auto flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="128" cy="128" r="120" className="stroke-zinc-900 stroke-[4] fill-none" />
                  <motion.circle 
                    cx="128" cy="128" r="120" 
                    className="stroke-[4] fill-none" 
                    stroke={settings?.primary_color || '#6366f1'}
                    strokeDasharray="753.6"
                    animate={{ strokeDashoffset: 753.6 * (1 - restTimeLeft / 60) }}
                    transition={{ duration: 1, ease: "linear" }}
                    strokeLinecap="round" 
                  />
                </svg>
                <div className="absolute text-center">
                   <span className="text-5xl font-black italic tracking-tighter tabular-nums block" style={{ color: settings?.primary_color || '#6366f1' }}>
                     00:{restTimeLeft.toString().padStart(2, '0')}
                   </span>
                   <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 block mt-1">
                     {60 - restTimeLeft < 30 ? `Activo: ${60 - restTimeLeft}s` : 'Listo para finalizar'}
                   </span>
                </div>
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={() => setIsPaused(!isPaused)}
                  className="flex-1 bg-white/5 border border-white/10 py-5 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white italic flex items-center justify-center gap-2"
                >
                  {isPaused ? <Play className="w-4 h-4 fill-current" /> : <div className="flex gap-1"><div className="w-1 h-4 bg-white"/><div className="w-1 h-4 bg-white"/></div>}
                  {isPaused ? 'Continuar' : 'Pausar'}
                </button>
                {60 - restTimeLeft < 30 ? (
                  <button 
                     disabled
                     type="button"
                     className="flex-1 bg-zinc-900/40 border border-white/5 py-4 rounded-2xl text-[8px] font-black uppercase tracking-wider text-zinc-500 italic flex flex-col items-center justify-center cursor-not-allowed opacity-60"
                  >
                    <span className="flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 text-zinc-650" />
                      Detener
                    </span>
                    <span className="text-[7.5px] font-bold text-zinc-600 tracking-normal normal-case pt-0.5">
                      Mínimo de 30s ({30 - (60 - restTimeLeft)}s rest.)
                    </span>
                  </button>
                ) : (
                  <button 
                     onClick={() => {
                       handleCompleteSet(activeTimerSet.exId, activeTimerSet.setId);
                       setActiveTimerSet(null);
                     }}
                     className="flex-1 bg-white/5 border border-white/10 py-5 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white italic flex items-center justify-center gap-2 hover:bg-emerald-500/10 hover:border-emerald-500/30 hover:text-emerald-400 transition-colors"
                  >
                    <Check className="w-4 h-4 text-emerald-400" />
                    Detener
                  </button>
                )}
              </div>

              <button 
                onClick={() => setActiveTimerSet(null)}
                className="w-full py-6 text-[10px] font-black uppercase tracking-[0.3em] text-zinc-600 border-t border-white/5"
              >
                Cerrar
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Confirm Override Routine Modal */}
      <AnimatePresence>
        {showOverrideModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-black/95 backdrop-blur-xl">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm space-y-10 text-center"
            >
              <div className="space-y-4">
                <div className="w-20 h-20 bg-amber-500/10 border border-amber-500/20 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl animate-pulse">
                  <Play className="w-10 h-10 text-amber-500 fill-amber-500" />
                </div>
                <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter">Entrenamiento Activo</h3>
                <p className="text-zinc-400 text-xs font-bold leading-relaxed px-2">
                  Tienes una sesión de entrenamiento activa de {routine?.name ? `"${routine.name}"` : 'otra rutina'}. ¿Qué deseas hacer con ella?
                </p>
              </div>

              <div className="flex flex-col gap-3 w-full pt-4">
                <button 
                  onClick={cancelOverride}
                  className="w-full bg-amber-500 text-black font-black py-5 rounded-3xl text-sm uppercase tracking-widest hover:bg-amber-400 active:scale-95 transition-all cursor-pointer shadow-lg shadow-amber-500/20"
                >
                  Continuar Entrenamiento Activo
                </button>
                <button 
                  onClick={confirmOverride}
                  className="w-full bg-[#151520] border border-red-500/25 text-red-500 font-bold py-5 rounded-3xl text-[10px] uppercase tracking-widest hover:bg-red-500/10 transition-all cursor-pointer"
                >
                  Descartar el actual e Iniciar Nuevo
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Cancel Workout Confirmation Modal */}
      <AnimatePresence>
        {showCancelModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-black/95 backdrop-blur-xl">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm space-y-10 text-center"
            >
              <div className="space-y-4">
                <div className="w-20 h-20 bg-red-500/10 border border-red-500/20 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl">
                  <X className="w-10 h-10 text-red-500" />
                </div>
                <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter">¿Cancelar?</h3>
                <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest leading-relaxed">
                  ¿Estás seguro de que deseas cancelar el entrenamiento? Se perderán todos los datos registrados de esta sesión que no hayas guardado.
                </p>
              </div>

              <div className="flex flex-col gap-3 w-full pt-4">
                <button 
                  onClick={confirmCancel}
                  className="w-full bg-red-500 font-black py-5 rounded-3xl text-sm uppercase tracking-widest hover:bg-red-600 active:scale-95 transition-all text-white cursor-pointer shadow-lg"
                >
                  Sí, Cancelar Entrenamiento
                </button>
                <button 
                  onClick={() => setShowCancelModal(false)}
                  className="w-full bg-[#151520]/65 border border-white/5 text-zinc-400 hover:text-white font-black py-5 rounded-3xl text-[10px] uppercase tracking-widest transition-all cursor-pointer"
                >
                  Continuar Entrenando
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Exercise Info Modal */}
      <AnimatePresence>
        {selectedExerciseInfo && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedExerciseInfo(null)}
              className="absolute inset-0 bg-black/95 backdrop-blur-2xl"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-[#0A0A0F] border border-white/10 rounded-[3rem] overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
            >
              <button 
                onClick={() => setSelectedExerciseInfo(null)}
                className="absolute top-6 right-6 w-10 h-10 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white z-10 border border-white/10"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="overflow-y-auto no-scrollbar">
                <div className="h-80 bg-zinc-900 relative overflow-hidden">
                  {selectedExerciseInfo.video_url ? (
                    getEmbedUrl(selectedExerciseInfo.video_url) ? (
                      <iframe 
                        src={`${getEmbedUrl(selectedExerciseInfo.video_url)}?autoplay=1&mute=1&loop=1&playlist=${getEmbedUrl(selectedExerciseInfo.video_url)?.split('/').pop()?.split('?')[0]}&controls=0`}
                        className="w-full h-full object-contain scale-110 opacity-65"
                        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                        style={{ border: 'none' }}
                      />
                    ) : (
                      <video 
                        src={selectedExerciseInfo.video_url} 
                        className="w-full h-full object-contain opacity-65"
                        autoPlay 
                        loop 
                        muted 
                        playsInline 
                      />
                    )
                  ) : (
                    <img 
                      src={getSafeExerciseImage(selectedExerciseInfo.image_url, selectedExerciseInfo.name, selectedExerciseInfo.category)} 
                      alt={selectedExerciseInfo.name} 
                      className="w-full h-full object-contain opacity-60"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=200&auto=format&fit=crop';
                      }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0F] to-transparent" />
                </div>

                <div className="p-8 space-y-8">
                  <div className="space-y-3 text-center">
                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400 bg-indigo-500/10 px-4 py-1.5 rounded-full border border-indigo-500/20 inline-block">
                      {selectedExerciseInfo.category}
                    </span>
                    <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter leading-none">{selectedExerciseInfo.name}</h2>
                  </div>

                  {selectedExerciseInfo.description && (
                    <div className="space-y-3 bg-[#151520] p-6 rounded-3xl border border-white/5">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Puntos Clave</h4>
                      <p className="text-zinc-300 text-xs leading-relaxed font-semibold italic">
                        {selectedExerciseInfo.description}
                      </p>
                    </div>
                  )}

                  {selectedExerciseInfo.video_url && getEmbedUrl(selectedExerciseInfo.video_url) && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <Play className="w-3 h-3 text-indigo-400 fill-indigo-400" />
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Video Tutorial</h4>
                      </div>
                      <div className="aspect-video rounded-[2rem] overflow-hidden border border-white/10 bg-zinc-950 relative">
                        <iframe 
                          src={getEmbedUrl(selectedExerciseInfo.video_url)!} 
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                          allowFullScreen
                        />
                      </div>
                    </div>
                  )}

                  <div className="pt-2">
                    <button 
                      onClick={() => setSelectedExerciseInfo(null)}
                      className="w-full py-5 bg-zinc-900 text-white font-black uppercase text-[10px] tracking-widest rounded-2xl transition-all border border-white/5 active:scale-95"
                    >
                      Continuar Entrenando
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
