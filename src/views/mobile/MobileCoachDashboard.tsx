import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { adminService } from '../../services/adminService';
import { routineService, Routine } from '../../services/routineService';
import { settingsService } from '../../services/settingsService';
import { exerciseService } from '../../services/exerciseService';
import { getExerciseImage, getSafeExerciseImage } from '../../lib/exerciseImages';
import { 
  Users, Dumbbell, ClipboardList, Plus, Search, ChevronRight, ChevronDown, X, Check, 
  Trash2, UserPlus, Info, BookOpen, Clock, Activity, Target, Flame, 
  AlertCircle, Sparkles, LogOut, ArrowRight, UserCheck, User
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../../lib/supabase';

export default function MobileCoachDashboard() {
  const { profile: loggedProfile } = useAuthStore();
  const [settings, setSettings] = useState<any>(settingsService.getLocalSettings());
  const [activeTab, setActiveTab] = useState<'clients' | 'routines' | 'history'>('clients');
  const [loading, setLoading] = useState(true);

  // Lists from DB
  const [clients, setClients] = useState<any[]>([]);
  const [coaches, setCoaches] = useState<any[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [historyCount, setHistoryCount] = useState(0);
  const [activeSessions, setActiveSessions] = useState<any[]>([]);

  // Search & Filter state
  const [clientSearch, setClientSearch] = useState('');
  const [clientFilter, setClientFilter] = useState<'my' | 'unassigned' | 'all'>('my');
  const [routineSearch, setRoutineSearch] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [historyPage, setHistoryPage] = useState(0);

  // Modals & Sliders
  const [selectedClient, setSelectedClient] = useState<any>(null);
  const [selectedClientRoutines, setSelectedClientRoutines] = useState<any[]>([]);
  const [selectedClientHistory, setSelectedClientHistory] = useState<any[]>([]);
  const [selectedClientMetrics, setSelectedClientMetrics] = useState<any[]>([]);
  const [isAddClientOpen, setIsAddClientOpen] = useState(false);
  const [isCreateRoutineOpen, setIsCreateRoutineOpen] = useState(false);
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null);

  // Action Pending
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Custom Confirmation Modal
  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    title: string;
    message: string;
    onResolve: (result: boolean) => void;
  }>({
    show: false,
    title: '',
    message: '',
    onResolve: () => {},
  });

  const askConfirmation = (title: string, message: string): Promise<boolean> => {
    return new Promise((resolve) => {
      setConfirmModal({
        show: true,
        title,
        message,
        onResolve: (res) => {
          setConfirmModal(prev => ({ ...prev, show: false }));
          resolve(res);
        }
      });
    });
  };

  // New Routine Form Data
  const [newRoutine, setNewRoutine] = useState({
    name: '',
    description: '',
    category: 'Tren Superior',
    isPublic: true,
  });
  const [selectedExercisesForRoutine, setSelectedExercisesForRoutine] = useState<any[]>([]);
  
  // Exercises for selector
  const [exerciseOptions, setExerciseOptions] = useState<any[]>([]);

  // New Client Form Data
  const [newClient, setNewClient] = useState({
    email: '',
    fullName: '',
    password: 'FlexFlowClient123!',
    fitnessLevel: 'Intermedio',
    goal: 'Ganar Masa Muscular',
    assignToMe: true
  });

  const [exercises, setExercises] = useState<any[]>([]);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [exerciseCategoryFilter, setExerciseCategoryFilter] = useState('Todos');

  const muscleGroups = [
    { id: 'Todos', name: 'Todos' },
    { id: 'Pecho', name: 'Pecho' },
    { id: 'Espalda', name: 'Espalda' },
    { id: 'Piernas', name: 'Piernas' },
    { id: 'Hombros', name: 'Hombros' },
    { id: 'Brazos', name: 'Brazos' },
    { id: 'Core', name: 'Core' },
    { id: 'Glúteos', name: 'Glúteos' },
    { id: 'Cardio', name: 'Cardio' }
  ];

  const filteredExercises = exercises.filter(ex => {
    const matchesSearch = ex.name.toLowerCase().includes(exerciseSearch.toLowerCase());
    const categoryVal = (ex.category || ex.muscle_group || 'Otros').toLowerCase().trim();
    const filterVal = exerciseCategoryFilter.toLowerCase().trim();
    const matchesCategory = exerciseCategoryFilter === 'Todos' || categoryVal === filterVal || (
      // Map Spanish filter values to English category values
      filterVal === 'pecho' && categoryVal === 'chest' ||
      filterVal === 'espalda' && categoryVal === 'back' ||
      filterVal === 'piernas' && categoryVal === 'legs' ||
      filterVal === 'hombros' && categoryVal === 'shoulders' ||
      filterVal === 'brazos' && categoryVal === 'arms' ||
      filterVal === 'core' && categoryVal === 'core' ||
      filterVal === 'glúteos' && (categoryVal === 'glutes' || categoryVal === 'gluteos') ||
      filterVal === 'cardio' && categoryVal === 'cardio'
    );
    return matchesSearch && matchesCategory;
  });

  useEffect(() => {
    loadSettings();
    loadAllData();
  }, []);

  async function refreshActiveSessions() {
    if (!loggedProfile?.id) return;
    try {
      const myClientIds = clients.filter(c => c.coach_id === loggedProfile.id).map(c => c.id);
      if (myClientIds.length > 0) {
        const sessions = await routineService.getActiveWorkouts(myClientIds);
        setActiveSessions(sessions);
      } else {
        setActiveSessions([]);
      }
    } catch (err) {
      console.warn('Silent session refresh failed:', err);
    }
  }

  useEffect(() => {
    if (activeTab === 'history') {
      loadHistory();
    }
    
    // Auto-refresh active sessions if in clients tab
    let interval: NodeJS.Timeout;
    if (activeTab === 'clients') {
      // 1. Initial refresh
      refreshActiveSessions();

      // 2. Realtime subscription for instant updates (status change, finish)
      if (supabase && loggedProfile?.id) {
        const channel = supabase
          .channel('coach-workouts-monitor')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'workouts' },
            () => {
              // On any workout change, refresh the list
              refreshActiveSessions();
            }
          )
          .subscribe();

        // 3. Fallback polling for network reliability
        interval = setInterval(() => {
          if (document.hidden) return;
          refreshActiveSessions();
        }, 15000); // More relaxed polling since we have realtime

        return () => {
          clearInterval(interval);
          supabase.removeChannel(channel);
        };
      } else {
        // Fallback polling if supabase is not available
        interval = setInterval(refreshActiveSessions, 8000);
        return () => clearInterval(interval);
      }
    }
  }, [activeTab, historyPage, historySearch, clients]);

  useEffect(() => {
    if (selectedClient) {
      loadClientRoutines(selectedClient.id);
      loadClientHistory(selectedClient.id);
      loadClientMetrics(selectedClient.id);
    } else {
      setSelectedClientRoutines([]);
      setSelectedClientHistory([]);
      setSelectedClientMetrics([]);
    }
  }, [selectedClient]);

  async function loadClientMetrics(clientId: string) {
    try {
      const { data } = await supabase
        .from('body_metrics')
        .select('*')
        .eq('user_id', clientId)
        .order('recorded_at', { ascending: false })
        .limit(5);
      setSelectedClientMetrics(data || []);
    } catch (err) {
      console.error('Error loading client metrics:', err);
    }
  }

  async function loadClientHistory(clientId: string) {
    try {
      const { data } = await routineService.getStaffWorkoutHistory({
        userIds: [clientId],
        page: 0,
        pageSize: 10
      });
      setSelectedClientHistory(data || []);
    } catch (err) {
      console.error('Error loading client history:', err);
    }
  }

  async function loadClientRoutines(clientId: string) {
    try {
      const { data, error } = await supabase
        .from('routines')
        .select(`
          *,
          routine_exercises (
            id,
            exercise:exercises (name)
          )
        `)
        .eq('user_id', clientId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setSelectedClientRoutines(data || []);
    } catch (err) {
      console.error('Error loading client routines:', err);
    }
  }

  async function loadSettings() {
    try {
      const s = await settingsService.getSettings();
      setSettings(s);
    } catch (err) {
      console.error(err);
    }
  }

  async function loadAllData() {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [clientsData, routinesData, exercisesData, coachesData] = await Promise.all([
        adminService.getClients().catch(err => {
          console.error('Error loading clients in loadAllData:', err);
          return [];
        }),
        routineService.getRoutines().catch(err => {
          console.error('Error loading routines in loadAllData:', err);
          return [];
        }),
        exerciseService.getAll().catch(err => {
          console.error('Error loading exercises in loadAllData:', err);
          return [];
        }),
        adminService.getCoaches().catch(err => {
          console.error('Error loading coaches in loadAllData:', err);
          return [];
        })
      ]);

      const myClientIds = (clientsData || []).filter(c => c.coach_id === loggedProfile?.id).map(c => c.id);
      if (myClientIds.length > 0) {
        const initialActive = await routineService.getActiveWorkouts(myClientIds);
        setActiveSessions(initialActive);
      } else {
        setActiveSessions([]);
      }

      setClients(clientsData || []);
      setExerciseOptions(exercisesData || []);
      setExercises(exercisesData || []);
      setCoaches(coachesData || []);

      // If logged in user is coach, filter routines created by them
      if (loggedProfile?.role === 'coach') {
        const coachRoutines = (routinesData || []).filter(r => r.user_id === loggedProfile.id);
        setRoutines(coachRoutines);
      } else {
        setRoutines(routinesData || []);
      }
    } catch (err: any) {
      console.error('Critical dashboard load error:', err);
      setErrorMsg(err.message || 'Error al conectar con la base de datos');
    } finally {
      setLoading(false);
    }
  }

  async function loadHistory() {
    try {
      const myClientIds = clients.filter(c => c.coach_id === loggedProfile?.id).map(c => c.id);
      if (myClientIds.length === 0) {
        setHistory([]);
        setHistoryCount(0);
        return;
      }

      const { data, count } = await routineService.getStaffWorkoutHistory({
        userIds: myClientIds,
        page: historyPage,
        pageSize: 10,
        search: historySearch
      });
      setHistory(data);
      setHistoryCount(count || 0);
    } catch (err) {
      console.error('Error loading history:', err);
    }
  }

  // Handle Client Assignment To Self
  const handleAssignToMe = async (athleteId: string, assign: boolean) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const coachId = assign ? loggedProfile?.id : null;
      await adminService.assignCoach(athleteId, coachId);
      
      // Update local state
      setClients(prev => prev.map(c => c.id === athleteId ? { ...c, coach_id: coachId } : c));
      
      if (selectedClient && selectedClient.id === athleteId) {
        setSelectedClient((prev: any) => ({ ...prev, coach_id: coachId }));
      }
      
      showToast('Asignación actualizada correctamente.', 'success');
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al asignar alumno');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Client Creation
  const handleAddClientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClient.fullName || !newClient.email || !newClient.password) {
      setErrorMsg('Por favor completa todos los campos requeridos.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      // 1. Create athlete
      const createdUser = await adminService.createClient(
        newClient.email,
        newClient.fullName,
        '', // avatarUrl
        newClient.password,
        newClient.fitnessLevel,
        newClient.goal
      );

      // 2. Automatically assign current coach to this athlete if checked
      if (newClient.assignToMe && loggedProfile?.id && createdUser?.id) {
        await adminService.assignCoach(createdUser.id, loggedProfile.id);
      }

      showToast('¡Alumno agregado y registrado con éxito!', 'success');
      setIsAddClientOpen(false);
      
      // Reset form
      setNewClient({
        email: '',
        fullName: '',
        password: 'FlexFlowClient123!',
        fitnessLevel: 'Intermedio',
        goal: 'Ganar Masa Muscular',
        assignToMe: true
      });

      // Reload
      await loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Ocurrió un error al crear el alumno');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Routine Creation
  const handleCreateRoutineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoutine.name) {
      setErrorMsg('Asigna un nombre a la rutina.');
      return;
    }
    if (selectedExercisesForRoutine.length === 0) {
      setErrorMsg('Debes añadir al menos 1 ejercicio a la rutina.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      // Resolve user_id: always use coach's ID to make it available in the catalog
      const resolvedUserId = loggedProfile?.id || '';

      // Create routine container
      const createdRoutine = await routineService.create({
        name: newRoutine.name,
        description: newRoutine.description,
        category: newRoutine.category,
        is_public: newRoutine.isPublic,
        user_id: resolvedUserId,
        coach_id: loggedProfile?.id
      });

      // Map routine exercises to send to DB
      const exercisesPayload = selectedExercisesForRoutine.map((ex, index) => ({
        exercise_id: ex.id,
        sets: Number(ex.sets) || 4,
        reps: String(ex.reps || '12'),
        rest_time: Number(ex.rest_time) || 60,
        order_index: index
      }));

      // Post Exercises to Routine
      await routineService.addExercisesToRoutine(createdRoutine.id, exercisesPayload);

      showToast('Rutina creada correctamente en tu catálogo.', 'success');
      setIsCreateRoutineOpen(false);

      // Clean Form
      setNewRoutine({
        name: '',
        description: '',
        category: 'Tren Superior',
        isPublic: true,
      });
      setSelectedExercisesForRoutine([]);

      await loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al guardar la rutina');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Routine
  const handleDeleteRoutine = async (routineId: string) => {
    const ok = await askConfirmation(
      '¿Eliminar Rutina?',
      '¿Seguro que deseas eliminar esta rutina? Dejará de estar disponible para tus alumnos, pero NO afectará el historial de entrenamientos completados por ellos ni sus estadísticas.'
    );
    if (!ok) return;

    try {
      await routineService.deleteRoutine(routineId);
      setRoutines(prev => prev.filter(r => r.id !== routineId));
      showToast('Rutina eliminada correctamente.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Error al borrar rutina', 'error');
    }
  };

  // Toast System
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    if (type === 'success') {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(null), 3500);
    } else {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(null), 3500);
    }
  };

  // Filter computations
  const filteredClients = clients.filter(c => {
    const matchesSearch = 
      c.full_name?.toLowerCase().includes(clientSearch.toLowerCase()) || 
      c.email?.toLowerCase().includes(clientSearch.toLowerCase());
    
    if (!matchesSearch) return false;

    if (clientFilter === 'my') {
      return c.coach_id === loggedProfile?.id;
    } else if (clientFilter === 'unassigned') {
      return !c.coach_id;
    }
    return true;
  });

  const filteredRoutines = routines.filter(r => 
    r.name?.toLowerCase().includes(routineSearch.toLowerCase()) ||
    r.description?.toLowerCase().includes(routineSearch.toLowerCase()) ||
    r.category?.toLowerCase().includes(routineSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#07070A] text-white pb-36 font-sans">

      {/* Sistema de Toasts Global / Flotante */}
      <div className="fixed top-6 left-6 right-6 z-[200] pointer-events-none space-y-3">
        <AnimatePresence>
          {successMsg && (
            <motion.div 
              initial={{ y: -100, opacity: 0 }} 
              animate={{ y: 0, opacity: 1 }} 
              exit={{ y: -100, opacity: 0 }}
              className="p-4 bg-lime-500 text-black text-[11px] font-black uppercase tracking-widest rounded-2xl flex items-center gap-3 shadow-2xl shadow-lime-500/20 pointer-events-auto"
            >
              <div className="w-6 h-6 rounded-lg bg-black flex items-center justify-center">
                <Check className="w-3.5 h-3.5 text-lime-500 stroke-[4px]" />
              </div>
              {successMsg}
            </motion.div>
          )}
          {errorMsg && (
            <motion.div 
              initial={{ y: -100, opacity: 0 }} 
              animate={{ y: 0, opacity: 1 }} 
              exit={{ y: -100, opacity: 0 }}
              className="p-4 bg-red-600 text-white text-[11px] font-black uppercase tracking-widest rounded-2xl flex items-center gap-3 shadow-2xl shadow-red-500/20 pointer-events-auto"
            >
              <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center">
                 <AlertCircle className="w-3.5 h-3.5 text-white" />
              </div>
              {errorMsg}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Header Fijo Especial para Celulares */}
      <div className="bg-[#0D0D15]/95 border-b border-zinc-900 sticky top-0 z-40 backdrop-blur px-6 py-5">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
             <Link 
              to="/mobile/profile"
              className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center overflow-hidden hover:bg-zinc-800 transition-all active:scale-95"
            >
              {loggedProfile?.avatar_url ? (
                <img src={loggedProfile.avatar_url} className="w-full h-full object-cover shadow-2xl" alt="coach" />
              ) : (
                <User className="w-6 h-6 text-zinc-500" />
              )}
            </Link>
            <div>
              <p className="text-[10px] font-black uppercase text-zinc-600 tracking-widest leading-none">Mi Hub</p>
              <h2 className="text-xl font-black italic tracking-tighter text-white uppercase mt-1">
                {loggedProfile?.role === 'admin' ? 'Coach Admin' : 'Staff Elite'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-lime-400/5 border border-lime-400/10 px-3 py-1.5 rounded-xl flex items-center gap-2">
              <span className="text-[9px] font-black uppercase text-lime-400 tracking-wider">Live</span>
              <div className="w-1.5 h-1.5 rounded-full bg-lime-400 shadow-[0_0_8px_rgba(163,230,53,0.8)] animate-pulse" />
            </div>
          </div>
        </div>

        {/* Mobile Filter Tabs */}
        <div className="flex gap-2.5 mt-5">
          {[
            { id: 'clients', label: 'Alumnos', icon: Users, qty: clients.filter(c => c.coach_id === loggedProfile?.id).length },
            { id: 'routines', label: 'Rutinas', icon: ClipboardList, qty: routines.length },
            { id: 'history', label: 'Historial', icon: Clock, qty: 0 }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id as any); setErrorMsg(null); }}
                className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${
                  active 
                    ? 'text-black font-extrabold shadow-lg shadow-zinc-950/20' 
                    : 'bg-zinc-900/40 text-zinc-500 border border-zinc-900/80 hover:bg-zinc-900'
                }`}
                style={active ? { backgroundColor: settings?.primary_color || '#6366f1' } : {}}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.qty > 0 && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${active ? 'bg-black text-white' : 'bg-zinc-800 text-zinc-400'}`}>
                    {tab.qty}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-6 py-6 space-y-6">
        
        {/* TAB 1: ALUMNOS */}
        {activeTab === 'clients' && (
          <div className="space-y-4">
            
            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#0E0E16] border border-zinc-900/60 p-4 rounded-3xl">
                <p className="text-[9px] font-black uppercase text-zinc-500 tracking-widest">Mis Deportistas</p>
                <h3 className="text-3xl font-black tracking-tighter mt-1 italic">
                  {clients.filter(c => c.coach_id === loggedProfile?.id).length}
                </h3>
              </div>
              <div className="bg-[#0E0E16] border border-zinc-900/60 p-4 rounded-3xl">
                <p className="text-[9px] font-black uppercase text-zinc-500 tracking-widest">Sin Entrenador</p>
                <h3 className="text-3xl font-black tracking-tighter mt-1 italic text-zinc-500">
                  {clients.filter(c => !c.coach_id).length}
                </h3>
              </div>
            </div>

            {/* Inputs & Actions */}
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="w-4 h-4 text-zinc-500 absolute left-4.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar alumno..."
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  className="w-full bg-[#11111A] text-xs font-semibold px-11 py-3.5 rounded-2xl border border-zinc-800 text-white placeholder-zinc-650 focus:outline-none focus:border-zinc-700 transition-all"
                />
              </div>
              
              {loggedProfile?.role !== 'coach' && (
                <button
                  onClick={() => setIsAddClientOpen(true)}
                  className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-4 rounded-2xl flex items-center justify-center transition-all text-white"
                  title="Agregar alumno"
                >
                  <UserPlus className="w-5 h-5 text-lime-400" />
                </button>
              )}
            </div>

            {/* Client Filters Toggle */}
            <div className="flex bg-[#11111A] border border-zinc-900/80 p-1.5 rounded-2xl">
              {[
                { id: 'my', label: 'Mis Alumnos' },
                { id: 'unassigned', label: 'Sin Coach' },
                { id: 'all', label: 'Todos' }
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setClientFilter(f.id as any)}
                  className={`flex-1 text-[10px] font-bold uppercase tracking-wider py-2 rounded-xl transition-all ${
                    clientFilter === f.id 
                      ? 'bg-zinc-800 text-white' 
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Active Sessions Feed */}
            {activeSessions.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-2">
                   <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                   <h3 className="text-[10px] font-black uppercase text-red-500 tracking-[0.2em]">Entrenando en Directo ({activeSessions.length})</h3>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                  {activeSessions.map((session, sIdx) => (
                    <div 
                      key={session.id || `session-${sIdx}`}
                      onClick={() => {
                        const athlete = clients.find(c => c.id === session.user_id);
                        if (athlete) setSelectedClient(athlete);
                      }}
                      className="min-w-[240px] bg-red-500/5 border border-red-500/20 p-4 rounded-[2rem] flex items-center gap-4 active:scale-95 transition-all cursor-pointer relative overflow-hidden"
                    >
                      <div className="w-12 h-12 rounded-full border-2 border-red-500/30 overflow-hidden relative">
                        {session.profiles?.avatar_url ? (
                          <img src={session.profiles.avatar_url} className="w-full h-full object-cover" alt="" />
                        ) : (
                          <div className="w-full h-full bg-zinc-900 flex items-center justify-center text-zinc-400 font-bold">
                            {(session.profiles?.full_name || 'A')[0].toUpperCase()}
                          </div>
                        )}
                        <div className="absolute inset-0 bg-red-500/10 animate-pulse" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-black uppercase tracking-tight text-white truncate">{session.profiles?.full_name}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <p className="text-[9px] font-black text-red-400 uppercase tracking-widest flex items-center gap-1.5">
                            <Activity className="w-3 h-3" />
                            {session.name}
                          </p>
                          {session.notes?.startsWith('[PAUSADO]') && (
                            <span className="text-[7px] font-black uppercase tracking-[0.2em] bg-amber-500 text-black px-1.5 py-0.5 rounded animate-pulse">
                              Pausado
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="absolute -right-4 -bottom-4 opacity-5">
                         <Flame className="w-16 h-16 text-red-500" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Clients List */}
            {loading ? (
              <div className="py-12 text-center text-zinc-500 text-xs uppercase font-extrabold animate-pulse">
                Cargando alumnos de la base de datos...
              </div>
            ) : filteredClients.length === 0 ? (
              <div className="bg-[#0E0E16]/40 border border-zinc-900 border-dashed py-12 px-6 rounded-3xl text-center">
                <Users className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
                <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest leading-relaxed">
                  No se encontraron alumnos bajo este filtro.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredClients.map((athlete, aIdx) => {
                  const isMine = athlete.coach_id === loggedProfile?.id;
                  const hasSub = athlete.subscriptions?.some((s: any) => s.status === 'active');
                  const isTraining = activeSessions.some(session => session.user_id === athlete.id);
                  const isPaused = activeSessions.find(session => session.user_id === athlete.id)?.notes?.startsWith('[PAUSADO]');
                  
                  return (
                    <div
                      key={athlete.id || `athlete-${aIdx}`}
                      onClick={() => setSelectedClient(athlete)}
                      className={`bg-[#0D0D15]/80 border p-4 rounded-3xl flex items-center justify-between hover:border-zinc-800 active:scale-[0.99] transition-all cursor-pointer ${
                        isTraining ? 'border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.05)]' : 'border-zinc-900/60'
                      }`}
                    >
                      <div className="flex items-center gap-4.5 min-w-0">
                        <div className="relative">
                          {athlete.avatar_url ? (
                            <img src={athlete.avatar_url} className="w-11 h-11 rounded-full object-cover border border-zinc-800 flex-shrink-0" alt="" />
                          ) : (
                            <div className="w-11 h-11 rounded-full bg-zinc-900 flex items-center justify-center text-zinc-400 font-bold border border-zinc-800 flex-shrink-0">
                              {(athlete.full_name || 'A')[0].toUpperCase()}
                            </div>
                          )}
                          {isTraining && (
                            <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-[#0D0D15] flex items-center justify-center ${isPaused ? 'bg-amber-500' : 'bg-red-500 animate-pulse'}`}>
                               <div className="w-1.5 h-1.5 rounded-full bg-white opacity-80" />
                            </div>
                          )}
                        </div>
                        
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-white truncate max-w-[130px]">
                              {athlete.full_name || 'Sin nombre'}
                            </h4>
                            {isMine ? (
                              <span className="text-[8px] font-extrabold tracking-widest text-[#00E5FF] bg-[#00E5FF]/5 px-1.5 py-0.5 rounded uppercase font-mono">
                                Mío
                              </span>
                            ) : athlete.coach_id ? (
                              <span className="text-[8px] font-semibold text-zinc-600 uppercase">
                                Con Coach
                              </span>
                            ) : (
                              <span className="text-[8px] font-black tracking-widest text-lime-400 bg-lime-400/5 px-1.5 py-0.5 rounded uppercase font-mono">
                                Libre
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-zinc-500 font-mono truncate max-w-[150px] mt-0.5">
                            {athlete.email}
                          </p>
                          
                          {/* Info de Suscripción */}
                          <div className="flex items-center gap-2 mt-1.5">
                            <div className="flex items-center gap-1">
                              <span className={`w-1.5 h-1.5 rounded-full ${hasSub ? 'bg-lime-400' : 'bg-red-500'}`} />
                              <span className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">
                                {hasSub ? 'Suscrito' : 'Sin Plan'}
                              </span>
                            </div>
                            {isTraining && (
                              <div className="flex items-center gap-1">
                                <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded ${isPaused ? 'bg-amber-500/20 text-amber-500' : 'bg-red-500/20 text-red-400 animate-pulse'}`}>
                                  {isPaused ? 'En Pausa' : 'Entrenando'}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <ChevronRight className="w-5 h-5 text-zinc-600" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            
          </div>
        )}

        {/* TAB 2: RUTINAS */}
        {activeTab === 'routines' && (
          <div className="space-y-4">
            
            <div className="flex justify-between items-center bg-[#0E0E16] border border-zinc-900/60 p-4 rounded-3xl">
              <div>
                <p className="text-[9px] font-black uppercase text-zinc-500 tracking-widest">Catálogo de Mis Rutinas</p>
                <p className="text-[11px] text-zinc-400 mt-1">Crea y disponibiliza rutinas desde tu celular.</p>
              </div>
              <button
                onClick={() => setIsCreateRoutineOpen(true)}
                className="w-11 h-11 rounded-2xl flex items-center justify-center text-black hover:scale-105 transition-all"
                style={{ backgroundColor: settings?.primary_color || '#6366f1' }}
              >
                <Plus className="w-5 h-5 text-black stroke-[3px]" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-4.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar rutina..."
                value={routineSearch}
                onChange={(e) => setRoutineSearch(e.target.value)}
                className="w-full bg-[#11111A] text-xs font-semibold px-11 py-3.5 rounded-2xl border border-zinc-800 text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-700 transition-all"
              />
            </div>

            {loading ? (
              <div className="py-12 text-center text-zinc-500 text-xs uppercase font-extrabold animate-pulse">
                Cargando biblioteca...
              </div>
            ) : filteredRoutines.length === 0 ? (
              <div className="bg-[#0E0E16]/40 border border-zinc-900 border-dashed py-12 px-6 rounded-3xl text-center">
                <ClipboardList className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
                <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest leading-relaxed">
                  No has creado rutinas aún, o no coinciden con la búsqueda.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {filteredRoutines.map((routine, rIdx) => {
                  const numEx = routine.routine_exercises?.length || 0;
                  return (
                    <div
                      key={routine.id || `routine-${rIdx}`}
                      className="bg-[#0D0D15]/80 border border-zinc-900/60 p-5 rounded-3xl relative overflow-hidden group space-y-4 hover:border-zinc-800 transition-all"
                    >
                      <div className="absolute top-0 left-0 w-1.5 h-full" style={{ backgroundColor: settings?.primary_color || '#6366f1' }} />
                      
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded" style={{ backgroundColor: `${settings?.primary_color || '#6366f1'}15`, color: settings?.primary_color || '#6366f1' }}>
                            {routine.category || 'Tren Superior'}
                          </span>
                          <h3 className="text-lg font-black italic uppercase tracking-tighter mt-1.5 text-white">
                            {routine.name}
                          </h3>
                        </div>
                        
                        <button
                          onClick={() => handleDeleteRoutine(routine.id)}
                          className="bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-black p-2.5 rounded-2xl transition-all"
                          title="Eliminar rutina"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {routine.description && (
                        <p className="text-zinc-400 text-xs font-medium leading-relaxed max-w-sm">
                          {routine.description}
                        </p>
                      )}

                      <div className="border-t border-zinc-900 pt-3.5 flex items-center justify-between mt-1">
                        <div className="flex items-center gap-2">
                          <Dumbbell className="w-4 h-4 text-zinc-500" />
                          <span className="text-[10px] font-black uppercase text-zinc-500 tracking-wider">
                            {numEx} {numEx === 1 ? 'Ejercicio' : 'Ejercicios'}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-1 opacity-70">
                          <Clock className="w-3.5 h-3.5 text-zinc-500" />
                          <span className="text-[10px] font-bold text-zinc-400">
                            {numEx * 10} min aprox.
                          </span>
                        </div>
                      </div>

                      {/* Display of First 3 Exercises inside */}
                      {numEx > 0 && (
                        <div className="bg-[#11111A]/50 border border-zinc-900/60 rounded-2xl p-3 space-y-2 mt-2">
                          {routine.routine_exercises?.slice(0, 3).map((re: any, i: number) => (
                            <div key={i} className="flex justify-between text-[11px] font-medium text-zinc-400">
                              <span>• {re.exercise?.name || 'Ejercicio'}</span>
                              <span className="text-zinc-600 font-bold">{re.sets || 4}x{re.reps || '12'}</span>
                            </div>
                          ))}
                          {numEx > 3 && (
                            <div className="text-[10px] font-black text-zinc-500 text-center uppercase tracking-widest pt-1">
                              + {numEx - 3} ejercicios más
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

          </div>
        )}

        {/* TAB 3: HISTORIAL */}
        {activeTab === 'history' && (
          <div className="space-y-4">
             <div className="flex justify-between items-center bg-[#0E0E16] border border-zinc-900/60 p-4 rounded-3xl">
              <div>
                <p className="text-[9px] font-black uppercase text-zinc-500 tracking-widest">Actividad de Alumnos</p>
                <p className="text-[11px] text-zinc-400 mt-1">Últimos entrenamientos completados.</p>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-4.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filtrar historial..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="w-full bg-[#11111A] text-xs font-semibold px-11 py-3.5 rounded-2xl border border-zinc-800 text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-700 transition-all"
              />
            </div>

            {loading ? (
              <div className="py-12 text-center text-zinc-500 text-xs uppercase font-extrabold animate-pulse">
                Cargando historial...
              </div>
            ) : history.length === 0 ? (
              <div className="bg-[#0E0E16]/40 border border-zinc-900 border-dashed py-12 px-6 rounded-3xl text-center">
                <Clock className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
                <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest leading-relaxed">
                  No hay entrenamientos registrados aún por tus alumnos.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {history.map((log, hIdx) => {
                  const isExpanded = expandedWorkoutId === log.id;
                  const exercisesData = log.notes ? log.notes.split(' | ').map((exStr: string) => {
                    let name = exStr;
                    let sets: string[] = [];
                    
                    const bracketMatch = exStr.match(/(.+) \[(.+)\]/);
                    if (bracketMatch) {
                      name = bracketMatch[1];
                      sets = bracketMatch[2].split(', ').map(s => s.trim());
                    } else {
                      const curlyMatch = exStr.match(/(.+) \{(.+)\}/);
                      if (curlyMatch) {
                        name = curlyMatch[1];
                        sets = curlyMatch[2].split(', ').map(s => s.trim());
                      }
                    }
                    
                    name = name.replace('[PAUSADO] ', '').replace('[ACTIVO] ', '').trim();
                    return { name, sets };
                  }) : [];

                  const exerciseCount = exercisesData.length;
                  const totalSets = exercisesData.reduce((acc, ex) => acc + ex.sets.length, 0);

                  return (
                    <div 
                      key={log.id || `history-${hIdx}`}
                      onClick={() => setExpandedWorkoutId(isExpanded ? null : log.id)}
                      className={`bg-[#0D0D15]/80 border p-4 rounded-3xl transition-all cursor-pointer ${isExpanded ? 'border-lime-500/50 ring-1 ring-lime-500/20' : 'border-zinc-900/60 hover:border-zinc-800'}`}
                    >
                      <div className="flex items-center justify-between mb-3 pb-3 border-b border-zinc-900/50">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center overflow-hidden border border-zinc-700">
                            {log.profiles?.avatar_url ? (
                              <img src={log.profiles.avatar_url} alt={log.profiles.full_name} className="w-full h-full object-cover" />
                            ) : (
                              <Users className="w-4 h-4 text-zinc-500" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-bold text-[13px] text-white">{log.profiles?.full_name}</h4>
                            <span className="text-[9px] text-zinc-500 uppercase tracking-widest">{new Date(log.completed_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lime-400 text-xs font-black italic">{log.calories_burned} KCAL</div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Dumbbell className="w-3.5 h-3.5 text-zinc-500" />
                          <span className="text-[12px] font-bold text-zinc-200">{log.name}</span>
                        </div>
                        <div className="flex items-center gap-3 text-zinc-500 text-[10px]">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span className="font-bold">{log.duration_minutes} min</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <ClipboardList className="w-3 h-3 text-zinc-500" />
                            <span className="font-bold">{totalSets} series</span>
                          </div>
                          <div>
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-lime-400" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-zinc-600" />
                            )}
                          </div>
                        </div>
                      </div>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden space-y-4 pt-4 mt-3 border-t border-zinc-900/50"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {exercisesData.map((ex, exIdx) => (
                              <div key={exIdx} className="space-y-1.5 animate-fade-in">
                                <h4 className="text-[10px] font-black uppercase text-zinc-300 italic tracking-wider">{ex.name}</h4>
                                {ex.sets.length > 0 ? (
                                  <div className="flex flex-wrap gap-1.5">
                                    {ex.sets.map((set, sIdx) => {
                                      const parts = set.split(':');
                                      const setNum = parts[0];
                                      const setDetail = parts[1] || '';
                                      
                                      return (
                                        <div key={sIdx} className="bg-zinc-900 border border-zinc-805 px-2.5 py-1.5 rounded-xl flex items-center gap-1.5">
                                          <span className="text-[8px] font-black text-lime-400">{setNum}</span>
                                          <span className="text-[9px] font-bold text-zinc-300">{setDetail}</span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <p className="text-[9px] text-zinc-600 italic">No registraron series</p>
                                )}
                              </div>
                            ))}
                            {log.notes && !log.notes.includes('[') && !log.notes.includes('{') && (
                              <div className="bg-zinc-900/50 rounded-xl p-2.5 border border-zinc-800/40">
                                <p className="text-[10px] text-zinc-400 italic">Notas: {log.notes}</p>
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}

                {historyCount > 10 && (
                  <div className="flex items-center justify-center gap-6 py-4">
                    <button 
                      disabled={historyPage === 0}
                      onClick={() => setHistoryPage(p => p - 1)}
                      className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 disabled:opacity-30"
                    >
                      <ChevronRight className="w-5 h-5 rotate-180" />
                    </button>
                    <span className="text-[11px] font-black uppercase text-zinc-500 tracking-widest">
                      Página {historyPage + 1}
                    </span>
                    <button 
                      disabled={(historyPage + 1) * 10 >= historyCount}
                      onClick={() => setHistoryPage(p => p + 1)}
                      className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 disabled:opacity-30"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      </div>

      {/* MODAL 1: REGISTRO / AGREGAR ALUMNO NUEVO */}
      <AnimatePresence>
        {isAddClientOpen && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
            {/* Background Blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddClientOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            
            {/* Sheet Content */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-full max-w-md bg-[#0D0D15] border-t sm:border border-zinc-900 rounded-t-[2.5rem] sm:rounded-3xl p-6 overflow-y-auto max-h-[90vh] shadow-2xl space-y-5"
            >
              <div className="flex justify-between items-center border-b border-zinc-900 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-lime-400/10 text-lime-400 rounded-xl flex items-center justify-center">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-black italic text-lg uppercase tracking-tighter">Registrar Alumno</h3>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Crear nueva cuenta desde celular</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsAddClientOpen(false)}
                  className="w-9 h-9 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center hover:bg-zinc-800 transition-all text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddClientSubmit} className="space-y-4">
                
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Nombre Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Gabriel García"
                    value={newClient.fullName}
                    onChange={(e) => setNewClient({...newClient, fullName: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl p-3.5 text-xs text-white focus:outline-none focus:border-zinc-800 placeholder-zinc-700 font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Correo Electrónico *</label>
                  <input
                    type="email"
                    required
                    placeholder="correo@ejemplo.com"
                    value={newClient.email}
                    onChange={(e) => setNewClient({...newClient, email: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl p-3.5 text-xs text-white focus:outline-none focus:border-zinc-800 placeholder-zinc-700 font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Contraseña Básica *</label>
                  <input
                    type="text"
                    required
                    value={newClient.password}
                    onChange={(e) => setNewClient({...newClient, password: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl p-3.5 text-xs text-white focus:outline-none focus:border-zinc-800 placeholder-zinc-700 font-mono"
                  />
                  <p className="text-[10px] text-zinc-500 font-semibold italic mt-1 leading-normal">
                    Se configura por defecto; el alumno podrá cambiar esta contraseña desde su app de forma segura.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase text-zinc-500 tracking-widest font-mono">Condición Física</label>
                    <select
                      value={newClient.fitnessLevel}
                      onChange={(e) => setNewClient({...newClient, fitnessLevel: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl p-3.5 text-xs text-zinc-300 focus:outline-none focus:border-zinc-800"
                    >
                      <option value="Principiante">Principiante</option>
                      <option value="Intermedio">Intermedio</option>
                      <option value="Avanzado">Avanzado</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase text-zinc-500 tracking-widest font-mono">Objetivo Principal</label>
                    <select
                      value={newClient.goal}
                      onChange={(e) => setNewClient({...newClient, goal: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl p-3.5 text-xs text-zinc-300 focus:outline-none focus:border-zinc-800"
                    >
                      <option value="Ganar Masa Muscular">Masa Muscular</option>
                      <option value="Perder Peso">Quemar Grasa</option>
                      <option value="Resistencia">Resistencia</option>
                      <option value="Fuerza Limpia">Fuerza Pura</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3 bg-zinc-950/60 p-4 border border-zinc-900 rounded-2xl mt-2 select-none">
                  <input
                    type="checkbox"
                    id="assignToMe"
                    checked={newClient.assignToMe}
                    onChange={(e) => setNewClient({...newClient, assignToMe: e.target.checked})}
                    className="w-4 h-4 rounded-xl border-zinc-800 accent-lime-400 bg-zinc-900 text-black flex-shrink-0"
                  />
                  <label htmlFor="assignToMe" className="text-xs text-zinc-300 font-bold uppercase tracking-wide cursor-pointer flex-1">
                    Asignar como Alumno mío automáticamente
                  </label>
                </div>

                <div className="pt-4 border-t border-zinc-900 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsAddClientOpen(false)}
                    className="flex-1 bg-zinc-900 hover:bg-zinc-850 py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest border border-zinc-850"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-3 text-black font-black uppercase tracking-widest text-xs py-3.5 rounded-2xl shadow-xl shadow-lime-500/10 min-w-[150px] flex items-center justify-center gap-2"
                    style={{ backgroundColor: settings?.primary_color || '#6366f1' }}
                  >
                    {submitting ? 'Agregando...' : 'Guardar Alumno'}
                    <p><Plus className="w-4 h-4 text-black stroke-[3px]" /></p>
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: CREACION COMPLETA DE RUTINA DESDE EL MOVIL */}
      <AnimatePresence>
        {isCreateRoutineOpen && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCreateRoutineOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md animate"
            />
            
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-full max-w-lg bg-[#0D0D15] border-t sm:border border-zinc-900 rounded-t-[2.5rem] sm:rounded-3xl p-6 overflow-hidden h-[90vh] sm:h-[85vh] shadow-2xl flex flex-col"
            >
              <div className="flex flex-col flex-1 overflow-hidden">
                <div className="flex justify-between items-center border-b border-zinc-900 pb-4 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-lime-400/10 text-lime-400 rounded-xl flex items-center justify-center">
                      <ClipboardList className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-black italic text-lg uppercase tracking-tighter">Crear Nueva Rutina</h3>
                      <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest font-mono">Diseñador Móvil para Entrenadores</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsCreateRoutineOpen(false)}
                    className="w-9 h-9 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-4 flex-1 overflow-y-auto pr-1">
                  
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block">Nombre Cautivador *</label>
                    <input
                      type="text"
                      required
                      placeholder="Hipertrofia Empujes A"
                      value={newRoutine.name}
                      onChange={(e) => setNewRoutine({...newRoutine, name: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl p-3.5 text-xs text-white focus:outline-none focus:border-zinc-800 placeholder-zinc-700 font-medium"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block">Categoría de Enfoque</label>
                      <select
                        value={newRoutine.category}
                        onChange={(e) => setNewRoutine({...newRoutine, category: e.target.value})}
                        className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl p-3.5 text-xs text-zinc-300 focus:outline-none focus:border-zinc-800"
                      >
                        <option value="Tren Superior">Tren Superior</option>
                        <option value="Tren Inferior">Tren Inferior</option>
                        <option value="Full Body">Full Body</option>
                        <option value="Cardio">Cardio / HIIT</option>
                        <option value="Core">Core / Fuerza Central</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block">Visibilidad</label>
                      <select
                        value={newRoutine.isPublic ? 'public' : 'private'}
                        onChange={(e) => setNewRoutine({...newRoutine, isPublic: e.target.value === 'public'})}
                        className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl p-3.5 text-xs text-zinc-300 focus:outline-none"
                      >
                        <option value="public">Pública (Cualquiera)</option>
                        <option value="private">Privada (Sólo mis alumnos)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase text-zinc-500 tracking-widest block">Instrucciones o Enfoque</label>
                    <input
                      type="text"
                      placeholder="Mantener descanso estricto de 60s y subir cargas con pirámide..."
                      value={newRoutine.description}
                      onChange={(e) => setNewRoutine({...newRoutine, description: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-900 rounded-2xl p-3.5 text-xs text-white focus:outline-none focus:border-zinc-800 placeholder-zinc-700 font-medium"
                    />
                  </div>

                  {/* EJERCICIOS A SELECCIONAR */}
                  <div className="space-y-3 pt-3 border-t border-zinc-900">
                    <div className="flex justify-between items-center">
                      <p className="text-[10px] font-black uppercase text-zinc-500 tracking-widest leading-none">Ejercicios de la Rutina ({selectedExercisesForRoutine.length})</p>
                    </div>

                    {/* Search Bar for Exercises */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Buscar ejercicios..."
                        value={exerciseSearch}
                        onChange={(e) => setExerciseSearch(e.target.value)}
                        className="w-full bg-zinc-950 text-[10px] font-semibold px-10 py-3 rounded-2xl border border-zinc-900 text-white placeholder-zinc-700 focus:outline-none focus:border-zinc-800 transition-all"
                      />
                    </div>

                    {/* Category Filter for Exercises */}
                    <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                      {muscleGroups.map(mg => (
                        <button
                          key={mg.id}
                          onClick={() => setExerciseCategoryFilter(mg.id)}
                          className={`whitespace-nowrap px-3 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest transition-all ${
                            exerciseCategoryFilter === mg.id 
                              ? 'bg-zinc-800 text-white border border-zinc-700' 
                              : 'bg-zinc-950 text-zinc-600 border border-zinc-900'
                          }`}
                        >
                          {mg.name}
                        </button>
                      ))}
                    </div>

                    {/* Exercise Selector search & scroll */}
                    <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-3 space-y-2 max-h-[40vh] overflow-y-auto custom-scrollbar">
                      <div className="space-y-2">
                        {filteredExercises.map(ex => {
                          const index = selectedExercisesForRoutine.findIndex(s => s.id === ex.id);
                          const isSelected = index !== -1;
                          return (
                            <div
                              key={ex.id}
                              onClick={() => {
                                if (isSelected) {
                                  setSelectedExercisesForRoutine(prev => prev.filter(s => s.id !== ex.id));
                                } else {
                                  setSelectedExercisesForRoutine(prev => [...prev, {
                                    id: ex.id,
                                    name: ex.name,
                                    category: ex.category || ex.muscle_group,
                                    sets: 4,
                                    reps: '12',
                                    rest_time: 60
                                  }]);
                                }
                              }}
                              className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer select-none transition-all ${
                                isSelected 
                                  ? 'bg-zinc-900 border-zinc-700 text-white shadow-xl shadow-black/20' 
                                  : 'bg-zinc-900/10 border-zinc-900/50 text-zinc-500 hover:border-zinc-800'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                {ex.image_url && ex.image_url.length > 5 ? (
                                  <div className="w-20 h-20 rounded-xl overflow-hidden border border-zinc-800 bg-black flex-shrink-0">
                                    <img src={ex.image_url} alt="" className="w-full h-full object-contain" />
                                  </div>
                                ) : (
                                  <div className="w-20 h-20 rounded-xl overflow-hidden border border-zinc-800 bg-black flex-shrink-0">
                                    <img src={getSafeExerciseImage(ex.image_url, ex.name, ex.category || ex.muscle_group)} alt="" className="w-full h-full object-contain" />
                                  </div>
                                )}
                                <div>
                                  <p className={`text-[11px] font-black uppercase tracking-tight leading-tight ${isSelected ? 'text-white' : 'text-zinc-400'}`}>
                                    {ex.name}
                                  </p>
                                  <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest mt-0.5">
                                    {ex.category || ex.muscle_group || 'Tren Superior'}
                                  </p>
                                </div>
                              </div>
                              <div className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${isSelected ? 'bg-lime-400' : 'bg-zinc-900 border border-zinc-800'}`}>
                                {isSelected ? <Check className="w-3.5 h-3.5 text-black stroke-[3px]" /> : <Plus className="w-3.5 h-3.5 text-zinc-700" />}
                              </div>
                            </div>
                          );
                        })}
                        {filteredExercises.length === 0 && (
                          <div className="py-8 text-center">
                            <p className="text-[10px] font-black uppercase text-zinc-700 tracking-widest">No se encontraron ejercicios</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Parameters Forms for Selected Exercises */}
                    {selectedExercisesForRoutine.length > 0 && (
                      <div className="space-y-3.5 mt-2.5">
                        <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest block font-mono">Configura Series & Repes:</p>
                        
                        {selectedExercisesForRoutine.map((ex, idx) => (
                          <div key={ex.id} className="bg-zinc-900/50 p-4 border border-zinc-900 rounded-3xl space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-[11px] font-bold text-[#00E5FF] uppercase tracking-wide">{idx + 1}. {ex.name}</span>
                              <button
                                type="button"
                                onClick={() => setSelectedExercisesForRoutine(prev => prev.filter(s => s.id !== ex.id))}
                                className="text-zinc-600 hover:text-red-400 text-xs font-bold"
                              >
                                Quitar
                              </button>
                            </div>

                            <div className="grid grid-cols-3 gap-2.5">
                              <div className="space-y-1">
                                <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest block font-mono">Series</span>
                                <input
                                  type="number"
                                  value={ex.sets}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setSelectedExercisesForRoutine(prev => prev.map(s => s.id === ex.id ? { ...s, sets: val } : s));
                                  }}
                                  className="w-full bg-zinc-950 border border-zinc-900 rounded-xl p-2 text-center text-xs font-black text-white"
                                />
                              </div>
                              <div className="space-y-1">
                                <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest block font-mono">Repeticiones</span>
                                <input
                                  type="text"
                                  value={ex.reps}
                                  placeholder="12 o 12-10-8"
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setSelectedExercisesForRoutine(prev => prev.map(s => s.id === ex.id ? { ...s, reps: val } : s));
                                  }}
                                  className="w-full bg-zinc-950 border border-zinc-900 rounded-xl p-2 text-center text-xs font-semibold text-white"
                                />
                              </div>
                              <div className="space-y-1">
                                <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest block font-mono">Descanso (s)</span>
                                <input
                                  type="number"
                                  value={ex.rest_time}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setSelectedExercisesForRoutine(prev => prev.map(s => s.id === ex.id ? { ...s, rest_time: val } : s));
                                  }}
                                  className="w-full bg-zinc-950 border border-zinc-900 rounded-xl p-2 text-center text-xs font-black text-white"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                  </div>

                </div>
              </div>

              {/* Botones de acción inferiores */}
              <div className="pt-4 border-t border-zinc-900 flex gap-3 mt-4 flex-shrink-0 bg-[#0D0D15]">
                <button
                  type="button"
                  onClick={() => setIsCreateRoutineOpen(false)}
                  className="flex-1 bg-zinc-900 hover:bg-zinc-850 py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest border border-zinc-850"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleCreateRoutineSubmit}
                  disabled={submitting}
                  className="flex-3 text-black font-black uppercase tracking-widest text-xs py-3.5 rounded-2xl font-semibold flex items-center justify-center gap-2"
                  style={{ backgroundColor: settings?.primary_color || '#6366f1' }}
                >
                  {submitting ? 'Guardando...' : 'Crear Rutina'}
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL / DRAWER DETALLE DE ALUMNO SELECCIONADO */}
      <AnimatePresence>
        {selectedClient && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedClient(null)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
            />

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-full max-w-lg bg-[#0D0D15] border-t sm:border border-zinc-900 rounded-t-[2.5rem] sm:rounded-3xl p-6 h-[95vh] sm:h-[85vh] overflow-y-auto flex flex-col"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-4.5">
                  {selectedClient.avatar_url ? (
                    <img src={selectedClient.avatar_url} className="w-16 h-16 rounded-2xl border border-zinc-800 object-cover" alt="" />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-500 font-bold flex items-center justify-center text-xl">
                      {(selectedClient.full_name || 'A')[0].toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h3 className="font-black italic text-2xl uppercase tracking-tighter text-white">
                      {selectedClient.full_name || 'Alumno'}
                    </h3>
                    <p className="text-[11px] text-zinc-500 font-bold tracking-widest mt-0.5 uppercase">
                      {selectedClient.email}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedClient(null)}
                  className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                  <div className="bg-zinc-950/50 border border-zinc-900 p-4 rounded-3xl">
                    <p className="text-[9px] font-black uppercase text-zinc-600 tracking-widest">Nivel Fitness</p>
                    <p className="text-sm font-bold text-zinc-200 mt-1">{selectedClient.fitness_level || '--'}</p>
                  </div>
                  <div className="bg-zinc-950/50 border border-zinc-900 p-4 rounded-3xl">
                    <p className="text-[9px] font-black uppercase text-zinc-600 tracking-widest">Objetivo</p>
                    <p className="text-sm font-bold text-zinc-200 mt-1 truncate">{selectedClient.goal || 'General'}</p>
                  </div>
                  <div className="bg-zinc-950/50 border border-zinc-900 p-4 rounded-3xl">
                    <p className="text-[9px] font-black uppercase text-zinc-600 tracking-widest">Altura / Edad</p>
                    <p className="text-sm font-bold text-zinc-200 mt-1">
                      {selectedClient.height_cm ? `${selectedClient.height_cm}cm` : '--'} / {selectedClient.age ? `${selectedClient.age}a` : '--'}
                    </p>
                  </div>
                   <div className="bg-zinc-950/50 border border-zinc-900 p-4 rounded-3xl">
                    <p className="text-[9px] font-black uppercase text-zinc-600 tracking-widest">Membresía</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className={`w-2 h-2 rounded-full ${selectedClient.subscriptions?.some((s:any) => s.status === 'active') ? 'bg-lime-400' : 'bg-red-500'}`} />
                      <span className="text-xs font-bold text-zinc-400 italic uppercase">
                        {selectedClient.subscriptions?.some((s:any) => s.status === 'active') ? 'Activa' : 'Sin plan'}
                      </span>
                    </div>
                  </div>
              </div>

              <div className="space-y-6 flex-1 pr-1">
                {/* Coaching Status */}
                <div className="bg-zinc-900 p-6 rounded-[2.5rem] border border-zinc-900 space-y-4">
                  <p className="text-[11px] font-black uppercase text-zinc-400 tracking-widest flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-lime-400" />
                    Estado de Entrenamiento
                  </p>
                  
                  {selectedClient.coach_id === loggedProfile?.id ? (
                    <div className="space-y-4">
                      <div className="bg-lime-400/5 border border-lime-400/20 p-4 rounded-2xl flex items-center gap-3">
                         <div className="w-8 h-8 rounded-full bg-lime-400 flex items-center justify-center text-black">
                            <Check className="w-5 h-5 stroke-[3px]" />
                         </div>
                         <p className="text-xs font-bold text-lime-400 uppercase tracking-widest">¡Eres su Coach Oficial!</p>
                      </div>
                      <button
                        onClick={() => handleAssignToMe(selectedClient.id, false)}
                        disabled={submitting}
                        className="w-full bg-zinc-950 hover:bg-red-500/10 border border-red-500/10 text-red-500 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all"
                      >
                        {submitting ? 'Cambiando...' : 'Retirar de mis alumnos'}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {selectedClient.coach_id ? (
                        <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-900">
                          <p className="text-xs text-zinc-500 font-bold italic text-center">
                            Ya tiene otro coach asignado.
                          </p>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleAssignToMe(selectedClient.id, true)}
                          disabled={submitting}
                          className="w-full py-5 rounded-[1.5rem] flex items-center justify-center gap-3 font-black uppercase tracking-widest text-xs transition-all active:scale-[0.98] shadow-2xl shadow-zinc-100/5 bg-zinc-100 text-black"
                        >
                          {submitting ? 'Asignando...' : 'Asignarme como su Coach'}
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Seguimiento de Progreso (Historial del Alumno) */}
                {selectedClient.coach_id === loggedProfile?.id && (
                  <div className="bg-zinc-900 p-6 rounded-[2.5rem] border border-zinc-900 space-y-4">
                    {/* Live Session Alert if active */}
                    {activeSessions.some(s => s.user_id === selectedClient.id) && (
                      <div className="bg-red-500/10 border border-red-500/20 p-5 rounded-2xl flex items-center gap-4 animate-pulse mb-2">
                        <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center">
                          <Activity className="w-6 h-6 text-red-500" />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-start">
                            <h5 className="text-[10px] font-black text-red-500 uppercase tracking-widest">Entrenando Ahora</h5>
                            {activeSessions.find(s => s.user_id === selectedClient.id)?.notes?.startsWith('[PAUSADO]') ? (
                              <span className="text-[8px] font-black uppercase tracking-[0.2em] bg-amber-500 text-black px-2 py-0.5 rounded animate-pulse">Pausado</span>
                            ) : (
                              <span className="text-[8px] font-black uppercase tracking-[0.2em] bg-lime-500 text-black px-2 py-0.5 rounded">En Marcha</span>
                            )}
                          </div>
                          <p className="text-xs text-white font-bold mt-0.5">
                            {activeSessions.find(s => s.user_id === selectedClient.id)?.name}
                          </p>
                          <div className="text-[8px] text-zinc-400 mt-2 font-mono italic bg-zinc-950/50 p-3 rounded-2xl border border-zinc-800 space-y-1.5">
                            {activeSessions.find(s => s.user_id === selectedClient.id)?.notes?.replace('[PAUSADO] ', '').replace('[ACTIVO] ', '').split(' | ').map((line: string, i: number) => (
                              <div key={i} className="flex flex-col">
                                <span className="text-zinc-200 font-bold">{line.split(' {')[0]}</span>
                                <span className="text-[7.5px] text-zinc-500">{line.split(' {')[1]?.replace('}', '')}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    <p className="text-[11px] font-black uppercase text-zinc-400 tracking-widest flex items-center gap-2">
                      <Activity className="w-4 h-4 text-lime-400" />
                      Progreso Reciente
                    </p>
                    
                    {selectedClientHistory.length > 0 ? (
                      <div className="space-y-3">
                        {selectedClientHistory.map(log => {
                          const isExpanded = expandedWorkoutId === log.id;
                          const exercisesData = log.notes ? log.notes.split(' | ').map((exStr: string) => {
                            let name = exStr;
                            let sets: string[] = [];
                            
                            const bracketMatch = exStr.match(/(.+) \[(.+)\]/);
                            if (bracketMatch) {
                              name = bracketMatch[1];
                              sets = bracketMatch[2].split(', ').map(s => s.trim());
                            } else {
                              const curlyMatch = exStr.match(/(.+) \{(.+)\}/);
                              if (curlyMatch) {
                                name = curlyMatch[1];
                                sets = curlyMatch[2].split(', ').map(s => s.trim());
                              }
                            }
                            
                            name = name.replace('[PAUSADO] ', '').replace('[ACTIVO] ', '').trim();
                            return { name, sets };
                          }) : [];

                          const exerciseCount = exercisesData.length;
                          const totalSets = exercisesData.reduce((acc, ex) => acc + ex.sets.length, 0);

                          return (
                            <div 
                              key={log.id} 
                              onClick={() => setExpandedWorkoutId(isExpanded ? null : log.id)}
                              className={`bg-zinc-950 p-4 border rounded-2xl cursor-pointer transition-all ${isExpanded ? 'border-lime-500/50 bg-zinc-900/40 ring-1 ring-lime-500/20' : 'border-zinc-800 hover:border-zinc-700'}`}
                            >
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                   <p className="text-xs font-black text-white uppercase tracking-tight">{log.name}</p>
                                   <span className="text-[9px] text-zinc-500 font-mono">
                                     {new Date(log.completed_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}
                                   </span>
                                </div>
                                <div className="flex flex-col items-end">
                                   <span className="text-[10px] text-lime-400 font-black italic">{log.calories_burned} KCAL</span>
                                   <span className="text-[9px] text-zinc-500 font-mono">{log.duration_minutes} MIN</span>
                                </div>
                              </div>
                              
                              <div className="flex gap-4 pt-2 border-t border-zinc-900 text-[10px] text-zinc-400 font-mono">
                                <div className="flex items-center gap-1">
                                  <Dumbbell className="w-3.5 h-3.5 text-zinc-500" />
                                  <span>{exerciseCount} ejcs</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <ClipboardList className="w-3.5 h-3.5 text-zinc-500" />
                                  <span>{totalSets} series</span>
                                </div>
                                <div className="ml-auto">
                                  {isExpanded ? (
                                    <ChevronDown className="w-4 h-4 text-lime-400" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4 text-zinc-600" />
                                  )}
                                </div>
                              </div>

                              <AnimatePresence>
                                {isExpanded && (
                                  <motion.div 
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="overflow-hidden space-y-4 pt-4 mt-2 border-t border-zinc-900/50"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {exercisesData.map((ex, exIdx) => (
                                      <div key={exIdx} className="space-y-1.5 animate-fade-in">
                                        <h4 className="text-[10px] font-black uppercase text-zinc-300 italic tracking-wider">{ex.name}</h4>
                                        {ex.sets.length > 0 ? (
                                          <div className="flex flex-wrap gap-1.5">
                                            {ex.sets.map((set, sIdx) => {
                                              const parts = set.split(':');
                                              const setNum = parts[0];
                                              const setDetail = parts[1] || '';
                                              
                                              return (
                                                <div key={sIdx} className="bg-zinc-900 border border-zinc-805 px-2.5 py-1.5 rounded-xl flex items-center gap-1.5">
                                                  <span className="text-[8px] font-black text-lime-400">{setNum}</span>
                                                  <span className="text-[9px] font-bold text-zinc-300">{setDetail}</span>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        ) : (
                                          <p className="text-[9px] text-zinc-600 italic">No registraron series</p>
                                        )}
                                      </div>
                                    ))}
                                    {log.notes && !log.notes.includes('[') && !log.notes.includes('{') && (
                                      <div className="bg-zinc-900/50 rounded-xl p-2.5 border border-zinc-800/40">
                                        <p className="text-[10px] text-zinc-400 italic">Notas: {log.notes}</p>
                                      </div>
                                    )}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-6 bg-zinc-950/30 rounded-2xl border border-zinc-800/50 border-dashed">
                        <p className="text-[10px] text-zinc-600 italic">Sin registros de actividad reciente.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Evolución Física (Métricas) */}
                {selectedClient.coach_id === loggedProfile?.id && (
                  <div className="bg-zinc-900 p-6 rounded-[2.5rem] border border-zinc-900 space-y-4">
                    <p className="text-[11px] font-black uppercase text-zinc-400 tracking-widest flex items-center gap-2">
                      <Target className="w-4 h-4 text-orange-400" />
                      Evolución Física
                    </p>
                    
                    {selectedClientMetrics.length > 0 ? (
                      <div className="grid grid-cols-2 gap-3">
                         <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800">
                             <p className="text-[9px] font-black text-zinc-500 uppercase">Peso Actual</p>
                             <p className="text-xl font-black italic text-white mt-1">{selectedClientMetrics[0].weight_kg} <span className="text-[10px] not-italic text-zinc-600">KG</span></p>
                         </div>
                         <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800">
                             <p className="text-[9px] font-black text-zinc-500 uppercase">% Grasa</p>
                             <p className="text-xl font-black italic text-white mt-1">{selectedClientMetrics[0].body_fat_percentage || '--'} <span className="text-[10px] not-italic text-zinc-600">%</span></p>
                         </div>
                         {selectedClientMetrics.length > 1 && (
                            <div className="col-span-2 pt-2">
                               <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest text-center mb-3">Últimas mediciones</p>
                               <div className="space-y-2">
                                  {selectedClientMetrics.slice(1, 4).map((m, idx) => (
                                     <div key={idx} className="flex justify-between text-[10px] font-medium text-zinc-500 border-t border-zinc-900 pt-2">
                                        <span>{new Date(m.recorded_at).toLocaleDateString()}</span>
                                        <span className="font-bold text-zinc-400">{m.weight_kg} KG</span>
                                     </div>
                                  ))}
                               </div>
                            </div>
                         )}
                      </div>
                    ) : (
                      <div className="text-center py-6 bg-zinc-950/30 rounded-2xl border border-zinc-800/50 border-dashed">
                        <p className="text-[10px] text-zinc-600 italic">No hay mediciones físicas registradas.</p>
                      </div>
                    )}
                  </div>
                )}
                {selectedClient.coach_id === loggedProfile?.id && (
                  <div className="bg-zinc-900 p-6 rounded-[2.5rem] border border-zinc-900 space-y-4">
                    <p className="text-[11px] font-black uppercase text-zinc-400 tracking-widest flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-emerald-400" />
                      Rutinas Asignadas ({selectedClientRoutines.length})
                    </p>
                    
                    {selectedClientRoutines.length > 0 ? (
                      <div className="space-y-3">
                        {selectedClientRoutines.map(r => (
                          <div key={r.id} className="bg-zinc-950 p-4 border border-zinc-800 rounded-2xl flex items-center justify-between">
                            <div>
                              <p className="text-xs font-bold text-white">{r.name}</p>
                              <p className="text-[9px] text-zinc-600 font-mono mt-0.5">{r.routine_exercises?.length || 0} EJERCICIOS</p>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={async () => {
                                  const ok = await askConfirmation(
                                    'Retirar Rutina',
                                    `¿Seguro que deseas quitar la rutina "${r.name}" a este alumno? Se removerá de sus rutinas actuales, pero su historial de entrenamientos completados seguirá totalmente intacto.`
                                  );
                                  if (!ok) return;
                                  
                                  try {
                                    await routineService.deleteRoutine(r.id);
                                    loadClientRoutines(selectedClient.id);
                                    showToast('Rutina retirada del alumno', 'success');
                                  } catch (e: any) {
                                    showToast(e.message, 'error');
                                  }
                                }}
                                className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center text-red-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 bg-zinc-950/30 rounded-2xl border border-zinc-800/50 border-dashed">
                        <p className="text-[10px] text-zinc-600 italic">No tiene rutinas asignadas todavía.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Routine Assignment */}
                {selectedClient.coach_id === loggedProfile?.id && (
                  <div className="bg-zinc-900 p-6 rounded-[2.5rem] border border-zinc-900 space-y-4">
                    <p className="text-[11px] font-black uppercase text-zinc-400 tracking-widest flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      Asignar Rutina del Catálogo
                    </p>
                    
                    {routines.length > 0 ? (
                      <div className="space-y-2">
                        {routines.map(r => (
                          <button 
                            key={r.id}
                            disabled={submitting}
                            onClick={async () => {
                              // Check if user already has a routine with this name
                              const exists = selectedClientRoutines.some(cr => cr.name.toLowerCase() === r.name.toLowerCase());
                              if (exists) {
                                showToast(`El alumno ya tiene una rutina llamada "${r.name}"`, 'error');
                                return;
                              }

                              const ok = await askConfirmation(
                                'Asignar Rutina',
                                `¿Deseas asignar la rutina "${r.name}" a este alumno? Se creará una copia personalizada para él.`
                              );
                              if (!ok) return;

                              try {
                                setSubmitting(true);
                                const newR = await routineService.create({
                                  name: r.name,
                                  description: r.description,
                                  category: r.category,
                                  is_public: false,
                                  user_id: selectedClient.id,
                                  coach_id: loggedProfile?.id
                                });
                                
                                if (r.routine_exercises) {
                                  const exPayload = r.routine_exercises.map((re: any, idx: number) => ({
                                    exercise_id: re.exercise?.id || re.exercise_id,
                                    sets: re.sets,
                                    reps: re.reps,
                                    rest_time: re.rest_time || 60,
                                    order_index: idx
                                  }));
                                  await routineService.addExercisesToRoutine(newR.id, exPayload);
                                }
                                showToast(`Asignada: ${r.name}`, 'success');
                                loadClientRoutines(selectedClient.id);
                              } catch (err: any) {
                                showToast(err.message, 'error');
                              } finally {
                                setSubmitting(false);
                              }
                            }}
                            className="w-full p-4 bg-zinc-950 border border-zinc-900/50 rounded-2xl flex items-center justify-between text-left group hover:border-zinc-700 transition-all active:scale-95"
                          >
                            <div className="flex items-center gap-3">
                               <div className="w-2 h-2 rounded-full bg-zinc-800" />
                               <div>
                                  <p className="text-[12px] font-bold text-zinc-100">{r.name}</p>
                                  <p className="text-[9px] text-zinc-600 uppercase tracking-widest font-mono line-clamp-1">{r.category}</p>
                               </div>
                            </div>
                            <Plus className="w-4 h-4 text-zinc-800 group-hover:text-zinc-400 transition-all" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-[10px] text-zinc-500 italic">No tienes rutinas creadas para asignar.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-6 border-t border-zinc-900 mt-6 pb-2">
                <button
                  onClick={() => setSelectedClient(null)}
                  className="w-full bg-zinc-900 text-zinc-500 py-4.5 rounded-2xl text-[11px] font-black uppercase tracking-widest border border-zinc-800 active:scale-95 transition-all shadow-xl shadow-black/80"
                >
                  Cerrar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL DE CONFIRMACIÓN CUSTOM (Sandboxed Safe) */}
      <AnimatePresence>
        {confirmModal.show && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => confirmModal.onResolve(false)}
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-xs bg-[#0D0D15] border border-zinc-800 rounded-[2rem] p-6 shadow-2xl space-y-4"
            >
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-zinc-900 rounded-2xl flex items-center justify-center mx-auto mb-2">
                   <AlertCircle className="w-6 h-6 text-zinc-400" />
                </div>
                <h3 className="text-lg font-black italic uppercase tracking-tighter text-white">{confirmModal.title}</h3>
                <p className="text-[11px] text-zinc-500 font-bold uppercase tracking-widest">{confirmModal.message}</p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => confirmModal.onResolve(false)}
                  className="flex-1 py-3.5 rounded-2xl bg-zinc-900 text-zinc-500 text-[10px] font-black uppercase tracking-widest border border-zinc-800"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => confirmModal.onResolve(true)}
                  className="flex-1 py-3.5 rounded-2xl bg-white text-black text-[10px] font-black uppercase tracking-widest hover:bg-zinc-200 transition-all shadow-lg"
                >
                  Confirmar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
