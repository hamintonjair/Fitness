import { useEffect, useState } from 'react';
import { routineService, Routine } from '../../services/routineService';
import { settingsService } from '../../services/settingsService';
import { adminService } from '../../services/adminService';
import { birthdayService } from '../../services/birthdayService';
import { useAuthStore } from '../../store/useAuthStore';
import { useWorkoutStore } from '../../store/useWorkoutStore';
import { Play, Dumbbell, Calendar, ChevronRight, Zap, Target, TrendingUp, LogOut, Home, Search, User, Award, Bell, ShoppingBag, Clock, HelpCircle, Star, Cake } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';

export function WorkoutHome() {
  const navigate = useNavigate();
  const { profile, signOut } = useAuthStore();
  const { isActive } = useWorkoutStore();
  const activeRoutineId = localStorage.getItem('flexflow-active-routine-id');
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [coach, setCoach] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>(settingsService.getLocalSettings());
  const [stats, setStats] = useState({ totalHours: 0, totalKcal: 0, workoutsThisWeek: 0 });
  const [greetings, setGreetings] = useState<any[]>([]);

  useEffect(() => {
    const isAnyModalOpen = greetings.length > 0;
    const event = new CustomEvent('mobile-modal-state', {
      detail: { open: isAnyModalOpen }
    });
    window.dispatchEvent(event);
  }, [greetings]);

  useEffect(() => {
    if (profile?.id) {
      // Load local greetings immediately
      setGreetings(birthdayService.getGreetingsForUser(profile.id).filter(g => !g.confirmed));
      // Fetch and sync from Supabase database
      birthdayService.fetchAndSyncGreetingsForUser(profile.id).then((synced) => {
        setGreetings(synced.filter(g => !g.confirmed));
      }).catch(err => {
        console.error('Error fetching synced greetings:', err);
      });
    }
  }, [profile]);

  useEffect(() => {
    const handleGreetings = () => {
      if (profile?.id) {
        setGreetings(birthdayService.getGreetingsForUser(profile.id).filter(g => !g.confirmed));
      }
    };
    window.addEventListener('flexflow-greetings-changed', handleGreetings);
    return () => window.removeEventListener('flexflow-greetings-changed', handleGreetings);
  }, [profile]);

  useEffect(() => {
    async function loadData() {
      try {
        const [myRoutines, coachRoutines, sData, hResponse, coachData] = await Promise.all([
          routineService.getRoutines().catch(err => {
            console.error('Error loading my routines in WorkoutHome:', err);
            return [];
          }),
          profile?.coach_id 
            ? routineService.getRoutinesByCoach(profile.coach_id).catch(err => {
                console.error('Error loading coach routines in WorkoutHome:', err);
                return [];
              }) 
            : Promise.resolve([]),
          settingsService.getSettings().catch(err => {
            console.error('Error loading settings in WorkoutHome:', err);
            return settingsService.getLocalSettings();
          }),
          routineService.getWorkoutHistory().catch(err => {
            console.error('Error loading history in WorkoutHome:', err);
            return { data: [], count: 0 };
          }),
          profile?.coach_id 
            ? adminService.getProfile(profile.coach_id).catch(err => {
                console.error('Error loading coach profile in WorkoutHome:', err);
                return null;
              }) 
            : Promise.resolve(null)
        ]);

        const hData = (hResponse as any).data || [];
        // Filtrar rutinas: Solo las que me pertenecen o las que me asignó mi coach
        const onlyMyOwn = (myRoutines || []).filter(r => 
          r.user_id === profile?.id && 
          (!r.coach_id || r.coach_id === profile?.id)
        );
        const assignedByCoach = (myRoutines || []).filter(r => 
          r.user_id === profile?.id && 
          !!r.coach_id && 
          r.coach_id !== profile?.id
        );
        
        const combinedBeforeSort = [...onlyMyOwn, ...assignedByCoach];
        coachRoutines.forEach(cr => {
          if (!combinedBeforeSort.some(r => r.id === cr.id)) {
            combinedBeforeSort.push(cr);
          }
        });

        // Ordenar según el orden personalizado guardado en la biblioteca
        let combined = combinedBeforeSort;
        if (profile?.id) {
          try {
            const savedOrder = localStorage.getItem(`flow-routine-order-${profile.id}`);
            if (savedOrder) {
              const orderedIds = JSON.parse(savedOrder);
              if (Array.isArray(orderedIds)) {
                const orderMap = new Map<string, number>();
                orderedIds.forEach((id, idx) => orderMap.set(id, idx));

                combined = [...combinedBeforeSort].sort((a, b) => {
                  const indexA = orderMap.has(a.id) ? orderMap.get(a.id)! : 9999;
                  const indexB = orderMap.has(b.id) ? orderMap.get(b.id)! : 9999;
                  if (indexA !== indexB) return indexA - indexB;
                  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                });
              }
            }
          } catch (e) {
            console.warn('Error reading routine order in WorkoutHome:', e);
          }
        }

        setRoutines(combined);
        setSettings(sData);
        setCoach(coachData);

        let workoutsThisWeekCount = 0;
        let totalHoursVal = 0;
        let totalKcalVal = 0;

        if (hData && hData.length > 0) {
          const totalMinutes = hData.reduce((acc, curr) => acc + (curr.duration_minutes || 0), 0);
          totalKcalVal = hData.reduce((acc, curr) => acc + (curr.calories_burned || 0), 0);
          totalHoursVal = Math.round((totalMinutes / 60) * 10) / 10;

          // Calcular entrenamientos de esta semana (Lunes a Domingo)
          const now = new Date();
          const currentDay = now.getDay();
          const distanceToMonday = currentDay === 0 ? 6 : currentDay - 1;
          const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - distanceToMonday);
          startOfWeek.setHours(0, 0, 0, 0);

          const thisWeekLogs = hData.filter(log => {
            if (!log.completed_at) return false;
            const logDate = new Date(log.completed_at);
            return logDate >= startOfWeek;
          });
          workoutsThisWeekCount = thisWeekLogs.length;
        }

        setStats({
          totalHours: totalHoursVal,
          totalKcal: totalKcalVal,
          workoutsThisWeek: workoutsThisWeekCount
        });
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
    
   const onSettingsChanged = (e: any) => setSettings(e.detail);
    window.addEventListener('app-settings-changed', onSettingsChanged);
    return () => window.removeEventListener('app-settings-changed', onSettingsChanged);
  }, []);

  const getExpirationStatus = () => {
    if (!profile?.subscription_end) return null;
    const end = new Date(profile.subscription_end);
    const now = new Date();
    const diffMs = end.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
    
    return {
      days: diffDays,
      hours: diffHours,
      show: diffHours > 0 && diffHours <= (settings?.alert_before_expiration_days ? settings.alert_before_expiration_days * 24 : 72)
    };
  };

  const expirationStatus = getExpirationStatus();
  const showExpirationAlert = 
    settings?.enable_in_app_notifications !== false && 
    expirationStatus !== null && 
    expirationStatus.show;

  const isWidgetEnabled = (id: string) => {
    if (!settings?.enabled_home_widgets) return true;
    return settings.enabled_home_widgets.includes(id);
  };

  const getRoutineDuration = (routine: any) => {
    const exercises = routine.routine_exercises || [];
    if (exercises.length === 0) return 0;

    let totalMinutes = 0;
    exercises.forEach((ex: any) => {
      const numSets = ex.sets || 3;
      // Cada serie: aprox 1 min de entrenamiento + 60s (1 min) de descanso/recuperación
      totalMinutes += numSets * 2;
      // Ajuste de hidratación y transición por ejercicio: 1.5 minutos
      totalMinutes += 1.5;
    });

    return Math.ceil(totalMinutes);
  };

  const weeklyGoal = 4;
  const weeklyProgressPercentage = Math.min(100, Math.round((stats.workoutsThisWeek / weeklyGoal) * 100));
  const strokeDashoffsetValue = 175.9 - (175.9 * weeklyProgressPercentage) / 100;

  const getWeeklyProgressMessage = () => {
    if (stats.workoutsThisWeek === 0) return '¡Empieza la semana con fuerza!';
    if (stats.workoutsThisWeek >= weeklyGoal) return '¡Objetivo semanal completo!';
    return `Completados: ${stats.workoutsThisWeek} de ${weeklyGoal} entrenamientos`;
  };

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white pb-40">
      {/* Expiration Alert */}
      <AnimatePresence>
        {showExpirationAlert && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
            style={{ backgroundColor: settings?.primary_color || '#6366f1' }}
          >
            <div className="px-6 py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Bell className="w-4 h-4 text-white" />
                <p className="text-[10px] font-black text-white uppercase tracking-wider">
                  {settings?.expiration_template
                    ? settings.expiration_template
                        .replace('{{nombre}}', profile?.full_name || 'Atleta')
                        .replace('{{dias}}', (expirationStatus?.hours !== undefined && expirationStatus.hours <= 48) ? `${expirationStatus.hours} horas` : `${expirationStatus?.days} días`)
                    : `Membresía por vencer: ${(expirationStatus?.hours !== undefined && expirationStatus.hours <= 48) ? `${expirationStatus.hours} horas` : `${expirationStatus?.days} días`}`}
                </p>
              </div>
              <Link to="/mobile/profile" className="bg-white/20 text-white text-[9px] font-black px-3 py-1.5 rounded-lg uppercase tracking-widest backdrop-blur-md">
                Renovar
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="px-6 pt-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full border border-white/10 bg-zinc-900/50 flex items-center justify-center">
            <User className="w-5 h-5 text-zinc-500" />
          </div>
          <div>
            <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">Hola, {profile?.full_name?.split(' ')[0] || 'Atleta'}</p>
            <p className="text-sm font-black italic uppercase tracking-tighter">¡A entrenar!</p>
          </div>
        </div>
        <button 
          onClick={() => navigate('/mobile/help')}
          className="w-10 h-10 rounded-full bg-zinc-900 border border-white/5 flex items-center justify-center hover:bg-white/5 transition-colors group"
        >
          <HelpCircle className="w-5 h-5 text-zinc-500 group-hover:text-lime-400 transition-colors" />
        </button>
      </div>

      {/* 🏛️ BANNER CORPORATIVO DIGITAL MÓVIL */}
      {settings?.banner_url && (
        <div className="px-6 pt-4">
          <div className="relative h-32 w-full rounded-[2rem] overflow-hidden border border-zinc-900 shadow-xl group">
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent z-10" />
            <img 
              src={settings.banner_url} 
              alt="Gym Corporate Banner" 
              className="w-full h-full object-cover filter brightness-[0.7] group-hover:scale-105 transition-transform duration-[2000ms]"
              referrerPolicy="no-referrer"
            />
            <div className="absolute bottom-4 left-4 right-4 z-20 flex items-center gap-3">
              {settings?.logo_url && (
                <div className="w-9 h-9 bg-zinc-950/95 rounded-xl p-1.5 border border-white/10 shadow-lg flex items-center justify-center shrink-0 backdrop-blur-md">
                  <img src={settings.logo_url} alt="Gym Logo" className="w-full h-full object-contain" />
                </div>
              )}
              <div>
                <h2 className="text-sm font-black text-white italic uppercase tracking-tight">{settings?.gym_name || 'FLEXFLOW PRO'}</h2>
                <p className="text-[8px] text-zinc-300 font-extrabold uppercase tracking-widest">{settings?.welcome_message || 'Tu templo de entrenamiento digital'}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Selector de Entrada para Entrenadores */}
      {((profile?.role as string) === 'coach' || (profile?.role as string) === 'admin') && (
        <div className="px-6 pt-6">
          <div 
            onClick={() => navigate('/mobile/coach')}
            className="bg-gradient-to-r from-[#00E5FF]/10 to-[#6366f1]/10 border border-[#00E5FF]/20 rounded-[2rem] p-5 flex items-center justify-between cursor-pointer hover:border-[#00E5FF]/40 transition-all select-none group"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-[#00E5FF]/15 text-[#00E5FF] rounded-2xl flex items-center justify-center text-lg font-bold">
                🏋️‍♂️
              </div>
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-white">Panel de Trabajo de Coach</h4>
                <p className="text-[10px] text-zinc-400 mt-1 font-semibold leading-normal">Gestiona alumnos, diseña rutinas y crea ejercicios desde tu cel.</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-zinc-500 group-hover:text-[#00E5FF] group-hover:translate-x-1 transition-all" />
          </div>
        </div>
      )}

      {/* 1. Weekly Progress Header */}
      {settings?.show_statistics_public !== false && isWidgetEnabled('progress') && (
        <div className="p-6 pt-12">
          <div className="bg-[#151520] backdrop-blur-xl border border-white/5 rounded-[2.5rem] p-6 flex items-center justify-between shadow-2xl">
            <div className="flex items-center gap-6">
              <div className="relative w-16 h-16 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="32" cy="32" r="28" className="stroke-zinc-900 stroke-[5] fill-none" />
                  <circle 
                    cx="32" cy="32" r="28" 
                    className="stroke-[5] fill-none" 
                    stroke={settings?.primary_color || '#6366f1'}
                    strokeDasharray="175.9" 
                    strokeDashoffset={strokeDashoffsetValue} 
                    strokeLinecap="round" 
                  />
                </svg>
                <span className="absolute text-sm font-black italic">{weeklyProgressPercentage}%</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-500">Progreso Semanal</p>
                <p className="text-sm font-bold text-zinc-200 mt-1">{getWeeklyProgressMessage()}</p>
              </div>
            </div>
            <ChevronRight className="w-6 h-6 text-zinc-800" />
          </div>
        </div>
      )}

      {/* 2. Main Hero Banner */}
      {isWidgetEnabled('workout') && (
        <div className="px-6">
          <div 
            className="relative rounded-[3rem] p-8 md:p-10 overflow-hidden shadow-2xl group transition-all active:scale-[0.98]"
            style={{ 
              backgroundColor: settings?.primary_color || '#6366f1',
              boxShadow: `0 30px 60px ${(settings?.primary_color || '#6366f1')}26`
            }}
          >
            <div className="relative z-10 space-y-8">
              <div className="space-y-3">
                <h2 className="text-4xl md:text-5xl font-black text-white italic uppercase tracking-tighter leading-[0.9]">Work hard,<br />Play hard.</h2>
                <p className="text-white/60 text-[11px] md:text-sm font-bold">
                  {isActive 
                    ? "Tienes una sesión activa. ¡Dale!"
                    : routines.length > 0 
                      ? `Tu rutina está lista.` 
                      : 'Crea tu primera rutina.'}
                </p>
              </div>
              {isActive ? (
                <Link 
                  to="/mobile/active"
                  state={{ continueSession: true }}
                  className="inline-flex items-center gap-3 bg-amber-500 text-black px-8 py-4 rounded-full font-black uppercase text-[10px] tracking-widest shadow-2xl active:scale-95 transition-all animate-pulse"
                >
                  <div className="w-5 h-5 bg-black/10 rounded-full flex items-center justify-center">
                    <Zap className="w-3 h-3 fill-black text-black" />
                  </div>
                  Continuar
                </Link>
              ) : (
                <Link 
                  to={routines.length > 0 ? "/mobile/active" : "/mobile/library"}
                  state={routines.length > 0 ? { routineId: routines[0].id } : undefined}
                  className="inline-flex items-center gap-3 bg-white text-black px-8 py-4 rounded-full font-black uppercase text-[10px] tracking-widest shadow-2xl active:scale-95 transition-all"
                >
                  <div className="w-5 h-5 bg-black/10 rounded-full flex items-center justify-center">
                    <Play className="w-2.5 h-2.5 fill-black" />
                  </div>
                  Empezar Ahora
                </Link>
              )}
            </div>
            <div className="absolute -bottom-10 -right-10 w-64 h-64 opacity-10 -rotate-12 transition-transform group-hover:rotate-0">
               <Dumbbell className="w-full h-full text-white" />
            </div>
            <div className="absolute top-0 right-0 p-8">
               <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-md border border-white/10">
                  <Zap className="w-6 h-6 text-white" />
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Assigned Coach Section */}
      {coach && (
        <div className="px-6 pt-10">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[#151520] border border-white/5 p-6 rounded-[2.5rem] shadow-xl relative overflow-hidden"
          >
            <div className="flex items-center gap-5 relative z-10">
              <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-white/5 flex items-center justify-center overflow-hidden">
                {coach.avatar_url ? (
                  <img src={coach.avatar_url} alt={coach.full_name} className="w-full h-full object-cover" />
                ) : (
                  <Star className="w-8 h-8 text-lime-400 fill-lime-400/20" />
                )}
              </div>
              <div className="flex-1">
                <p className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-500 mb-1">Tu Coach Asignado</p>
                <h4 className="text-lg font-black uppercase italic tracking-tighter text-white">{coach.full_name}</h4>
                {coach.specialization && (
                  <div className="inline-flex items-center gap-1.5 mt-2 bg-lime-400/10 text-lime-400 px-3 py-1 rounded-lg border border-lime-400/20">
                    <Zap className="w-3 h-3 fill-lime-400" />
                    <span className="text-[9px] font-black uppercase tracking-widest">{coach.specialization}</span>
                  </div>
                )}
              </div>
              <div className="w-12 h-12 rounded-full border border-zinc-800 flex items-center justify-center text-zinc-500">
                <Target className="w-5 h-5 text-lime-400" />
              </div>
            </div>
            
            {/* Background Accent */}
            <div className="absolute -right-8 -bottom-8 w-32 h-32 opacity-5 pointer-events-none rotate-12">
               <Star className="w-full h-full text-lime-400 fill-lime-400" />
            </div>
          </motion.div>
        </div>
      )}

      {/* 3. Effort Statistics */}
      {settings?.show_statistics_public !== false && isWidgetEnabled('metrics') && (
        <div className="p-8 pt-10 space-y-5">
           <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-600 ml-2">Esfuerzo Acumulado</h3>
           <div className="grid grid-cols-2 gap-5">
            <motion.div 
              className="bg-[#151520] border border-white/5 p-7 rounded-[2.5rem] space-y-4 shadow-xl"
            >
              <div className="flex items-center gap-3 text-zinc-500">
                <Clock className="w-4 h-4" style={{ color: settings?.primary_color || '#6366f1' }} />
                <span className="text-[10px] font-black uppercase tracking-widest font-mono">Tiempo Total</span>
              </div>
              <p className="text-2xl font-black italic uppercase text-white">{stats.totalHours.toLocaleString()} <span className="text-[10px] font-mono" style={{ color: settings?.primary_color || '#6366f1' }}>HRS</span></p>
            </motion.div>
            <motion.div 
              className="bg-[#151520] border border-white/5 p-7 rounded-[2.5rem] space-y-4 shadow-xl"
            >
              <div className="flex items-center gap-3 text-zinc-500">
                <TrendingUp className="w-4 h-4" style={{ color: settings?.primary_color || '#6366f1' }} />
                <span className="text-[10px] font-black uppercase tracking-widest font-mono">Calorías</span>
              </div>
              <p className="text-2xl font-black italic uppercase" style={{ color: settings?.primary_color || '#6366f1' }}>{stats.totalKcal >= 1000 ? `${(stats.totalKcal / 1000).toFixed(1)}k` : stats.totalKcal} <span className="text-[10px] text-zinc-500 font-mono">KCAL</span></p>
            </motion.div>
          </div>
        </div>
      )}

      {/* 4. Today's Plan */}
      {isWidgetEnabled('routines') && (
        <div className="p-8 pb-12 space-y-8">
          <div className="flex items-end justify-between px-2">
            <h3 className="text-3xl font-black italic uppercase tracking-tighter leading-none font-mono">Mis Rutinas</h3>
            <Link to="/mobile/library" className="text-[10px] font-black text-zinc-500 hover:text-white uppercase tracking-widest border-b border-zinc-800 pb-2">Ver Biblioteca</Link>
          </div>

          <div className="space-y-4">
            {loading ? (
              Array.from({ length: 2 }).map((_, i) => (
                <div key={`skeleton-${i}`} className="h-28 bg-[#151520] rounded-[2.2rem] animate-pulse" />
              ))
            ) : routines.length > 0 ? (
              routines.slice(0, 3).map((routine, i) => (
                <Link
                  key={routine.id || `routine-home-${i}`}
                  to="/mobile/active"
                  state={isActive && activeRoutineId === routine.id ? { routineId: routine.id, continueSession: true } : { routineId: routine.id }}
                  className="group bg-[#151520] border border-white/5 p-6 rounded-[2.2rem] flex items-center justify-between transition-all active:scale-[0.98] shadow-xl"
                  style={{ '--hover-border': settings?.primary_color || '#6366f1' } as any}
                >
                  <div className="flex items-center gap-6">
                    <div className={`w-16 h-16 bg-zinc-950 border border-zinc-800/80 rounded-2xl flex items-center justify-center transition-all group-hover:shadow-lg`}
                         style={isActive && activeRoutineId === routine.id ? {
                           backgroundColor: '#f59e0b',
                           boxShadow: `0 0 15px rgba(245, 158, 11, 0.3)`,
                           color: '#000000'
                         } : { 
                           '--group-hover-bg': settings?.primary_color || '#6366f1',
                           '--group-hover-shadow': `${settings?.primary_color || '#6366f1'}4D`,
                           color: '#3f3f46'
                         } as any}
                    >
                      <Zap className={`w-7 h-7 transition-colors ${isActive && activeRoutineId === routine.id ? 'text-black fill-black' : 'group-hover:text-white'}`} />
                    </div>
                    <div>
                      <h4 className="text-base font-black uppercase tracking-tight text-white flex items-center gap-2">
                        {routine.name}
                        {isActive && activeRoutineId === routine.id && (
                          <span className="bg-amber-500 text-black text-[8px] font-black uppercase px-2 py-0.5 rounded-full animate-pulse">
                            En Curso
                          </span>
                        )}
                      </h4>
                      <p className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mt-1.5 flex items-center gap-2">
                        <span>{(routine as any).routine_exercises?.length || 0} EJERCICIOS</span>
                        <span className="w-1 h-1 bg-zinc-800 rounded-full" />
                        <span style={{ color: settings?.primary_color || '#6366f1' }}>
                          {getRoutineDuration(routine)} MIN
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center transition-all group-hover:scale-110"
                       style={{ '--group-hover-bg': settings?.primary_color || '#6366f1' } as any}>
                    <ChevronRight className="w-5 h-5 text-zinc-700 group-hover:text-white" />
                  </div>
                </Link>
              ))
            ) : (
              <div className="bg-[#151520] border border-dashed border-zinc-800 rounded-[3rem] py-16 flex flex-col items-center gap-4">
                <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center">
                  <Target className="w-8 h-8 text-zinc-800" />
                </div>
                <p className="text-zinc-500 font-bold uppercase text-[10px] tracking-[0.3em] max-w-[150px] leading-relaxed text-center">Todavía no tienes rutinas</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Birthday Greetings Modal Pop-up */}
      <AnimatePresence>
        {greetings.length > 0 && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/95 backdrop-blur-xl">
            <motion.div
              initial={{ scale: 0.85, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0, y: 30 }}
              className="bg-[#0C0C12] border border-lime-400/30 w-full max-w-sm p-8 rounded-[3rem] text-center space-y-6 relative overflow-hidden"
              style={{ boxShadow: '0 0 50px rgba(163, 230, 53, 0.15)' }}
            >
              {/* Confetti decoration */}
              <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-lime-400/10 to-transparent pointer-events-none" />
              
              <div className="w-20 h-20 bg-lime-400 text-black rounded-full flex items-center justify-center mx-auto relative z-10 scale-105 shadow-xl shadow-lime-400/20 rotate-12">
                <Cake className="w-10 h-10" />
              </div>
              
              <div className="space-y-2 relative z-10">
                <h3 className="text-3xl font-black italic uppercase tracking-tighter text-white">¡Feliz Cumpleaños!</h3>
                <p className="text-lime-400 text-[10px] font-black uppercase tracking-[0.2em]">Felicidades de parte del equipo</p>
              </div>

              <div className="space-y-4 max-h-48 overflow-y-auto bg-zinc-900/50 p-4 rounded-3xl border border-white/5 relative z-10 leading-relaxed text-zinc-300 text-sm font-medium italic">
                {greetings.map((g, idx) => (
                  <div key={g.id || `greeting-${idx}`} className={idx > 0 ? "pt-4 border-t border-white/5" : ""}>
                    <p className="text-white not-italic font-black text-[10px] uppercase tracking-wider mb-1">De: {g.from_name}</p>
                    <p className="text-zinc-200">"{g.message}"</p>
                  </div>
                ))}
              </div>

              <button
                onClick={() => {
                  if (profile?.id) {
                    birthdayService.acknowledgeGreetingsForUser(profile.id);
                  }
                }}
                className="w-full bg-lime-400 text-black py-4 rounded-[2rem] font-black uppercase tracking-widest text-xs hover:scale-105 active:scale-[0.98] transition-all shadow-xl shadow-lime-400/25 relative z-10 cursor-pointer"
              >
                ¡Muchas Gracias! ❤️
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
