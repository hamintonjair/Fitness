import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { useWorkoutStore } from '../../store/useWorkoutStore';
import { metricsService, BodyMetric } from '../../services/metricsService';
import { settingsService } from '../../services/settingsService';
import { routineService } from '../../services/routineService';
import { billingService, Payment, Subscription } from '../../services/billingService';
import { User, Settings, TrendingUp, Calendar, Plus, Scale, Target, Activity, CreditCard, ChevronRight, AlertTriangle, LogOut, Check, X, Clock, Flame, HelpCircle, ClipboardList, Sun, Moon, ShoppingBag, Receipt } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LineChart, Line, ResponsiveContainer, YAxis, Tooltip, XAxis } from 'recharts';
import { useNavigate, useLocation } from 'react-router-dom';

export function Profile() {
  const navigate = useNavigate();
  const { profile, signOut, updateProfile, updateEmail, updatePassword, deleteAccount } = useAuthStore();
  const { isActive, finishWorkout } = useWorkoutStore();
  const [metrics, setMetrics] = useState<BodyMetric[]>([]);
  const [stats, setStats] = useState({ total_workouts: 0, total_calories: 0, total_minutes: 0 });
  const [routines, setRoutines] = useState<any[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [showAddMetric, setShowAddMetric] = useState(false);
  const [showHealthProfile, setShowHealthProfile] = useState(false);
  const [showBilling, setShowBilling] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  
  const [newWeight, setNewWeight] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [mobileTheme, setMobileTheme] = useState<string>(() => {
    return localStorage.getItem('flexflow-mobile-theme-mode') || 'dark';
  });

  const isParticular = localStorage.getItem('flexflow-experience-type') === 'particular';

  useEffect(() => {
    const onMobileThemeChanged = (e: any) => {
      setMobileTheme(e.detail || localStorage.getItem('flexflow-mobile-theme-mode') || 'dark');
    };
    window.addEventListener('mobile-theme-changed', onMobileThemeChanged);
    return () => {
      window.removeEventListener('mobile-theme-changed', onMobileThemeChanged);
    };
  }, []);
  
  const [healthData, setHealthData] = useState({
    height: profile?.height_cm || '',
    age: profile?.age || '',
    gender: profile?.gender || 'male',
    activity: profile?.activity_level || 'moderate'
  });

  const [editName, setEditName] = useState(profile?.full_name || '');
  const [editEmail, setEditEmail] = useState(profile?.email || '');
  const [editBirthDate, setEditBirthDate] = useState(profile?.birth_date || '');
  const [editPhone, setEditPhone] = useState(profile?.phone || '');
  const [newPassword, setNewPassword] = useState('');

  const [settings, setSettings] = useState<any>(settingsService.getLocalSettings());
  const [showBlockedMsg, setShowBlockedMsg] = useState(false);

  useEffect(() => {
    if (profile) {
      setEditName(profile.full_name || '');
      setEditEmail(profile.email || '');
      setEditBirthDate(profile.birth_date || '');
      setEditPhone(profile.phone || '');
      setHealthData({
        height: profile.height_cm || '',
        age: profile.age || '',
        gender: profile.gender || 'male',
        activity: profile.activity_level || 'moderate'
      });
    }
  }, [profile]);

  const location = useLocation();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('openSettings') === 'true') {
      setShowSettings(true);
    }
  }, [location]);

  useEffect(() => {
    const isAnyModalOpen = showAddMetric || showHealthProfile || showBilling || showSettings || showDeleteConfirm || showLogoutConfirm;
    if (isAnyModalOpen) {
      window.dispatchEvent(new CustomEvent('mobile-modal-state', { detail: { open: true } }));
    } else {
      window.dispatchEvent(new CustomEvent('mobile-modal-state', { detail: { open: false } }));
    }
    return () => {
      window.dispatchEvent(new CustomEvent('mobile-modal-state', { detail: { open: false } }));
    };
  }, [showAddMetric, showHealthProfile, showBilling, showSettings, showDeleteConfirm, showLogoutConfirm]);

  useEffect(() => {
    async function loadData() {
      try {
        const [data, s, workoutStats, sub, userPayments, allRoutines] = await Promise.all([
          metricsService.getMetrics(),
          settingsService.getSettings(),
          routineService.getWorkoutStats(),
          billingService.getUserSubscription(),
          billingService.getUserPayments(),
          routineService.getRoutines()
        ]);
        setMetrics(data);
        setSettings(s);
        setStats(workoutStats);
        setSubscription(sub);
        setPayments(userPayments);
        
        // Filter routines for this user
        if (profile?.id) {
          const myRoutines = (allRoutines || []).filter((r: any) => r.user_id === profile.id);
          setRoutines(myRoutines);
        }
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

  const handleSettingsClick = () => {
    if (settings?.allow_profile_edit === false) {
      setShowBlockedMsg(true);
      setTimeout(() => setShowBlockedMsg(false), 3000);
      return;
    }
    setShowSettings(true);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    try {
      if (editName !== profile?.full_name || editBirthDate !== profile?.birth_date || editPhone !== profile?.phone) {
        await updateProfile({ 
          full_name: editName,
          birth_date: editBirthDate || null,
          phone: editPhone || null
        });
      }
      if (editEmail && editEmail !== profile?.email) {
        await updateEmail(editEmail);
        alert('Se ha enviado un correo de confirmación a tu nueva dirección.');
      }
      if (newPassword) {
        if (newPassword.length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres.');
        await updatePassword(newPassword);
        setNewPassword('');
        alert('Contraseña actualizada correctamente.');
      }
      setShowSettings(false);
    } catch (error: any) {
      alert(error.message || 'Error al actualizar perfil');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteAccount = async () => {
    setUpdating(true);
    try {
      await deleteAccount();
    } catch (error: any) {
      alert(error.message || 'Error al eliminar cuenta');
    } finally {
      setUpdating(false);
    }
  };

  const handleAddMetric = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWeight) return;
    try {
      const weight = parseFloat(newWeight);
      const newMetric = await metricsService.addMetric({ weight_kg: weight });
      setMetrics([newMetric, ...metrics]);
      setNewWeight('');
      setShowAddMetric(false);
    } catch (error) {
      console.error(error);
    }
  };

  const handleUpdateHealth = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await updateProfile({
        height_cm: Number(healthData.height),
        age: Number(healthData.age),
        gender: healthData.gender as any,
        activity_level: healthData.activity as any
      });
      setShowHealthProfile(false);
    } catch (error: any) {
      alert(error.message || 'Error al actualizar perfil de salud');
    } finally {
      setUpdating(false);
    }
  };

  const chartData = metrics.slice().reverse().map(m => ({
    date: new Date(m.recorded_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
    weight: m.weight_kg
  }));

  const handleLogoutClick = () => {
    if (isActive) {
      setShowLogoutConfirm(true);
    } else {
      signOut();
    }
  };

  const confirmLogout = () => {
    localStorage.removeItem('flexflow-active-exercises');
    localStorage.removeItem('flexflow-active-routine');
    localStorage.removeItem('flexflow-active-routine-id');
    finishWorkout();
    signOut();
  };

  const getRemainingDays = () => {
    if (!subscription?.current_period_end) return 0;
    const diffMs = new Date(subscription.current_period_end).getTime() - Date.now();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };
  const remainingDays = getRemainingDays();

  const getFormattedEnd = () => {
    if (!subscription?.current_period_end) return 'Sin fecha registrada';
    return new Date(subscription.current_period_end).toLocaleDateString('es-ES', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    });
  };

  return (
    <div className="p-6 space-y-8 min-h-screen bg-transparent">
      {/* Profile Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-[2rem] bg-zinc-900 border border-zinc-800 flex items-center justify-center overflow-hidden">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <User className="w-8 h-8 text-zinc-700" />
            )}
          </div>
          <div>
            <h1 className="text-2xl font-black italic uppercase tracking-tighter text-white">{profile?.full_name || 'Atleta'}</h1>
            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
              {profile?.role === 'coach' ? 'Entrenador' : profile?.role === 'admin' ? 'Administrador' : `Miembro desde ${profile?.created_at ? new Date(profile.created_at).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }) : 'Reciente'}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Botón de alternancia de tema independiente para la App Móvil */}
          <button 
            onClick={() => {
              const current = localStorage.getItem('flexflow-mobile-theme-mode') || 'dark';
              const next = current === 'light' ? 'dark' : 'light';
              localStorage.setItem('flexflow-mobile-theme-mode', next);
              window.dispatchEvent(new CustomEvent('mobile-theme-changed', { detail: next }));
              setMobileTheme(next);
            }}
            className="p-3 bg-zinc-900 border border-zinc-800 rounded-2xl text-zinc-500 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
            title="Alternar Tema Claro/Oscuro"
            type="button"
          >
            {mobileTheme === 'light' ? (
              <Moon className="w-5 h-5 text-indigo-500 fill-indigo-500/10" />
            ) : (
              <Sun className="w-5 h-5 text-amber-400 fill-amber-400/20" />
            )}
          </button>

          <div className="relative">
            <button 
              onClick={handleSettingsClick}
              className="p-3 bg-zinc-900 border border-zinc-800 rounded-2xl text-zinc-500 hover:text-white transition-colors"
            >
              <Settings className="w-5 h-5" />
            </button>
            
            <AnimatePresence>
              {showBlockedMsg && (
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="absolute right-0 top-14 w-48 bg-red-500 text-white p-3 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-xl shadow-red-500/20 z-50 text-center leading-tight"
                >
                  Edición deshabilitada por administración
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Subscription Card */}
      <div className="p-6 rounded-[2.5rem] shadow-xl space-y-6"
           style={{ 
             background: `linear-gradient(135deg, ${settings?.primary_color || '#6366f1'}, ${settings?.primary_color || '#6366f1'}CC)`,
             boxShadow: `0 20px 40px ${(settings?.primary_color || '#6366f1')}33` 
           }}>
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className="text-[10px] font-black uppercase tracking-widest text-white/70">Suscripción Actual</p>
            <h3 className="text-xl font-black text-white italic uppercase tracking-tight drop-shadow-sm">
              {subscription?.plan_type === 'yearly' ? 'Monster Elite Anual' : 
               subscription?.plan_type === 'biweekly' ? 'Membresía 15 Días' :
               subscription?.plan_type === 'daily' ? 'Pase por Día' :
               subscription?.plan_type === 'hourly' ? 'Por Horas' : 'Monster'}
            </h3>
          </div>
          <div className="px-3 py-1 bg-black/80 backdrop-blur-md text-white text-[9px] font-black uppercase tracking-[0.2em] rounded-full border border-white/10 shadow-sm">
            {subscription?.status === 'active' ? 'VIP ELITE' : 'PENDIENTE'}
          </div>
        </div>
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-white drop-shadow-sm" />
            <span className="text-[11px] font-bold text-white/95 uppercase drop-shadow-sm">
              {subscription?.current_period_end 
                ? (() => {
                    const diffMs = new Date(subscription.current_period_end).getTime() - Date.now();
                    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
                    const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
                    
                    if (diffHours <= 48 && diffHours > 0) {
                      return `Vence en ${diffHours} horas`;
                    }
                    return diffDays > 0 ? `Vence en ${diffDays} días` : 'Vencida';
                  })()
                : 'Sin suscripción activa'}
            </span>
          </div>
          <button 
            onClick={() => setShowBilling(true)}
            className="bg-black text-white px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all"
          >
            Gestionar
          </button>
        </div>
      </div>

      {/* Metrics Section */}
      <div className="space-y-4">
        {/* Metrics Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black italic uppercase tracking-tighter">Mi Progreso</h2>
          <div className="flex gap-4">
            <button 
              onClick={() => setShowHealthProfile(true)}
              className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500"
            >
              <Target className="w-4 h-4" />
              Metas
            </button>
            <button 
              onClick={() => setShowAddMetric(true)}
              className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest"
              style={{ color: settings?.primary_color || '#6366f1' }}
            >
              <Plus className="w-4 h-4" />
              Log Peso
            </button>
          </div>
        </div>

        {/* Health Stats Card */}
        <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-[2.5rem] flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-lime-400/10 rounded-2xl flex items-center justify-center border border-lime-400/20">
              <Activity className="w-6 h-6 text-lime-400" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Perfil de Salud</p>
              <p className="text-sm font-bold text-white uppercase italic">
                {profile?.height_cm ? `${profile.height_cm}cm • ${profile.age} años` : 'Configurar Perfil'}
              </p>
            </div>
          </div>
          <button 
            onClick={() => setShowHealthProfile(true)}
            className="text-[9px] font-black uppercase tracking-[0.2em] text-lime-400/50 hover:text-lime-400"
          >
            Editar
          </button>
        </div>

        {/* Weight Chart */}
        <div className="h-48 bg-zinc-900/50 border border-zinc-800 rounded-[2.5rem] p-6">
          {loading ? (
            <div className="h-full w-full bg-zinc-800/30 animate-pulse rounded-2xl" />
          ) : chartData.length > 1 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <defs>
                  <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={settings?.primary_color || '#6366f1'} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={settings?.primary_color || '#6366f1'} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <YAxis hide domain={['dataMin - 2', 'dataMax + 2']} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '12px' }}
                  labelStyle={{ display: 'none' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="weight" 
                  stroke={settings?.primary_color || '#6366f1'} 
                  strokeWidth={4} 
                  dot={{ r: 6, fill: settings?.primary_color || '#6366f1', strokeWidth: 0 }}
                  activeDot={{ r: 8 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-zinc-600 font-bold uppercase text-[10px] tracking-widest text-center px-8">
              Registra mas medidas para ver tu gráfica de progreso
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-[2rem] space-y-2">
            <div className="flex items-center gap-2 text-zinc-500">
              <Scale className="w-4 h-4" />
              <span className="text-[9px] font-black uppercase tracking-widest">Peso Actual</span>
            </div>
            <p className="text-2xl font-black text-white italic">{metrics[0]?.weight_kg || '--'} <span className="text-xs text-zinc-500 not-italic">KG</span></p>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-[2rem] space-y-2">
            <div className="flex items-center gap-2 text-zinc-500">
              <Activity className="w-4 h-4" />
              <span className="text-[9px] font-black uppercase tracking-widest">Entrenamientos</span>
            </div>
            <p className="text-2xl font-black italic" style={{ color: settings?.primary_color || '#6366f1' }}>{stats.total_workouts} <span className="text-xs text-zinc-500 not-italic">SES</span></p>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-[2rem] space-y-2">
            <div className="flex items-center gap-2 text-zinc-500">
              <Clock className="w-4 h-4" />
              <span className="text-[9px] font-black uppercase tracking-widest">Tiempo Total</span>
            </div>
            <p className="text-2xl font-black text-white italic">{stats.total_minutes} <span className="text-xs text-zinc-500 not-italic">MIN</span></p>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-[2rem] space-y-2">
            <div className="flex items-center gap-2 text-zinc-500">
              <Flame className="w-4 h-4" />
              <span className="text-[9px] font-black uppercase tracking-widest">Calorías</span>
            </div>
            <p className="text-2xl font-black text-white italic">{stats.total_calories} <span className="text-xs text-zinc-500 not-italic">KCAL</span></p>
          </div>
        </div>
      </div>

      {/* My Routines Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xl font-black italic uppercase tracking-tighter">Mis Rutinas</h2>
          <button 
            onClick={() => navigate('/mobile/routines')}
            className="text-[9px] font-black uppercase tracking-widest text-zinc-500 hover:text-white"
          >
            Ver Biblioteca
          </button>
        </div>

        {routines.length > 0 ? (
          <div className="space-y-3">
            <button 
              onClick={() => navigate('/mobile/routines')}
              className="w-full py-4 bg-[#151520] border border-white/5 border-dashed rounded-[2rem] flex items-center justify-center gap-3 group hover:border-[#6366f1]/50 transition-all mb-4"
            >
              <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-white font-light group-hover:bg-[#6366f1]/20 group-hover:text-[#6366f1]">
                +
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 group-hover:text-white">Nueva Rutina</span>
            </button>
            {routines.map((routine, idx) => (
              <motion.button
                key={routine.id || `routine-${idx}`}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate(`/mobile/routine-detail/${routine.id}`)}
                className="w-full bg-[#11111A] border border-zinc-800 p-5 rounded-[2rem] flex items-center justify-between group hover:border-zinc-700 transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-600 group-hover:text-zinc-300 transition-colors">
                    <ClipboardList className="w-6 h-6" />
                  </div>
                  <div className="text-left">
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] mb-0.5" style={{ color: settings?.primary_color || '#6366f1' }}>
                      {routine.category || 'Entrenamiento'}
                    </p>
                    <h4 className="text-sm font-black text-white italic uppercase tracking-tight">{routine.name}</h4>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-zinc-700 group-hover:text-zinc-400" />
              </motion.button>
            ))}
          </div>
        ) : (
          <div className="p-8 bg-zinc-900/50 border border-zinc-800 border-dashed rounded-[2.5rem] text-center">
            <ClipboardList className="w-10 h-10 text-zinc-800 mx-auto mb-3" />
            <p className="text-[10px] font-black uppercase text-zinc-600 tracking-widest">Aún no tienes rutinas propias</p>
            <button 
              onClick={() => navigate('/mobile/routines')}
              className="mt-4 px-8 py-3 bg-white text-black rounded-2xl flex items-center gap-3 font-black uppercase text-[10px] tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl shadow-white/10 mx-auto"
            >
              <Plus className="w-4 h-4" />
              Crea tu rutina
            </button>
          </div>
        )}
      </div>

      {/* Quick Menu */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-[2.5rem] overflow-hidden">
        {!isParticular && (
          <button 
            onClick={() => setShowBilling(true)}
            className="w-full flex items-center justify-between p-6 hover:bg-zinc-800/50 transition-colors border-b border-zinc-800"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-zinc-950 rounded-xl flex items-center justify-center border border-zinc-800">
                <CreditCard className="w-5 h-5 text-zinc-600" />
              </div>
              <span className="font-bold text-sm text-zinc-200">Facturación y Pagos</span>
            </div>
            <ChevronRight className="w-5 h-5 text-zinc-700" />
          </button>
        )}

        <button 
          onClick={() => navigate('/mobile/store')}
          className="w-full flex items-center justify-between p-6 hover:bg-zinc-800/50 transition-colors border-b border-zinc-800"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-zinc-950 rounded-xl flex items-center justify-center border border-zinc-800">
              <ShoppingBag className="w-5 h-5 text-zinc-600" />
            </div>
            <span className="font-bold text-sm text-zinc-200">Tienda Virtual</span>
          </div>
          <ChevronRight className="w-5 h-5 text-zinc-700" />
        </button>

        <button 
          onClick={() => navigate('/mobile/purchases')}
          className="w-full flex items-center justify-between p-6 hover:bg-zinc-800/50 transition-colors border-b border-zinc-800"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-zinc-950 rounded-xl flex items-center justify-center border border-zinc-800">
              <Receipt className="w-5 h-5 text-zinc-600" />
            </div>
            <span className="font-bold text-sm text-zinc-200">Mis Compras</span>
          </div>
          <ChevronRight className="w-5 h-5 text-zinc-700" />
        </button>

        <button 
          onClick={() => navigate('/mobile/help')}
          className="w-full flex items-center justify-between p-6 hover:bg-zinc-800/50 transition-colors border-b border-zinc-800"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-zinc-950 rounded-xl flex items-center justify-center border border-zinc-800">
              <HelpCircle className="w-5 h-5 text-zinc-600" />
            </div>
            <span className="font-bold text-sm text-zinc-200">Centro de Ayuda</span>
          </div>
          <ChevronRight className="w-5 h-5 text-zinc-700" />
        </button>

        <button 
          onClick={handleLogoutClick}
          className="w-full flex items-center justify-between p-6 hover:bg-red-500/10 transition-colors group"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-red-500/10 rounded-xl flex items-center justify-center border border-red-500/20">
              <LogOut className="w-5 h-5 text-red-400" />
            </div>
            <span className="font-bold text-sm text-red-400">Cerrar Sesión</span>
          </div>
          <ChevronRight className="w-5 h-5 text-red-900 group-hover:text-red-500" />
        </button>
      </div>

      {/* Add Metric Modal */}
      {showAddMetric && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setShowAddMetric(false)}
          />
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative bg-zinc-900 border border-zinc-800 w-full max-w-sm p-8 rounded-[2.5rem] space-y-8"
          >
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                   style={{ backgroundColor: settings?.primary_color || '#6366f1' }}>
                <Scale className="w-7 h-7 text-black" />
              </div>
              <h3 className="text-2xl font-black italic uppercase tracking-tight">Registrar Peso</h3>
              <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Registra tu progreso de hoy</p>
            </div>
            
            <form onSubmit={handleAddMetric} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 px-1">Peso Corporal (KG)</label>
                <input 
                  autoFocus
                  type="number" 
                  step="0.1"
                  value={newWeight}
                  onChange={(e) => setNewWeight(e.target.value)}
                  placeholder="00.0"
                  className="w-full bg-zinc-800 border border-zinc-700 text-white p-5 rounded-2xl text-center text-4xl font-black italic outline-none transition-all focus:border-opacity-50"
                  style={{ borderColor: settings?.primary_color || '#6366f1' }}
                />
              </div>
              <button 
                type="submit"
                className="w-full text-black py-5 rounded-2xl font-black uppercase tracking-widest text-xs shadow-lg active:scale-95 transition-all"
                style={{ 
                  backgroundColor: settings?.primary_color || '#6366f1',
                  boxShadow: `0 10px 20px ${(settings?.primary_color || '#6366f1')}33`
                }}
              >
                Guardar Registro
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Health Profile Modal */}
      <AnimatePresence>
        {showHealthProfile && (
          <div key="modal-health-profile" className="fixed inset-0 z-[101] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-[#0A0A0F] border border-white/10 w-full max-w-sm p-8 rounded-[3rem] space-y-8 shadow-2xl my-auto"
            >
              <div className="text-center space-y-2">
                <div className="w-14 h-14 bg-lime-400 rounded-2xl flex items-center justify-center mx-auto mb-2 rotate-3 shadow-xl shadow-lime-400/20">
                  <Target className="w-7 h-7 text-black" />
                </div>
                <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white">Metas de Salud</h3>
                <p className="text-zinc-500 text-[10px] font-black uppercase tracking-[0.2em]">Calcula tus calorías diarias</p>
              </div>

              <form onSubmit={handleUpdateHealth} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 px-1">Altura (cm)</label>
                    <input 
                      type="number"
                      value={healthData.height}
                      onChange={(e) => setHealthData({...healthData, height: e.target.value})}
                      className="w-full bg-zinc-950/50 border border-white/5 p-4 rounded-xl text-white text-sm font-bold focus:outline-none focus:border-lime-500/50 transition-all font-mono"
                      placeholder="175"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 px-1">Edad</label>
                    <input 
                      type="number"
                      value={healthData.age}
                      onChange={(e) => setHealthData({...healthData, age: e.target.value})}
                      className="w-full bg-zinc-950/50 border border-white/5 p-4 rounded-xl text-white text-sm font-bold focus:outline-none focus:border-lime-500/50 transition-all font-mono"
                      placeholder="25"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 px-1">Género</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['male', 'female', 'other'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setHealthData({...healthData, gender: g})}
                        className={`py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all border ${healthData.gender === g ? 'bg-lime-400 text-black border-lime-400 shadow-lg shadow-lime-400/10' : 'bg-zinc-950/50 text-zinc-500 border-white/5'}`}
                      >
                        {g === 'male' ? 'Hombre' : g === 'female' ? 'Mujer' : 'Otro'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 px-1">Actividad Física</label>
                  <select 
                    value={healthData.activity}
                    onChange={(e) => setHealthData({...healthData, activity: e.target.value as any})}
                    className="w-full bg-zinc-950/50 border border-white/5 p-4 rounded-xl text-white text-[10px] font-bold uppercase tracking-widest focus:outline-none focus:border-lime-500/50 transition-all appearance-none cursor-pointer"
                  >
                    <option value="sedentary">Sedentario (Oficina)</option>
                    <option value="light">Ligero (1-3 días/sem)</option>
                    <option value="moderate">Moderado (3-5 días/sem)</option>
                    <option value="active">Activo (6-7 días/sem)</option>
                    <option value="very_active">Atleta (2x día)</option>
                  </select>
                </div>

                <div className="pt-4 border-t border-white/5 flex flex-col gap-4">
                  <button 
                    type="submit"
                    disabled={updating}
                    className="w-full bg-lime-400 text-black p-5 rounded-[2rem] font-black uppercase tracking-widest text-[10px] hover:scale-105 active:scale-95 transition-all disabled:opacity-50 shadow-xl shadow-lime-400/20"
                  >
                    {updating ? 'Guardando...' : 'Calcular Metas'}
                  </button>
                  
                  <button 
                    type="button"
                    onClick={() => setShowHealthProfile(false)}
                    className="w-full p-4 text-[10px] font-black uppercase tracking-widest text-zinc-600 hover:text-white transition-all"
                  >
                    Cerrar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {showSettings && (
          <div key="modal-settings" className="fixed inset-0 z-[101] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-[#0A0A0F] border border-white/10 w-full max-w-sm p-8 rounded-[3rem] space-y-8 shadow-2xl my-auto"
            >
              <div className="text-center space-y-2">
                <h3 className="text-3xl font-black italic uppercase tracking-tighter text-white">Configuración</h3>
                <p className="text-zinc-500 text-[10px] font-black uppercase tracking-[0.2em]">Personaliza tu Cuenta</p>
              </div>

              <form onSubmit={handleUpdateProfile} className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-4">
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 px-1">Nombre Completo</label>
                    <input 
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full bg-zinc-950/50 border border-white/5 p-4 rounded-xl text-white text-sm font-bold focus:outline-none focus:border-emerald-500/50 transition-all"
                      placeholder="Tu nombre"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 px-1">Correo Electrónico</label>
                    <input 
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      className="w-full bg-zinc-950/50 border border-white/5 p-4 rounded-xl text-white text-sm font-bold focus:outline-none focus:border-emerald-500/50 transition-all"
                      placeholder="tu@email.com"
                    />
                  </div>
                  <div className="space-y-2 font-mono">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 px-1 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Fecha de Nacimiento</span>
                    </label>
                    <input 
                      type="date"
                      value={editBirthDate}
                      onChange={(e) => setEditBirthDate(e.target.value)}
                      className="w-full bg-zinc-950/50 border border-white/5 p-4 rounded-xl text-white text-sm font-bold focus:outline-none focus:border-emerald-500/50 transition-all uppercase [color-scheme:dark]"
                    />
                  </div>
                  <div className="space-y-2 font-mono">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 px-1">Número de Celular (Ej: +52155...)</label>
                    <input 
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="Número telefónico para WhatsApp"
                      className="w-full bg-zinc-950/50 border border-white/5 p-4 rounded-xl text-white text-sm font-bold focus:outline-none focus:border-emerald-500/50 transition-all"
                    />
                  </div>
                  <div className="space-y-2 font-mono">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 px-1">Cédula / Documento (Solo lectura)</label>
                    <input 
                      type="text"
                      value={profile?.cedula || 'No registrada'}
                      disabled
                      className="w-full bg-zinc-950/20 border border-white/5 p-4 rounded-xl text-zinc-500 text-sm font-bold cursor-not-allowed"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 px-1">Nueva Contraseña</label>
                    <input 
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-zinc-950/50 border border-white/5 p-4 rounded-xl text-white text-sm font-bold focus:outline-none focus:border-emerald-500/50 transition-all"
                      placeholder="••••••••"
                      autoComplete="new-password"
                    />
                    <p className="text-[8px] text-zinc-600 font-bold uppercase tracking-tight px-1">Mínimo 6 caracteres. Dejar vacío si no deseas cambiarla.</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/5 flex flex-col gap-4">
                  <button 
                    type="submit"
                    disabled={updating}
                    className="w-full bg-white text-black p-5 rounded-[2rem] font-black uppercase tracking-widest text-[10px] hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                  >
                    {updating ? 'Guardando...' : 'Aplicar Cambios'}
                  </button>
                  
                  <button 
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="w-full bg-red-500/5 border border-red-500/20 text-red-500 p-5 rounded-[2rem] font-black uppercase tracking-widest text-[10px] hover:bg-red-500/10 transition-all"
                  >
                    Eliminar Mi Cuenta
                  </button>

                  <button 
                    type="button"
                    onClick={() => setShowSettings(false)}
                    className="w-full bg-zinc-800 text-white p-5 rounded-[2rem] font-black uppercase tracking-widest text-[10px] hover:bg-zinc-700 transition-all border border-zinc-700"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {showDeleteConfirm && (
          <div key="modal-delete-confirm" className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/95 backdrop-blur-xl">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-[#0A0A0F] border border-red-500/20 w-full max-w-sm p-8 rounded-[3rem] space-y-8"
            >
              <div className="text-center space-y-4">
                <div className="w-20 h-20 bg-red-500/10 border border-red-500/20 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl">
                   <AlertTriangle className="w-10 h-10 text-red-500" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-3xl font-black italic uppercase tracking-tighter text-white">¿Estás Seguro?</h3>
                  <p className="text-zinc-500 text-[10px] font-black uppercase tracking-[0.2em] leading-relaxed">
                    Esta acción es <span className="text-red-500">irreversible</span>.
                    Perderás <span className="text-white">todo tu progreso</span>, historial de entrenamientos y <span className="text-white">suscripción activa</span>.
                  </p>
                </div>
              </div>
              
              <div className="flex flex-col gap-4">
                <button 
                  onClick={handleDeleteAccount}
                  disabled={updating}
                  className="w-full bg-red-500 text-white p-6 rounded-[2rem] flex items-center justify-center gap-3 font-black uppercase tracking-widest text-[10px] shadow-xl shadow-red-500/20 disabled:opacity-50"
                >
                  <X className="w-5 h-5" />
                  {updating ? 'Eliminando...' : 'Sí, Eliminar Cuenta'}
                </button>
                <button 
                  onClick={() => setShowDeleteConfirm(false)}
                  className="w-full bg-[#151520] border border-white/5 text-zinc-400 p-6 rounded-[2rem] flex items-center justify-center gap-3 hover:text-white font-black uppercase tracking-widest text-[10px]"
                >
                  Mejor No
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showBilling && (
          <div key="modal-billing" className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
              onClick={() => setShowBilling(false)}
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-[#0A0A0F] border border-white/10 w-full max-w-sm rounded-[3rem] shadow-2xl overflow-hidden max-h-[85vh] flex flex-col z-10"
            >
              {/* Top decoration gradient bar */}
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-indigo-500 z-50" />
              
              {/* Absolute Top-Right Close Button */}
              <button 
                onClick={() => setShowBilling(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-450 hover:text-white transition-all z-50 active:scale-90"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Scrollable Content Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 pt-10 scrollbar-thin">
                <div className="text-center space-y-3">
                  <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 rounded-[1.5rem] flex items-center justify-center mx-auto shadow-2xl">
                     <CreditCard className="w-8 h-8 text-emerald-500" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white">Facturación</h3>
                    <p className="text-zinc-500 text-[9px] font-black uppercase tracking-[0.2em]">Pagos y Suscripción</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="bg-zinc-950/50 border border-white/5 p-5 rounded-2xl space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Plan Actual</span>
                      <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase border ${
                        subscription?.status === 'active' 
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' 
                          : 'bg-red-500/10 border-red-500/20 text-red-500'
                      }`}>
                        {subscription?.status === 'active' ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline">
                      <span className="text-xl font-black italic text-white uppercase">
                        {subscription?.plan_type === 'yearly' ? 'Anual' : 
                         subscription?.plan_type === 'biweekly' ? '15 Días' :
                         subscription?.plan_type === 'daily' ? 'Por Día' :
                         subscription?.plan_type === 'hourly' ? 'Por Horas' : 'Mensual'}
                      </span>
                      <span className="text-xs font-bold text-zinc-500">
                        {subscription?.amount_paid ? `$${subscription.amount_paid.toLocaleString()}` : '$0.00'}
                      </span>
                    </div>
                  </div>

                  {/* VIGENCIA DETALLADA DE LA SUSCRIPCIÓN */}
                  <div className="bg-zinc-950/50 border border-white/5 p-5 rounded-2xl space-y-4">
                    <div className="flex items-center gap-2 border-b border-white/5 pb-2.5">
                      <Calendar className="w-4 h-4 text-amber-400" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-zinc-300">Vigencia Relativa</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <span className="text-[9px] font-black uppercase tracking-wider text-zinc-500">Días Restantes</span>
                        {subscription?.status === 'active' && remainingDays > 0 ? (
                          <p className="text-xl font-black italic text-amber-500 font-mono">
                            {remainingDays} <span className="text-[10px] not-italic text-zinc-400">DÍAS</span>
                          </p>
                        ) : (
                          <p className="text-lg font-black italic text-red-500 uppercase tracking-tight">Vencido</p>
                        )}
                      </div>
                      <div className="space-y-1">
                        <span className="text-[9px] font-black uppercase tracking-wider text-zinc-500">Estado de Cuenta</span>
                        <p className={`text-xs font-bold uppercase italic mt-1 ${subscription?.status === 'active' ? 'text-emerald-400' : 'text-zinc-500'}`}>
                          {subscription?.status === 'active' ? '➔ Al Día (VIP)' : '➔ Sin Activar'}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-white/5 space-y-1">
                      <span className="text-[9px] font-black uppercase tracking-wider text-zinc-500 block">Vence el día</span>
                      <p className="text-xs font-mono font-bold text-white uppercase italic tracking-tight flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                        {getFormattedEnd()}
                      </p>
                    </div>

                    {/* Nota aclaratoria sobre días acumulativos */}
                    <div className="p-3 bg-[#6366f1]/5 border border-[#6366f1]/15 rounded-xl space-y-1">
                      <span className="text-[8px] font-black uppercase tracking-widest text-indigo-400 block">Días Acumulados</span>
                      <p className="text-[9.5px] text-zinc-450 leading-normal">
                        Si renuevas tu plan antes de que venza, los días que te queden <strong className="text-indigo-400">se sumarán automáticamente</strong> a tu nueva membresía para que disfrutes de tu vigencia completa sin perder días.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 px-1">Historial Reciente</span>
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                      {payments.length > 0 ? (
                        payments.map((p, idx) => (
                          <div key={p.id || `payment-${idx}`} className="flex items-center justify-between p-3.5 bg-zinc-950/30 rounded-xl border border-white/5">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                                <Check className={`w-4 h-4 ${p.status === 'succeeded' ? 'text-emerald-500' : 'text-zinc-500'}`} />
                              </div>
                              <div>
                                <p className="text-[10px] font-bold text-white">Pago {p.status === 'succeeded' ? 'Exitoso' : p.status}</p>
                                <p className="text-[8px] text-zinc-500 uppercase">
                                  {new Date(p.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                                </p>
                              </div>
                            </div>
                            <span className="text-[10px] font-black text-white">${p.amount}</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-center text-[10px] text-zinc-600 font-bold uppercase py-4">No hay pagos registrados</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Sticky Fixed Bottom Footer Option */}
              <div className="p-4 border-t border-white/5 bg-[#0D0D14] shrink-0">
                <button 
                  onClick={() => setShowBilling(false)}
                  className="w-full bg-[#151520] hover:bg-[#1a1a2b] border border-white/5 text-zinc-400 py-3 px-6 rounded-2xl flex items-center justify-center gap-3 hover:text-white transition-all active:scale-95 text-xs font-black uppercase tracking-widest cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Cerrar Ventana</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showLogoutConfirm && (
          <div key="modal-logout-confirm" className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
              onClick={() => setShowLogoutConfirm(false)}
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-[#0A0A0F] border border-white/10 w-full max-w-sm p-8 rounded-[3rem] space-y-8 shadow-2xl"
            >
              <div className="text-center space-y-4">
                <div className="w-20 h-20 bg-red-500/10 border border-red-500/20 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl relative overflow-hidden">
                   <div className="absolute inset-0 bg-red-500/5 animate-pulse" />
                   <AlertTriangle className="w-10 h-10 text-red-500 relative z-10" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-3xl font-black italic uppercase tracking-tighter text-white">¿Cerrar Sesión?</h3>
                  <p className="text-zinc-500 text-[10px] font-black uppercase tracking-[0.2em] leading-relaxed">
                    Tienes una rutina en curso. Si cierras sesión ahora, <span className="text-red-400">perderás el progreso</span> de tu entrenamiento actual.
                  </p>
                </div>
              </div>
              
              <div className="flex flex-col gap-4">
                <button 
                  onClick={confirmLogout}
                  className="w-full bg-red-500 text-white p-6 rounded-[2rem] flex items-center justify-center gap-3 active:scale-95 transition-all shadow-xl shadow-red-500/20"
                >
                  <LogOut className="w-5 h-5" />
                  <span className="text-xs font-black uppercase tracking-widest text-white">Detener y Salir</span>
                </button>
                <button 
                  onClick={() => setShowLogoutConfirm(false)}
                  className="w-full bg-[#151520] border border-white/5 text-zinc-400 p-6 rounded-[2rem] flex items-center justify-center gap-3 hover:text-white transition-all active:scale-95"
                >
                  <X className="w-5 h-5" />
                  <span className="text-xs font-black uppercase tracking-widest">Continuar Entrenando</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
