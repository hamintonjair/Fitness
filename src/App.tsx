import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { useToastStore } from './store/useToastStore';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { useAuthStore } from './store/useAuthStore';
import { settingsService } from './services/settingsService';
import { LogIn, Dumbbell, AlertTriangle, ExternalLink, Settings as SettingsIcon, WifiOff, Eye, EyeOff, Smartphone, Download, Apple, ChevronUp, ChevronDown, Share, User, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function OfflineNotice({ enabled }: { enabled?: boolean }) {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <AnimatePresence>
      {isOffline && enabled !== false && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          className="fixed top-0 left-0 right-0 z-[9999] bg-amber-500 text-black px-4 py-2 flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-widest shadow-lg"
        >
          <WifiOff className="w-4 h-4" />
          Modo Offline Activo - Los datos se sincronizarán al conectar
        </motion.div>
      )}
    </AnimatePresence>
  );
}


// Layouts & Views
import { AdminLayout } from './components/layout/AdminLayout';
import { MobileLayout } from './components/layout/MobileLayout';
import { ProtectedMobileRoute } from './components/auth/ProtectedMobileRoute';
import { Dashboard } from './views/admin/Dashboard';
import { Users } from './views/admin/Users';
import { Clients } from './views/admin/Clients';
import { Exercises } from './views/admin/Exercises';
import { Routines } from './views/admin/Routines';
import { Subscriptions } from './views/admin/Subscriptions';
import { Payments } from './views/admin/Payments';
import { Reports } from './views/admin/Reports';
import { Settings } from './views/admin/Settings';
import { Store } from './views/admin/Store';
import { Birthdays } from './views/admin/Birthdays';
import { WorkoutHome } from './views/mobile/WorkoutHome';
import { ActiveWorkout } from './views/mobile/ActiveWorkout';
import { RoutineLibrary } from './views/mobile/RoutineLibrary';
import { Awards } from './views/mobile/Awards';
import { Profile } from './views/mobile/Profile';
import { MobileStore } from './views/mobile/MobileStore';
import { WorkoutHistory } from './views/mobile/WorkoutHistory';
import { Nutrition } from './views/mobile/Nutrition';
import HelpCenter from './views/mobile/HelpCenter';
import PrivacyPolicy from './views/PrivacyPolicy';
import MobileCoachDashboard from './views/mobile/MobileCoachDashboard';
import { MobilePurchases } from './views/mobile/MobilePurchases';

export default function App() {
  const { user, profile, loading, setUser, signOut } = useAuthStore();
  const showToast = useToastStore((s) => s.show);
  const [appSettings, setAppSettings] = useState<any>(settingsService.getLocalSettings());

  // Load and apply local settings instantly during initial render to prevent visual flashing of colors
  useState(() => {
    const initialSettings = settingsService.getLocalSettings();
    if (initialSettings) {
      const COLOR_MAP: Record<string, { main: string; hover: string; light: string }> = {
        lime: { main: '#a3e635', hover: '#84cc16', light: 'rgba(163,230,53,0.1)' },
        emerald: { main: '#34d399', hover: '#10b981', light: 'rgba(52,211,153,0.1)' },
        gold: { main: '#fbbf24', hover: '#f59e0b', light: 'rgba(251,191,36,0.1)' },
        cyan: { main: '#22d3ee', hover: '#06b6d4', light: 'rgba(34,211,238,0.1)' },
        slate: { main: '#94a3b8', hover: '#64748b', light: 'rgba(148,163,184,0.1)' },
      };

      let color = COLOR_MAP[initialSettings.accent_color];
      
      // Support custom hexadecimal values flawlessly
      if (!color && initialSettings.primary_color) {
        const hex = initialSettings.primary_color.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16) || 163;
        const g = parseInt(hex.substring(2, 4), 16) || 230;
        const b = parseInt(hex.substring(4, 6), 16) || 53;
        
        const hoverR = Math.max(0, Math.floor(r * 0.82));
        const hoverG = Math.max(0, Math.floor(g * 0.82));
        const hoverB = Math.max(0, Math.floor(b * 0.82));

        color = {
          main: `#${hex}`,
          hover: `rgb(${hoverR}, ${hoverG}, ${hoverB})`,
          light: `rgba(${r}, ${g}, ${b}, 0.1)`
        };
      }

      if (color) {
        document.documentElement.style.setProperty('--color-lime-400', color.main);
        document.documentElement.style.setProperty('--color-lime-500', color.hover);
        document.documentElement.style.setProperty('--color-lime-400/10', color.light);
      }
    }
  });

  // 1. Settings management
  useEffect(() => {
    // Initialize Capacitor features
    const initCapacitor = async () => {
      try {
        await StatusBar.setStyle({ style: Style.Dark });
        await StatusBar.setBackgroundColor({ color: '#000000' });
        await SplashScreen.hide();
      } catch (err) {
        // Probably not running in a native context
      }
    };
    initCapacitor();

    const handleSettingsUpdate = (settings: any) => {
      setAppSettings(settings);
      if (settings) {
        const COLOR_MAP: Record<string, { main: string; hover: string; light: string }> = {
          lime: { main: '#a3e635', hover: '#84cc16', light: 'rgba(163,230,53,0.1)' },
          emerald: { main: '#34d399', hover: '#10b981', light: 'rgba(52,211,153,0.1)' },
          gold: { main: '#fbbf24', hover: '#f59e0b', light: 'rgba(251,191,36,0.1)' },
          cyan: { main: '#22d3ee', hover: '#06b6d4', light: 'rgba(34,211,238,0.1)' },
          slate: { main: '#94a3b8', hover: '#64748b', light: 'rgba(148,163,184,0.1)' },
        };

        let color = COLOR_MAP[settings.accent_color];
        
        // Support custom hexadecimal values flawlessly in real-time updates
        if ((!color || settings.accent_color === 'custom') && settings.primary_color) {
          const hex = settings.primary_color.replace('#', '');
          const r = parseInt(hex.substring(0, 2), 16) || 163;
          const g = parseInt(hex.substring(2, 4), 16) || 230;
          const b = parseInt(hex.substring(4, 6), 16) || 53;
          
          const hoverR = Math.max(0, Math.floor(r * 0.82));
          const hoverG = Math.max(0, Math.floor(g * 0.82));
          const hoverB = Math.max(0, Math.floor(b * 0.82));

          color = {
            main: `#${hex}`,
            hover: `rgb(${hoverR}, ${hoverG}, ${hoverB})`,
            light: `rgba(${r}, ${g}, ${b}, 0.1)`
          };
        }

        if (color) {
          document.documentElement.style.setProperty('--color-lime-400', color.main);
          document.documentElement.style.setProperty('--color-lime-500', color.hover);
          document.documentElement.style.setProperty('--color-lime-400/10', color.light);
        }
      }
    };

    settingsService.getSettings().then(handleSettingsUpdate).catch(console.error);

    const onSettingsChanged = (e: any) => handleSettingsUpdate(e.detail);
    window.addEventListener('app-settings-changed', onSettingsChanged);

    return () => {
      window.removeEventListener('app-settings-changed', onSettingsChanged);
    };
  }, []);

  // 2. Auth State Management
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    // Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // Auth listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      await setUser(session?.user ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [setUser]);

  // 3. Session Timeout Logic
  useEffect(() => {
    if (!user) return;

    let timeoutId: any;
    const resetTimeout = () => {
      if (timeoutId) clearTimeout(timeoutId);
      const minutes = appSettings?.session_timeout_minutes || 30;
      timeoutId = setTimeout(() => {
        console.log('⏰ Session expired due to inactivity');
        signOut();
      }, minutes * 60 * 1000);
    };

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    events.forEach(name => document.addEventListener(name, resetTimeout));
    resetTimeout();

    return () => {
      events.forEach(name => document.removeEventListener(name, resetTimeout));
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [user, appSettings?.session_timeout_minutes, signOut]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [forgotPassword, setForgotPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showIosInstructions, setShowIosInstructions] = useState(false);
  const [experienceType, setExperienceType] = useState<'particular' | 'gimnasio' | null>(() => {
    return localStorage.getItem('flexflow-experience-type') as any;
  });

  useEffect(() => {
    if (!user) {
      setEmail('');
      setPassword('');
      setAuthError(null);
    }
  }, [user]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    
    try {
      if (forgotPassword) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (error) throw error;
        setAuthError('Enlace de recuperación enviado. Revisa tu email.');
        return;
      }

      // Security check: Password length
      const minLen = appSettings?.min_password_length || 6;
      if (isSignUp && password.length < minLen) {
        throw new Error(`La contraseña debe tener al menos ${minLen} caracteres.`);
      }

      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: email.split('@')[0],
              user_type: localStorage.getItem('flexflow-experience-type') || 'gimnasio'
            }
          }
        });
        if (error) throw error;
        showToast('¡Cuenta creada! Revisa tu email para confirmar.', 'success', 8000);
        setAuthError('Cuenta creada con éxito. Revisa tu email para confirmar.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (error: any) {
      console.error(error);
      if (error.status === 429 || error.message.includes('Too Many Requests') || error.message.includes('limit exceeded')) {
        showToast('Demasiados intentos. Por favor, espera unos minutos antes de volver a intentar.', 'error', 6000);
      } else {
        const friendlyMessage = error.message === 'Invalid login credentials' 
          ? 'Correo o contraseña incorrectos.' 
          : error.message;
        setAuthError(friendlyMessage);
      }
    }
  };

  const isMaintenanceMode = appSettings?.maintenance_mode && profile?.role !== 'admin';

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6 text-zinc-100">
        <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 p-8 rounded-3xl space-y-6 text-center">
          <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto" />
          <h1 className="text-2xl font-bold">Configuración Requerida</h1>
          <p className="text-zinc-400">Por favor, configura las variables de entorno de Supabase en el panel de Secrets de AI Studio.</p>
        </div>
      </div>
    );
  }

  if (loading || !appSettings) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-zinc-950">
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
        >
          {appSettings?.logo_url ? (
            <img src={appSettings.logo_url} alt="Loading..." className="h-16 object-contain" />
          ) : (
            <Dumbbell className="h-12 w-12 text-lime-400" />
          )}
        </motion.div>
      </div>
    );
  }

  if (isMaintenanceMode) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-8 text-center space-y-8 flex-col">
        <div className="p-8 bg-zinc-900 border border-zinc-800 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-lime-400 animate-pulse" />
          <SettingsIcon className="w-16 h-16 text-lime-400 mx-auto animate-spin-slow mb-6" />
          <h1 className="text-3xl font-black uppercase italic tracking-tighter text-white">Mantenimiento Activo</h1>
          <p className="text-zinc-500 text-sm max-w-xs mx-auto mt-4 leading-relaxed font-medium">Estamos realizando mejoras técnicas en el sistema. Volveremos en unos momentos con nuevas funciones.</p>
        </div>
        <button 
          onClick={() => signOut()}
          className="text-zinc-500 font-bold text-[10px] uppercase tracking-widest hover:text-white transition-colors"
        >
          Cerrar Sesión Activa
        </button>
      </div>
    );
  }

  const isApproved = profile?.role === 'admin' || profile?.role === 'recepcionista' || profile?.role === 'coach' || profile?.status === 'active';

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-black text-white font-sans selection:bg-lime-400 selection:text-black transition-colors duration-500">
        <OfflineNotice enabled={appSettings?.allow_offline_sync} />
        <AnimatePresence mode="wait">
          {!user ? (
            experienceType === null ? (
              <motion.div
                key="gateway-selector"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="min-h-screen bg-[#060608] flex items-center justify-center p-6 text-zinc-100 font-sans relative overflow-hidden w-full flex-col"
              >
                {/* Background aurora/glow effect */}
                <div className="absolute top-[20%] left-[30%] -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-[#6366f1]/10 rounded-full blur-[135px] pointer-events-none" />
                <div className="absolute bottom-[20%] right-[30%] translate-x-1/2 translate-y-1/2 w-[550px] h-[550px] bg-[#a3e635]/5 rounded-full blur-[135px] pointer-events-none" />

                <div className="max-w-4xl w-full space-y-12 relative z-10 text-center">
                  {/* Header decoration */}
                  <div className="space-y-4">
                    <div className="inline-flex p-4 bg-zinc-900 border border-zinc-800 rounded-3xl shadow-xl shadow-black/40 rotate-12">
                      <Dumbbell className="w-8 h-8 text-lime-400" />
                    </div>
                    <h1 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-white">
                      BIENVENIDO A <span className="text-lime-400">FLEXFLOW</span>
                    </h1>
                    <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px] max-w-lg mx-auto leading-relaxed">
                      Selecciona tu modalidad de entrenamiento para comenzar a gestionar tu salud física.
                    </p>
                  </div>

                  {/* Options grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left max-w-3xl mx-auto pt-4">
                    {/* Card 1: Usuario Particular */}
                    <button
                      onClick={() => {
                        localStorage.setItem('flexflow-experience-type', 'particular');
                        setExperienceType('particular');
                        try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e) {}
                      }}
                      className="group flex flex-col p-8 bg-zinc-90 w-full bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 hover:border-lime-400/45 rounded-[2.5rem] shadow-2xl transition-all duration-300 relative overflow-hidden cursor-pointer text-left focus:outline-none"
                    >
                      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-lime-400/10 to-transparent rounded-bl-[1.5rem] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                      <div className="p-4 bg-lime-400/10 text-lime-400 rounded-2xl mb-6 inline-flex self-start">
                        <User className="w-6 h-6 border-none" />
                      </div>
                      
                      <div className="space-y-3 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <h2 className="text-xl md:text-2xl font-black uppercase text-white italic tracking-tight">Atleta Independiente</h2>
                          </div>
                          <p className="text-zinc-400 text-xs md:text-sm leading-relaxed font-semibold">
                            Lleva tus rutinas, historial, marcas físicas y alimentación a tu ritmo. Libre, sin necesidad de club o administración. Operación local inmediata.
                          </p>
                        </div>
                        
                        <div className="pt-6 mt-4 border-t border-zinc-800/40 flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-lime-400 group-hover:text-lime-300">
                          <span>Comenzar ahora</span>
                          <ChevronRight className="w-4 h-4 translate-x-0 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    </button>

                    {/* Card 2: Usuario del Gimnasio */}
                    <button
                      onClick={() => {
                        localStorage.setItem('flexflow-experience-type', 'gimnasio');
                        setExperienceType('gimnasio');
                        try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e) {}
                      }}
                      className="group flex flex-col p-8 bg-zinc-90 w-full bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 hover:border-indigo-500/45 rounded-[2.5rem] shadow-2xl transition-all duration-300 relative overflow-hidden cursor-pointer text-left focus:outline-none"
                    >
                      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-indigo-500/10 to-transparent rounded-bl-[1.5rem] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                      <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-2xl mb-6 inline-flex self-start">
                        <Dumbbell className="w-6 h-6 border-none" />
                      </div>
                      
                      <div className="space-y-3 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <h2 className="text-xl md:text-2xl font-black uppercase text-white italic tracking-tight">Miembro de Club</h2>
                          </div>
                          <p className="text-zinc-400 text-xs md:text-sm leading-relaxed font-semibold">
                            Sincroniza con el gimnasio oficial donde entrenas. Mira tus membresías, rutinas del coach, compras y reportes. Requiere aprobación del club.
                          </p>
                        </div>
                        
                        <div className="pt-6 mt-4 border-t border-zinc-800/40 flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-indigo-400 group-hover:text-indigo-300">
                          <span>Acceso Miembro</span>
                          <ChevronRight className="w-4 h-4 translate-x-0 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Small footer citation */}
                  <p className="text-[9px] text-zinc-600 font-extrabold uppercase tracking-widest pt-6 font-mono">
                    FLEXFLOW PLATFORMS • RED DE SALUD INTELIGENTE
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="auth-routes"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="w-full min-h-screen flex flex-col"
              >
                <Routes>
                <Route path="*" element={
                  <motion.div
                    key="login"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="flex flex-col items-center justify-center min-h-screen py-10 px-4 relative"
                  >
                    {experienceType === 'gimnasio' && appSettings?.banner_url && (
                      <div 
                        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-20"
                        style={{ backgroundImage: `url(${appSettings.banner_url})` }}
                      />
                    )}
                    <div className="w-full max-w-md bg-zinc-900/95 backdrop-blur-xl border border-zinc-800 p-10 rounded-[2.5rem] shadow-2xl space-y-10 relative z-10">
                      <div className="text-center space-y-3">
                        {experienceType === 'gimnasio' && appSettings?.logo_url ? (
                          <div className="flex justify-center mb-6">
                             <img src={appSettings.logo_url} alt="Gym Logo" className="h-20 object-contain drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]" />
                          </div>
                        ) : (
                          <div className="inline-flex p-5 bg-lime-400 text-black rounded-3xl rotate-12 shadow-[0_10px_30px_rgba(163,230,53,0.3)]">
                            <Dumbbell className="w-10 h-10" />
                          </div>
                        )}
                        <h1 className="text-3xl font-black tracking-tight text-white italic pt-4">
                          {experienceType === 'particular' ? 'FLEXFLOW PERSONAL' : (appSettings?.gym_name || 'FLEXFLOW PRO')}
                        </h1>
                        <p className="text-zinc-500 font-bold uppercase tracking-widest text-[9px]">
                          {experienceType === 'particular' ? 'Tu gestor personal de entrenamiento autónomo' : 'Sistema Integral de Entrenamiento SaaS'}
                        </p>
                      </div>

                      <div className="space-y-6">
                        <form onSubmit={handleEmailAuth} className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 px-1">
                              {experienceType === 'particular' ? 'Tu Email de Atleta' : 'Email Corporativo'}
                            </label>
                            <input 
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder={experienceType === 'particular' ? "atleta@correo.com" : "nombre@empresa.com"}
                              className="w-full bg-zinc-800 border border-zinc-700 text-white px-5 py-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-lime-400 transition-all text-sm"
                              required
                            />
                          </div>

                          {!forgotPassword && (
                            <div className="space-y-2">
                              <div className="flex justify-between px-1">
                                <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Contraseña</label>
                                <button 
                                  type="button"
                                  onClick={() => setForgotPassword(true)}
                                  className="text-[9px] font-black uppercase tracking-widest text-lime-400/50 hover:text-lime-400 transition-colors"
                                >
                                  ¿La olvidaste?
                                </button>
                              </div>
                              <div className="relative">
                                <input 
                                  type={showPassword ? "text" : "password"}
                                  value={password}
                                  onChange={(e) => setPassword(e.target.value)}
                                  placeholder="••••••••"
                                  className="w-full bg-zinc-800 border border-zinc-700 text-white px-5 py-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-lime-400 transition-all text-sm pr-12"
                                  required={!forgotPassword}
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowPassword(!showPassword)}
                                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:text-lime-400 transition-colors"
                                >
                                  {showPassword ? <EyeOff className="w-5 h-5 text-white" /> : <Eye className="w-5 h-5 text-white" />}
                                </button>
                              </div>
                            </div>
                          )}

                          {authError && (
                            <p className={`text-[10px] font-bold uppercase text-center py-2 rounded-xl border ${authError.includes('enviado') ? 'text-lime-400 bg-lime-400/10 border-lime-400/20' : 'text-red-400 bg-red-400/10 border-red-400/20'}`}>
                              {authError}
                            </p>
                          )}

                          <button
                            type="submit"
                            onClick={() => {
                              try {
                                Haptics.impact({ style: ImpactStyle.Medium });
                              } catch (e) {}
                            }}
                            className="w-full bg-lime-400 text-black font-black py-4 rounded-2xl hover:bg-lime-300 transition-all active:scale-95 text-xs uppercase tracking-widest"
                          >
                            {forgotPassword ? 'Enviar enlace de recuperación' : (isSignUp ? 'Crear Cuenta' : (experienceType === 'particular' ? 'Ingresar a mi Espacio' : 'Entrar al Club'))}
                          </button>
                          
                          {forgotPassword && (
                            <button 
                              type="button"
                              onClick={() => { setForgotPassword(false); setAuthError(null); }}
                              className="w-full text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-white transition-colors py-2"
                            >
                              Volver al login
                            </button>
                          )}
                        </form>

                        {!forgotPassword && (
                          <>
                            {(experienceType === 'particular' || appSettings?.allow_self_registration !== false) ? (
                              <div className="text-center">
                                <button 
                                  onClick={() => { setIsSignUp(!isSignUp); setAuthError(null); }}
                                  className="text-zinc-500 hover:text-lime-400 text-[10px] font-bold uppercase tracking-widest transition-colors"
                                >
                                  {isSignUp ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate'}
                                </button>
                              </div>
                            ) : (
                              isSignUp && (
                                <div className="bg-red-400/10 border border-red-400/20 p-4 rounded-2xl text-center">
                                  <p className="text-[10px] font-bold uppercase text-red-400">El auto-registro está desactivado comercialmente.</p>
                                  <button 
                                    onClick={() => setIsSignUp(false)}
                                    className="mt-2 text-[9px] font-black uppercase text-zinc-500 underline"
                                  >
                                    Volver al Inicio
                                  </button>
                                </div>
                              )
                            )}
                          </>
                        )}
                        
                        <div className="flex flex-col gap-2 pt-4 border-t border-zinc-800/40">
                          <button
                            type="button"
                            onClick={() => {
                              setExperienceType(null);
                              setIsSignUp(false);
                              setForgotPassword(false);
                              setAuthError(null);
                              try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e) {}
                            }}
                            className="text-[9px] font-black uppercase tracking-widest text-zinc-500 hover:text-lime-400 text-center w-full transition-colors underline underline-offset-4"
                          >
                            ← Cambiar de Perfil / Modalidad
                          </button>
                        </div>
                      </div>
                      
                      <p className="text-[9px] text-center text-zinc-600 font-bold uppercase tracking-widest px-8 pt-4 border-t border-zinc-800/50">
                        Seguridad gestionada por Supabase Auth & RLS.
                      </p>
                    </div>

                    <div className="w-full max-w-md mt-6 bg-zinc-900/90 backdrop-blur-xl border border-zinc-800 p-6 rounded-3xl shadow-xl space-y-4 relative z-10">
                        <h2 className="text-xs font-black tracking-widest text-lime-400 uppercase text-center flex items-center justify-center gap-2 italic">
                          <Smartphone className="w-4 h-4 text-lime-400" /> ACCESO MÓVIL (PWA & APK)
                        </h2>
                        
                        <div className="grid grid-cols-1 gap-3">
                          {/* Android Download link */}
                          <a 
                            href="https://drive.google.com/drive/folders/14wsw38TSpimH8rGvZFuDwk3UK0pDF881?usp=sharing" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            onClick={() => {
                              try {
                                Haptics.impact({ style: ImpactStyle.Light });
                              } catch (e) {}
                            }}
                            className="flex items-center justify-between p-4 bg-zinc-800/50 hover:bg-zinc-800 hover:border-lime-400/45 border border-zinc-700/50 rounded-2xl transition-all group"
                            id="android-download-button"
                          >
                            <div className="flex items-center gap-3">
                              <div className="p-2.5 bg-lime-400/10 text-lime-400 rounded-xl">
                                <Smartphone className="w-5 h-5 text-lime-400" />
                              </div>
                              <div className="text-left">
                                <p className="text-xs font-black text-white uppercase tracking-wider italic">Descargar para Android</p>
                                <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wide">Instalar APK Directa (drive)</p>
                              </div>
                            </div>
                            <Download className="w-4 h-4 text-zinc-500 group-hover:text-lime-400 transition-colors" />
                          </a>

                          {/* iOS PWA Instructions Button */}
                          <button 
                            onClick={() => {
                              setShowIosInstructions(!showIosInstructions);
                              try {
                                Haptics.impact({ style: ImpactStyle.Light });
                              } catch (e) {}
                            }}
                            className="flex items-center justify-between p-4 bg-zinc-800/50 hover:bg-zinc-800 hover:border-lime-400/45 border border-zinc-700/50 rounded-2xl transition-all group"
                            id="ios-instructions-button"
                          >
                            <div className="flex items-center gap-3">
                              <div className="p-2.5 bg-neutral-100/10 text-zinc-250 rounded-xl">
                                <Apple className="w-5 h-5 text-zinc-150" />
                              </div>
                              <div className="text-left">
                                <p className="text-xs font-black text-white uppercase tracking-wider italic">Instalar en iOS (iPhone)</p>
                                <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wide">PWA paso a paso</p>
                              </div>
                            </div>
                            {showIosInstructions ? (
                              <ChevronUp className="w-4 h-4 text-zinc-500 group-hover:text-lime-400 transition-colors" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-zinc-500 group-hover:text-lime-400 transition-colors" />
                            )}
                          </button>
                        </div>

                        <AnimatePresence>
                          {showIosInstructions && (
                            <motion.div 
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.2 }}
                              className="space-y-3 overflow-hidden"
                              id="ios-instructions-container"
                            >
                              <div className="bg-zinc-950/70 p-4 rounded-2xl border border-zinc-800 space-y-3 text-xs leading-relaxed">
                                <p className="font-black text-white text-center uppercase tracking-widest text-[10px] text-lime-400 italic">
                                  Pasos para usar en iPhone
                                </p>
                                
                                <ol className="list-decimal list-inside space-y-2 text-zinc-400 text-[11px] font-medium">
                                  <li>Abre <span className="text-white font-bold">Safari</span> e ingresa al enlace oficial:
                                    <a 
                                      href="https://fitness-bljx.onrender.com" 
                                      target="_blank" 
                                      rel="noopener noreferrer" 
                                      className="block text-lime-400 hover:underline mt-1 break-all font-mono font-normal"
                                    >
                                      https://fitness-bljx.onrender.com <ExternalLink className="w-3 h-3 inline pb-0.5" />
                                    </a>
                                  </li>
                                  <li>Toca el botón de <span className="text-white font-bold">Compartir</span> (<Share className="w-3 h-3 inline text-white mx-0.5" />) en la barra inferior de Safari.</li>
                                  <li>Desliza hacia abajo y presiona <span className="text-white font-bold">"Agregar al inicio"</span> (o <span className="text-white font-bold">"Add to Home Screen"</span>) (<span className="text-lime-400 font-bold font-mono">+</span>).</li>
                                  <li>Toca <span className="text-white font-bold">"Agregar"</span> en la esquina superior derecha.</li>
                                </ol>
                                
                                <div className="text-[10px] text-zinc-500 text-center uppercase tracking-wide border-t border-zinc-800/80 pt-2 font-bold">
                                  ¡Y Listo! Se creará un acceso directo en tu pantalla de inicio que funciona como App Nativa.
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                } />
              </Routes>
            </motion.div>
          )
          ) : (
            <motion.div
              key="app-routes"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full min-h-screen flex flex-col"
            >
              <Routes>
              {/* Rutas Móvil (Dashboard de Usuario) */}
              <Route path="/mobile" element={<MobileLayout />}>
                <Route element={<ProtectedMobileRoute appSettings={appSettings} />}>
                  <Route index element={<WorkoutHome />} />
                  <Route path="library" element={<RoutineLibrary />} />
                  <Route path="awards" element={<Awards />} />
                  <Route path="history" element={<WorkoutHistory />} />
                  <Route path="nutrition" element={<Nutrition />} />
                  <Route path="profile" element={<Profile />} />
                  <Route path="store" element={<MobileStore />} />
                  <Route path="purchases" element={<MobilePurchases />} />
                  <Route path="help" element={<HelpCenter />} />
                  <Route path="privacy" element={<PrivacyPolicy />} />
                  <Route path="coach" element={<MobileCoachDashboard />} />
                </Route>
              </Route>

              <Route path="/mobile/active" element={<ActiveWorkout />} />

              {/* Bloque Admin */}
              {((profile?.role as string) === 'admin' || (profile?.role as string) === 'recepcionista' || (profile?.role as string) === 'coach') && (
                <Route path="/" element={<AdminLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="users" element={<Users />} />
                  <Route path="clients" element={<Clients />} />
                  <Route path="exercises" element={<Exercises />} />
                  <Route path="routines" element={<Routines />} />
                  <Route path="subscriptions" element={<Subscriptions />} />
                  <Route path="admin-payments" element={<Payments />} />
                  <Route path="reports" element={<Reports />} />
                  <Route path="store" element={<Store />} />
                  <Route path="settings" element={<Settings />} />
                  <Route path="birthdays" element={<Birthdays />} />
                </Route>
              )}
              
              <Route path="*" element={<Navigate to={((profile?.role as string) === 'admin' || (profile?.role as string) === 'recepcionista' || (profile?.role as string) === 'coach') ? "/" : "/mobile"} replace />} />
            </Routes>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </BrowserRouter>
  );
}

