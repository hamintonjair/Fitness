import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { useToastStore } from './store/useToastStore';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { useAuthStore } from './store/useAuthStore';
import { settingsService } from './services/settingsService';
import { subscriptionService } from './services/subscriptionService';
import { LogIn, Dumbbell, AlertTriangle, ExternalLink, Settings as SettingsIcon, WifiOff, Eye, EyeOff, Smartphone, Download, Apple, ChevronUp, ChevronDown, Share, User, ChevronRight, KeyRound } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { lazy, Suspense } from 'react';

function LoadingScreen({ logoUrl }: { logoUrl?: string }) {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-zinc-950">
      <motion.div
        animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
        transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
      >
        {logoUrl ? (
          <img src={logoUrl} alt="Loading..." className="h-16 rounded-xl object-contain" />
        ) : (
          <Dumbbell className="h-12 w-12 text-lime-400" />
        )}
      </motion.div>
    </div>
  );
}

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
import { ErrorBoundary } from './components/common/ErrorBoundary';

// Admin Views
const Dashboard = lazy(() => import('./views/admin/Dashboard').then(m => ({ default: m.Dashboard })));
const Users = lazy(() => import('./views/admin/Users').then(m => ({ default: m.Users })));
const Clients = lazy(() => import('./views/admin/Clients').then(m => ({ default: m.Clients })));
const Exercises = lazy(() => import('./views/admin/Exercises').then(m => ({ default: m.Exercises })));
const Routines = lazy(() => import('./views/admin/Routines').then(m => ({ default: m.Routines })));
const Subscriptions = lazy(() => import('./views/admin/Subscriptions').then(m => ({ default: m.Subscriptions })));
const Payments = lazy(() => import('./views/admin/Payments').then(m => ({ default: m.Payments })));
const Reports = lazy(() => import('./views/admin/Reports').then(m => ({ default: m.Reports })));
const Settings = lazy(() => import('./views/admin/Settings').then(m => ({ default: m.Settings })));
const Store = lazy(() => import('./views/admin/Store').then(m => ({ default: m.Store })));
const Birthdays = lazy(() => import('./views/admin/Birthdays').then(m => ({ default: m.Birthdays })));
const CheckinLogs = lazy(() => import('./views/admin/CheckinLogs'));

// Mobile Views
const WorkoutHome = lazy(() => import('./views/mobile/WorkoutHome').then(m => ({ default: m.WorkoutHome })));
const ActiveWorkout = lazy(() => import('./views/mobile/ActiveWorkout').then(m => ({ default: m.ActiveWorkout })));
const RoutineLibrary = lazy(() => import('./views/mobile/RoutineLibrary').then(m => ({ default: m.RoutineLibrary })));
const Awards = lazy(() => import('./views/mobile/Awards').then(m => ({ default: m.Awards })));
const Profile = lazy(() => import('./views/mobile/Profile').then(m => ({ default: m.Profile })));
const MobileStore = lazy(() => import('./views/mobile/MobileStore').then(m => ({ default: m.MobileStore })));
const WorkoutHistory = lazy(() => import('./views/mobile/WorkoutHistory').then(m => ({ default: m.WorkoutHistory })));
const Nutrition = lazy(() => import('./views/mobile/Nutrition').then(m => ({ default: m.Nutrition })));
const MobileCoachDashboard = lazy(() => import('./views/mobile/MobileCoachDashboard'));
const MobilePurchases = lazy(() => import('./views/mobile/MobilePurchases').then(m => ({ default: m.MobilePurchases })));

// Global/Shared Views
const HelpCenter = lazy(() => import('./views/mobile/HelpCenter'));
const PrivacyPolicy = lazy(() => import('./views/PrivacyPolicy'));
const TotemCheckin = lazy(() => import('./views/TotemCheckin'));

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

    // Detect password recovery or errors in URL hash/search on initial mount
    const checkRecoveryParams = () => {
      const hash = window.location.hash;
      const search = window.location.search;
      
      const checkParams = (queryString: string) => {
        const params = new URLSearchParams(queryString);
        const type = params.get('type');
        const error = params.get('error');
        const errorCode = params.get('error_code');
        const errorDescription = params.get('error_description');

        if (type === 'recovery') {
          setIsResettingPassword(true);
          return true;
        } else if (errorCode === 'otp_expired' || error === 'unauthorized_client' || error) {
          const decodedDesc = errorDescription 
            ? decodeURIComponent(errorDescription.replace(/\+/g, ' ')) 
            : 'El enlace para restablecer tu contraseña ha expirado o ya ha sido utilizado.';
          showToast(decodedDesc, 'error', 7000);
          return true;
        }
        return false;
      };

      if (hash) {
        checkParams(hash.replace('#', '?'));
      }
      if (search) {
        checkParams(search);
      }
    };
    checkRecoveryParams();

    // Initial session check with emergency timeout to prevent hang on reload
    let isMounted = true;
    const sessionTimeout = setTimeout(() => {
      // Safety unlock: force loading = false if Supabase auth hangs or deadlocks on reload
      useAuthStore.setState({ loading: false });
    }, 2500);

    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        if (!isMounted) return;
        clearTimeout(sessionTimeout);
        setUser(session?.user ?? null);
      })
      .catch((err) => {
        console.warn('⚠️ Error al consultar getSession en recarga:', err);
        if (!isMounted) return;
        clearTimeout(sessionTimeout);
        useAuthStore.setState({ loading: false });
      });

    // Auth listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsResettingPassword(true);
      }
      await setUser(session?.user ?? null);
    });

    return () => {
      isMounted = false;
      clearTimeout(sessionTimeout);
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
  const [showApkNews, setShowApkNews] = useState(false);
  const [experienceType, setExperienceType] = useState<'particular' | 'gimnasio' | null>(() => {
    return localStorage.getItem('flexflow-experience-type') as any;
  });

  // Password Reset Recovery State
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setEmail('');
      setPassword('');
      setAuthError(null);
    }
  }, [user]);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);

    const minLen = appSettings?.min_password_length || 6;
    if (newPassword.length < minLen) {
      setResetError(`La contraseña debe tener al menos ${minLen} caracteres.`);
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setResetError('Las contraseñas no coinciden.');
      return;
    }

    setResetLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      showToast('¡Contraseña restablecida con éxito!', 'success', 5000);
      setIsResettingPassword(false);
      setNewPassword('');
      setConfirmNewPassword('');
      
      // Navigate to home or let user continue as logged-in
    } catch (err: any) {
      console.error(err);
      setResetError(err.message || 'Error al actualizar la contraseña. Inténtalo de nuevo.');
    } finally {
      setResetLoading(false);
    }
  };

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
        // 1. Check if email already exists in profiles using RPC (RLS friendly)
        const normalizedEmail = email.trim().toLowerCase();
        const { data: exists, error: checkError } = await supabase
          .rpc('check_email_exists', { email_to_check: normalizedEmail });

        if (checkError) {
          console.error('Error checking email:', checkError);
        }

        if (exists) {
          throw new Error(`El correo electrónico '${normalizedEmail}' ya está registrado en el sistema.`);
        }

        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              full_name: normalizedEmail.split('@')[0],
              user_type: localStorage.getItem('flexflow-experience-type') || 'gimnasio'
            }
          }
        });

        if (error) throw error;
        
        // Supabase behavior: If email confirmation is ON and user exists, data.user is returned but identities is [].
        // If identities is missing or empty, it means the user was already registered.
        const userExists = data?.user && (!data.user.identities || data.user.identities.length === 0);
        
        if (userExists) {
          throw new Error(`El correo '${normalizedEmail}' ya está siendo usado por otra cuenta. Si es tuya, intenta recuperar la contraseña.`);
        }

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
    return <LoadingScreen logoUrl={appSettings?.logo_url} />;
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
  const isDirectPublicRoute = typeof window !== 'undefined' && (
    window.location.pathname.startsWith('/totem') || 
    window.location.pathname.startsWith('/mobile/privacy')
  );

  return (
    <BrowserRouter>
      <ErrorBoundary>
        <div className="min-h-screen bg-black text-white font-sans selection:bg-lime-400 selection:text-black transition-colors duration-500">
          <OfflineNotice enabled={appSettings?.allow_offline_sync} />
          <AnimatePresence mode="wait">
            {!user ? (
              (!isDirectPublicRoute && experienceType === null) ? (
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
                      BIENVENIDO A <span className="text-lime-400">MONSTER</span>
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
                    MONSTER PLATFORMS • RED DE SALUD INTELIGENTE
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
                  <Route path="totem" element={<Suspense fallback={<LoadingScreen />}><TotemCheckin /></Suspense>} />
                  <Route path="mobile/privacy" element={<Suspense fallback={<LoadingScreen />}><PrivacyPolicy /></Suspense>} />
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
                             <img src={appSettings.logo_url} alt="Gym Logo" className="h-20 rounded-2xl object-contain drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]" />
                          </div>
                        ) : (
                          <div className="inline-flex p-5 bg-lime-400 text-black rounded-3xl rotate-12 shadow-[0_10px_30px_rgba(163,230,53,0.3)]">
                            <Dumbbell className="w-10 h-10" />
                          </div>
                        )}
                        <h1 className="text-3xl font-black tracking-tight text-white italic pt-4">
                          {experienceType === 'particular' ? 'MONSTER PERSONAL' : (appSettings?.gym_name || 'MONSTER PRO')}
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
                      
                      <div className="flex flex-col gap-3 px-4 py-5 border-t border-zinc-800/50">
                        <p className="text-[10px] text-center text-zinc-500 font-black uppercase tracking-[0.2em] mb-1">Descarga la App Oficial</p>
                        <div className="flex gap-2">
                          <a 
                            href="https://apkpure.com/p/com.haminton.fitnesspro" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex-1 bg-zinc-900/50 border border-zinc-800 hover:border-lime-400 p-3 rounded-2xl flex flex-col items-center gap-1 transition-all group"
                          >
                            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest group-hover:text-lime-400">Ver en</span>
                            <span className="text-xs font-black text-white italic tracking-tighter">APKPURE</span>
                          </a>
                          <a 
                            href="https://drive.google.com/drive/folders/14wsw38TSpimH8rGvZFuDwk3UK0pDF881?usp=sharing" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex-1 bg-lime-400/10 border border-lime-400/20 p-3 rounded-2xl flex flex-col items-center gap-1 hover:bg-lime-400/20 transition-all active:scale-95 group"
                          >
                            <span className="text-[9px] font-black text-lime-400 uppercase tracking-widest">Descarga</span>
                            <span className="text-xs font-black text-white italic tracking-tighter uppercase">Directa</span>
                          </a>
                          <button 
                            type="button"
                            onClick={() => {
                              setShowIosInstructions(!showIosInstructions);
                              try { Haptics.impact({ style: ImpactStyle.Light }); } catch (e) {}
                            }}
                            className={`flex-1 ${showIosInstructions ? 'bg-white/10 border-white/20' : 'bg-zinc-900/50 border-zinc-800'} border hover:border-white/40 p-3 rounded-2xl flex flex-col items-center gap-1 transition-all active:scale-95 group`}
                          >
                            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest group-hover:text-white text-center">Instalar</span>
                            <span className="text-xs font-black text-white italic tracking-tighter uppercase text-center">iPhone / iOS</span>
                          </button>
                        </div>

                        <AnimatePresence>
                          {showIosInstructions && (
                            <motion.div 
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="bg-zinc-950/50 p-4 rounded-2xl border border-zinc-800/80 space-y-3 mt-1">
                                <p className="font-black text-zinc-500 text-center uppercase tracking-widest text-[9px] italic">
                                  Pasos para usar en iPhone
                                </p>
                                
                                <ol className="list-decimal list-inside space-y-1.5 text-zinc-400 text-[10px] font-medium">
                                  <li>Abre <span className="text-white font-bold">Safari</span> e ingresa al enlace oficial de la App.</li>
                                  <li>Toca el botón de <span className="text-white font-bold">Compartir</span> (<Share className="w-3 h-3 inline text-white mx-0.5" />) en Safari.</li>
                                  <li>Desliza y presiona <span className="text-white font-bold">"Agregar al inicio"</span> (<span className="text-lime-400 font-bold">+</span>).</li>
                                  <li>Toca <span className="text-white font-bold">"Agregar"</span> en la esquina superior derecha.</li>
                                </ol>
                                
                                <div className="text-[9px] text-zinc-600 text-center uppercase tracking-wide border-t border-zinc-800/80 pt-2 font-bold leading-relaxed">
                                  Esto creará un acceso directo en tu pantalla que funciona como App Nativa.
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <button
                          type="button"
                          onClick={() => {
                            setShowApkNews(!showApkNews);
                            try { Haptics.impact({ style: ImpactStyle.Light }); } catch (e) {}
                          }}
                          className="text-[10px] text-zinc-500 hover:text-lime-400 font-black uppercase tracking-widest text-center mt-2 flex items-center justify-center gap-1.5 transition-colors w-full"
                        >
                          <span>🔥 Ver Novedades de la App Móvil</span>
                          {showApkNews ? <ChevronUp className="w-3.5 h-3.5 text-lime-400 animate-pulse" /> : <ChevronDown className="w-3.5 h-3.5 text-lime-400" />}
                        </button>

                        <AnimatePresence>
                          {showApkNews && (
                            <motion.div 
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="bg-zinc-950/50 p-4 rounded-2xl border border-zinc-800/80 space-y-3 mt-1.5 text-left">
                                <p className="font-black text-lime-400 text-center uppercase tracking-widest text-[9px] italic flex items-center justify-center gap-1">
                                  ⚡ Novedades de la Versión 1.3.0 (APKPURE & Directa)
                                </p>
                                
                                <ul className="space-y-2 text-zinc-400 text-[10px] font-medium">
                                  <li className="flex gap-2">
                                    <span className="text-lime-400 font-black">•</span>
                                    <span><strong className="text-zinc-200">Pantalla Siempre Encendida:</strong> El temporizador mantiene la luz del dispositivo activa para evitar que se apague o atenúe durante el entrenamiento.</span>
                                  </li>
                                  <li className="flex gap-2">
                                    <span className="text-lime-400 font-black">•</span>
                                    <span><strong className="text-zinc-200">Tienda Virtual y Compras en Perfil:</strong> Accede de forma directa a la Tienda Virtual y consulta tus compras anteriores de forma rápida directamente desde el perfil.</span>
                                  </li>
                                  <li className="flex gap-2">
                                    <span className="text-lime-400 font-black">•</span>
                                    <span><strong className="text-zinc-200">Sincronización de Rutinas y Pagos:</strong> Sincroniza al instante tus rutinas, asistencias, membresías y consumos en segundo plano.</span>
                                  </li>
                                  <li className="flex gap-2">
                                    <span className="text-lime-400 font-black">•</span>
                                    <span><strong className="text-zinc-200">Rendimiento Optimizado:</strong> Menor consumo de batería, carga ultra-rápida y diseño adaptado a cualquier pantalla de dispositivo móvil.</span>
                                  </li>
                                </ul>
                                
                                <div className="text-[9px] text-zinc-650 text-center uppercase tracking-wide border-t border-zinc-800/80 pt-2 font-bold leading-relaxed">
                                  Mantén tu aplicación actualizada descargando siempre la última versión para disfrutar de la experiencia completa.
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <p className="text-[9px] text-center text-zinc-600 font-bold uppercase tracking-widest px-8 pt-4 border-t border-zinc-800/40">
                        Seguridad gestionada por Supabase Auth & RLS.
                        <br />
                        <a href="/mobile/privacy" className="inline-block mt-2 text-zinc-500 hover:text-lime-400 transition-colors">Ver Política de Privacidad</a>
                      </p>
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
                  <Route index element={<Suspense fallback={<LoadingScreen />}><WorkoutHome /></Suspense>} />
                  <Route path="library" element={<Suspense fallback={<LoadingScreen />}><RoutineLibrary /></Suspense>} />
                  <Route path="awards" element={<Suspense fallback={<LoadingScreen />}><Awards /></Suspense>} />
                  <Route path="history" element={<Suspense fallback={<LoadingScreen />}><WorkoutHistory /></Suspense>} />
                  <Route path="nutrition" element={<Suspense fallback={<LoadingScreen />}><Nutrition /></Suspense>} />
                  <Route path="profile" element={<Suspense fallback={<LoadingScreen />}><Profile /></Suspense>} />
                  <Route path="store" element={<Suspense fallback={<LoadingScreen />}><MobileStore /></Suspense>} />
                  <Route path="purchases" element={<Suspense fallback={<LoadingScreen />}><MobilePurchases /></Suspense>} />
                  <Route path="help" element={<Suspense fallback={<LoadingScreen />}><HelpCenter /></Suspense>} />
                  <Route path="privacy" element={<Suspense fallback={<LoadingScreen />}><PrivacyPolicy /></Suspense>} />
                  <Route path="coach" element={<Suspense fallback={<LoadingScreen />}><MobileCoachDashboard /></Suspense>} />
                </Route>
              </Route>

              <Route path="/mobile/active" element={<Suspense fallback={<LoadingScreen />}><ActiveWorkout /></Suspense>} />

              {/* Bloque Admin */}
              {((profile?.role as string) === 'admin' || (profile?.role as string) === 'recepcionista' || (profile?.role as string) === 'coach') && (
                <Route path="/" element={<AdminLayout />}>
                  <Route index element={<Suspense fallback={<LoadingScreen />}><Dashboard /></Suspense>} />
                  <Route path="users" element={<Suspense fallback={<LoadingScreen />}><Users /></Suspense>} />
                  <Route path="clients" element={<Suspense fallback={<LoadingScreen />}><Clients /></Suspense>} />
                  <Route path="exercises" element={<Suspense fallback={<LoadingScreen />}><Exercises /></Suspense>} />
                  <Route path="routines" element={<Suspense fallback={<LoadingScreen />}><Routines /></Suspense>} />
                  <Route path="subscriptions" element={<Suspense fallback={<LoadingScreen />}><Subscriptions /></Suspense>} />
                  <Route path="admin-payments" element={<Suspense fallback={<LoadingScreen />}><Payments /></Suspense>} />
                  <Route path="reports" element={<Suspense fallback={<LoadingScreen />}><Reports /></Suspense>} />
                  <Route path="store" element={<Suspense fallback={<LoadingScreen />}><Store /></Suspense>} />
                  <Route path="settings" element={<Suspense fallback={<LoadingScreen />}><Settings /></Suspense>} />
                  <Route path="birthdays" element={<Suspense fallback={<LoadingScreen />}><Birthdays /></Suspense>} />
                  <Route path="checkin-logs" element={<Suspense fallback={<LoadingScreen />}><CheckinLogs /></Suspense>} />
                </Route>
              )}
              
              <Route path="totem" element={<Suspense fallback={<LoadingScreen />}><TotemCheckin /></Suspense>} />
              
              <Route path="*" element={<Navigate to={((profile?.role as string) === 'admin' || (profile?.role as string) === 'recepcionista' || (profile?.role as string) === 'coach') ? "/" : "/mobile"} replace />} />
            </Routes>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Modal de Restablecer Contraseña */}
        <AnimatePresence>
          {isResettingPassword && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/90 backdrop-blur-md p-4"
            >
              <motion.div
                initial={{ scale: 0.95, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 20 }}
                className="w-full max-w-md bg-zinc-900 border border-zinc-800 p-8 rounded-[2.5rem] shadow-2xl space-y-6"
              >
                <div className="text-center space-y-2">
                  <div className="inline-flex p-4 bg-lime-400 text-black rounded-3xl rotate-12 mb-2">
                    <KeyRound className="w-8 h-8" />
                  </div>
                  <h2 className="text-2xl font-black uppercase text-white italic tracking-tight">
                    Restablecer Contraseña
                  </h2>
                  <p className="text-zinc-500 font-bold uppercase tracking-widest text-[9px]">
                    Establece tu nueva contraseña de acceso
                  </p>
                </div>

                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 px-1">
                      Nueva Contraseña
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        className="w-full bg-zinc-800 border border-zinc-700 text-white px-5 py-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-lime-400 transition-all text-sm"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:text-lime-400 transition-colors"
                      >
                        {showNewPassword ? <EyeOff className="w-5 h-5 text-white" /> : <Eye className="w-5 h-5 text-white" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 px-1">
                      Confirmar Contraseña
                    </label>
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Repite tu contraseña"
                      className="w-full bg-zinc-800 border border-zinc-700 text-white px-5 py-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-lime-400 transition-all text-sm"
                      required
                    />
                  </div>

                  {resetError && (
                    <p className={`text-[10px] font-bold uppercase text-center py-2 rounded-xl border text-red-400 bg-red-400/10 border-red-400/20`}>
                      {resetError}
                    </p>
                  )}

                  <div className="pt-2 flex flex-col gap-2">
                    <button
                      type="submit"
                      disabled={resetLoading}
                      className="w-full bg-lime-400 text-black font-black py-4 rounded-2xl hover:bg-lime-300 transition-all active:scale-95 text-xs uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {resetLoading ? 'Guardando...' : 'Guardar nueva contraseña'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsResettingPassword(false)}
                      className="w-full text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-white transition-colors py-2"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

