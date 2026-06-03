import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Zap, 
  Flame, 
  TrendingUp, 
  Clock, 
  Weight, 
  Layers,
  X,
  Dumbbell
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { routineService, WorkoutLog } from '../../services/routineService';
import { settingsService } from '../../services/settingsService';

export function WorkoutHistory() {
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [settings, setSettings] = useState<any>(settingsService.getLocalSettings());
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const PAGE_SIZE = 10;

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const s = await settingsService.getSettings();
      setSettings(s);
      
      const { data, count } = await routineService.getWorkoutHistory({ 
        page: 0, 
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined
      });
      
      setWorkouts(data || []);
      setTotalCount(count || 0);
      setHasMore((data || []).length < (count || 0));
      setPage(0);
    } catch (error) {
      console.error('Error loading history:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, [debouncedSearch]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const { data, count } = await routineService.getWorkoutHistory({ 
        page: nextPage, 
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined
      });
      
      const newWorkouts = [...workouts, ...(data || [])];
      setWorkouts(newWorkouts);
      setTotalCount(count || 0);
      setHasMore(newWorkouts.length < (count || 0));
      setPage(nextPage);
    } catch (error) {
      console.error('Error loading more:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  const monthNames = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];

  const weekDays = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    
    const days = [];
    
    // Previous month padding
    for (let i = firstDay - 1; i >= 0; i--) {
      days.push({
        day: daysInPrevMonth - i,
        month: month - 1,
        year: month === 0 ? year - 1 : year,
        isCurrentMonth: false
      });
    }
    
    // Current month
    for (let i = 1; i <= daysInCurrentMonth; i++) {
      days.push({
        day: i,
        month,
        year,
        isCurrentMonth: true
      });
    }
    
    // Next month padding
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push({
        day: i,
        month: month + 1,
        year: month === 11 ? year + 1 : year,
        isCurrentMonth: false
      });
    }
    
    return days;
  }, [currentDate]);

  const workoutsByDate = useMemo(() => {
    const map: Record<string, WorkoutLog[]> = {};
    workouts.forEach(w => {
      const dateKey = new Date(w.completed_at).toDateString();
      if (!map[dateKey]) map[dateKey] = [];
      map[dateKey].push(w);
    });
    return map;
  }, [workouts]);

  const filteredWorkouts = useMemo(() => {
    if (searchQuery) return workouts;
    return workoutsByDate[selectedDate.toDateString()] || [];
  }, [workoutsByDate, selectedDate, searchQuery, workouts]);

  const changeMonth = (offset: number) => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
  };

  // Stats calculations
  const totalWorkouts = workouts.length;
  
  const calculateStreak = () => {
    if (workouts.length === 0) return 0;
    const sortedWorkouts = [...workouts].sort((a, b) => 
      new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime()
    );
    
    let streak = 0;
    let lastDate = new Date();
    lastDate.setHours(0,0,0,0);
    
    // Check if the most recent workout was today or yesterday
    const mostRecent = new Date(sortedWorkouts[0].completed_at);
    mostRecent.setHours(0,0,0,0);
    
    const diff = (lastDate.getTime() - mostRecent.getTime()) / (1000 * 60 * 60 * 24);
    if (diff > 1) return 0;

    let checkedDates = new Set();
    
    for (const w of sortedWorkouts) {
      const wDate = new Date(w.completed_at);
      wDate.setHours(0,0,0,0);
      const dateStr = wDate.toDateString();
      
      if (checkedDates.has(dateStr)) continue;
      
      const dayDiff = (lastDate.getTime() - wDate.getTime()) / (1000 * 60 * 60 * 24);
      
      if (dayDiff === streak || dayDiff === streak + 1) {
        streak++;
        checkedDates.add(dateStr);
      } else {
        break;
      }
    }
    return streak;
  };

  const currentStreak = calculateStreak();
  const consistency = totalWorkouts > 0 ? Math.min(100, Math.round((totalWorkouts / 30) * 100)) : 0;

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <Zap className="w-8 h-8 text-amber-500 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 pb-32">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-xl">🗓️</span>
          <h1 className="text-3xl font-black italic uppercase tracking-tighter text-white">Historial</h1>
        </div>
        {!searchQuery && (
          <button className="bg-zinc-900 border border-white/5 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-zinc-400">
            {totalCount} Registros
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Dumbbell className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
        <input 
          type="text"
          placeholder="Buscar entrenamiento o ejercicio..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-[#151520] border border-white/5 rounded-[2rem] pl-16 pr-8 py-5 text-sm text-white font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-all shadow-xl"
        />
        {searchQuery && (
          <button 
            onClick={() => setSearchQuery('')}
            className="absolute right-6 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/5 rounded-full flex items-center justify-center"
          >
            <X className="w-4 h-4 text-zinc-500" />
          </button>
        )}
      </div>

      {!searchQuery && (
        <>
          {/* Calendar Controls */}
      <div className="bg-[#151520] border border-white/5 p-4 rounded-[2rem] shadow-xl">
        <div className="flex items-center justify-between mb-8">
          <button 
            onClick={() => changeMonth(-1)}
            className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
            <span className="text-[10px] font-black uppercase tracking-widest">Anterior</span>
          </button>
          
          <div className="text-center">
            <p className="text-sm font-black uppercase italic tracking-tighter text-white">
              {monthNames[currentDate.getMonth()]}
            </p>
            <p className="text-[10px] font-black text-zinc-500">
              {currentDate.getFullYear()}
            </p>
          </div>

          <button 
            onClick={() => changeMonth(1)}
            className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
          >
            <span className="text-[10px] font-black uppercase tracking-widest">Siguiente</span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-2">
          {weekDays.map(day => (
            <div key={day} className="text-center py-2">
              <span className="text-[9px] font-black uppercase text-zinc-600 tracking-widest">{day}</span>
            </div>
          ))}
          
          {calendarDays.map((dateObj, idx) => {
            const date = new Date(dateObj.year, dateObj.month, dateObj.day);
            const dateKey = date.toDateString();
            const hasWorkouts = !!workoutsByDate[dateKey];
            const isSelected = selectedDate.toDateString() === dateKey;
            const isToday = new Date().toDateString() === dateKey;

            return (
              <button
                key={idx}
                onClick={() => setSelectedDate(date)}
                className={`
                  relative aspect-square rounded-2xl flex items-center justify-center transition-all active:scale-95
                  ${!dateObj.isCurrentMonth ? 'opacity-20' : ''}
                  ${isSelected ? 'bg-emerald-500/20 border-2 border-emerald-500 shadow-lg shadow-emerald-500/20' : 'bg-[#151520]/50 border border-white/5'}
                  ${hasWorkouts && !isSelected ? 'bg-emerald-500/10 border-emerald-500/20' : ''}
                `}
              >
                <span className={`text-xs font-black ${isSelected ? 'text-emerald-400' : hasWorkouts ? 'text-emerald-500/70' : isToday ? 'text-amber-500' : 'text-zinc-600'}`}>
                  {dateObj.day}
                </span>
                {hasWorkouts && (
                  <div className={`absolute bottom-2 w-1 h-1 rounded-full ${isSelected ? 'bg-emerald-400' : 'bg-emerald-500'}`} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-[#151520] border border-white/5 p-4 rounded-3xl space-y-2">
          <div className="w-8 h-8 bg-orange-500/10 rounded-xl flex items-center justify-center">
            <Flame className="w-4 h-4 text-orange-500" />
          </div>
          <div className="space-y-0.5">
            <p className="text-lg font-black italic">{totalWorkouts}</p>
            <p className="text-[8px] font-bold uppercase text-zinc-500 tracking-wider">Entrenamientos</p>
          </div>
        </div>

        <div className="bg-[#151520] border border-white/5 p-4 rounded-3xl space-y-2">
          <div className="w-8 h-8 bg-emerald-500/10 rounded-xl flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="space-y-0.5">
            <p className="text-lg font-black italic">{consistency}%</p>
            <p className="text-[8px] font-bold uppercase text-zinc-500 tracking-wider">Consistencia</p>
          </div>
        </div>

        <div className="bg-[#151520] border border-white/5 p-4 rounded-3xl space-y-2">
          <div className="w-8 h-8 bg-amber-500/10 rounded-xl flex items-center justify-center">
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="space-y-0.5">
            <p className="text-lg font-black italic">{currentStreak}</p>
            <p className="text-[8px] font-bold uppercase text-zinc-500 tracking-wider">Racha actual</p>
          </div>
        </div>
      </div>

      </>
      )}

      <div className="bg-[#151520] border border-white/5 rounded-[2.5rem] p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-sm font-black uppercase text-white italic">
              {searchQuery 
                ? `Resultados para "${searchQuery}"`
                : `Entrenamientos - ${selectedDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`
              }
            </h2>
            <div className="inline-block px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
              <span className="text-[8px] font-black uppercase tracking-widest text-emerald-500">
                {searchQuery ? `${totalCount} encontrados` : `${filteredWorkouts.length} ${filteredWorkouts.length === 1 ? 'Sesión' : 'Sesiones'}`}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {filteredWorkouts.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-16 h-16 bg-zinc-950 rounded-[1.5rem] flex items-center justify-center border border-white/5">
                <Dumbbell className="w-8 h-8 text-zinc-800" />
              </div>
              <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest leading-relaxed">
                {searchQuery ? 'No se encontraron resultados.' : 'No hay entrenamientos registrados para este día.'}
              </p>
            </div>
          ) : (
            <>
              {filteredWorkouts.map((w, idx) => {
                const date = new Date(w.completed_at);
                const time = date.toLocaleTimeString('es-ES', {
                  hour: '2-digit',
                  minute: '2-digit'
                });
                const dateStr = date.toLocaleDateString('es-ES', {
                  day: 'numeric',
                  month: 'short'
                });
                
                const isExpanded = expandedWorkoutId === w.id;
                
                const exercisesData = w.notes ? w.notes.split(' | ').map(exStr => {
                  const match = exStr.match(/(.+) \[(.+)\]/);
                  if (match) {
                    return {
                      name: match[1],
                      sets: match[2].split(', ').map(s => s.trim())
                    };
                  }
                  return { name: exStr, sets: [] };
                }) : [];

                const exerciseCount = exercisesData.length || (w.notes?.split('|').length || 1);
                const totalSets = exercisesData.reduce((acc, ex) => acc + ex.sets.length, 0);
                
                return (
                  <div 
                    key={w.id || `workout-${idx}`}
                    onClick={() => setExpandedWorkoutId(isExpanded ? null : w.id)}
                    className={`bg-zinc-950 border border-white/5 p-6 rounded-[2rem] space-y-4 shadow-xl transition-all cursor-pointer ${isExpanded ? 'ring-2 ring-emerald-500/30' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-zinc-500">
                          {searchQuery ? `${dateStr} - ${time}` : time}
                        </p>
                        <h3 className="text-lg font-black italic uppercase tracking-tight text-white">{w.name}</h3>
                      </div>
                    </div>

                  <div className="flex gap-4 pt-2 border-t border-white/5">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-amber-500" />
                      <span className="text-[10px] font-bold text-zinc-400">{w.duration_minutes}m</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Weight className="w-3 h-3 text-emerald-400" />
                      <span className="text-[10px] font-bold text-zinc-400">{exerciseCount} ejercicios</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Layers className="w-3 h-3 text-indigo-400" />
                      <span className="text-[10px] font-bold text-zinc-400">{totalSets} series</span>
                    </div>
                  </div>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden space-y-4 pt-4 border-t border-white/5"
                      >
                        {exercisesData.map((ex, exIdx) => (
                          <div key={exIdx} className="space-y-2">
                            <h4 className="text-[10px] font-black uppercase text-white/70 italic tracking-widest">{ex.name}</h4>
                            <div className="flex flex-wrap gap-2">
                              {ex.sets.map((set, sIdx) => {
                                // set string: "S1:10kgx10 reps (RIR: 1)"
                                const parts = set.split(':');
                                const setNum = parts[0];
                                const setDetail = parts[1];
                                
                                return (
                                  <div key={sIdx} className="bg-white/5 border border-white/5 px-3 py-2 rounded-2xl flex items-center gap-2">
                                    <span className="text-[8px] font-black text-amber-500">{setNum}</span>
                                    <span className="text-[9px] font-bold text-zinc-300">{setDetail}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {!isExpanded && w.notes && (
                    <div className="bg-white/5 rounded-xl p-3">
                      <p className="text-[9px] text-zinc-500 font-medium leading-relaxed truncate">
                        {w.notes}
                      </p>
                    </div>
                  )}
                </div>
                );
              })}

              {hasMore && (
                <div className="pt-6">
                  <button 
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="w-full bg-zinc-900 border border-white/5 py-5 rounded-[2rem] text-[10px] font-black uppercase tracking-widest text-zinc-400 hover:text-white transition-all active:scale-95 disabled:opacity-50"
                  >
                    {loadingMore ? 'Cargando más...' : 'Ver más entrenamientos'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
