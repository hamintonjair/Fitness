import { useState, useEffect, useRef } from 'react';
import { Outlet, Navigate, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { ToastContainer } from '../ui/ToastContainer';
import { useAuthStore } from '../../store/useAuthStore';
import { LogOut, User as UserIcon, CheckCircle, AlertTriangle, XCircle, Bell, Volume2, ShieldCheck, ShieldAlert, ChevronRight, X } from 'lucide-react';
import { settingsService } from '../../services/settingsService';
import { adminService } from '../../services/adminService';
import { motion, AnimatePresence } from 'motion/react';

// Play satisfying double confirmation dings on admin dashboard directly
function playWebSound(type: 'success' | 'warn') {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    
    if (type === 'success') {
      // Gentle soft notification ping
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 (sweet bell)
      gainNode.gain.setValueAtTime(0.12, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else {
      // Alarm alert tone
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      osc1.frequency.setValueAtTime(440, ctx.currentTime);
      osc2.frequency.setValueAtTime(445, ctx.currentTime); // detuned
      
      gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      
      osc1.start();
      osc2.start();
      osc1.stop(ctx.currentTime + 0.45);
      osc2.stop(ctx.currentTime + 0.45);
    }
  } catch (e) {
    console.warn('Web audio sound failed:', e);
  }
}

export function AdminLayout() {
  const { user, profile, signOut } = useAuthStore();
  const navigate = useNavigate();
  const [settings, setSettings] = useState<any>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      const saved = localStorage.getItem('admin-sidebar-collapsed');
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  // Access monitoring real-time states
  const [activeAlert, setActiveAlert] = useState<any>(null);
  const lastCheckinIdRef = useRef<string | null>(null);

  // Expiring Subscriptions Alert State (shows on every system entry if subscriptions expire in <= 5 days)
  const [expiringCount, setExpiringCount] = useState<number>(0);
  const [isExpiringBannerDismissed, setIsExpiringBannerDismissed] = useState<boolean>(false);

  const toggleSidebar = () => {
    const nextState = !sidebarCollapsed;
    setSidebarCollapsed(nextState);
    try {
      localStorage.setItem('admin-sidebar-collapsed', JSON.stringify(nextState));
    } catch {}
  };

  useEffect(() => {
    setSettings(settingsService.getLocalSettings());
    settingsService.getSettings().then(setSettings);

    const onSettingsChanged = (e: any) => setSettings(e.detail);
    window.addEventListener('app-settings-changed', onSettingsChanged);
    return () => window.removeEventListener('app-settings-changed', onSettingsChanged);
  }, []);

  // Check for subscriptions expiring in <= 5 days
  useEffect(() => {
    let active = true;

    async function checkExpiringSubscriptions() {
      try {
        const subs = await adminService.getSubscriptions();
        if (!active || !subs) return;
        
        const now = Date.now();
        const count = subs.filter((sub: any) => {
          if (sub.status !== 'active') return false;
          const endMs = new Date(sub.current_period_end).getTime();
          const diffMs = endMs - now;
          const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
          return diffMs > 0 && diffDays <= 5;
        }).length;

        setExpiringCount(count);
      } catch (e) {
        console.warn('Expiring subscriptions check failed:', e);
      }
    }

    checkExpiringSubscriptions();

    const handleSubsUpdated = () => checkExpiringSubscriptions();
    window.addEventListener('subscriptions-updated', handleSubsUpdated);

    return () => {
      active = false;
      window.removeEventListener('subscriptions-updated', handleSubsUpdated);
    };
  }, []);

  // Poll for newest check-ins in the database or listen to instant local events
  useEffect(() => {
    let active = true;

    const checkNewEntries = async (isInitial = false) => {
      try {
        const logs = await adminService.getCheckinLogs();
        if (!logs || logs.length === 0 || !active) return;

        const newest = logs[0];
        
        if (isInitial) {
          // Just capture the most recent ID so we only alert on brand new check-ins
          lastCheckinIdRef.current = newest.id;
          return;
        }

        if (newest.id && newest.id !== lastCheckinIdRef.current) {
          // We have a new check-in! Verify timeframe to avoid alerting on stale records (e.g. over 30 mins ago)
          const entryTime = new Date(newest.created_at).getTime();
          const now = new Date().getTime();
          
          if (now - entryTime < 90000) { // Under 1.5 minutes old
            lastCheckinIdRef.current = newest.id;
            setActiveAlert(newest);
            playWebSound(newest.status === 'success' ? 'success' : 'warn');
          } else {
            // Stale entry, just keep references up-to-date
            lastCheckinIdRef.current = newest.id;
          }
        }
      } catch (e) {
        console.warn('Real-time check-in polling failed gracefully:', e);
      }
    };

    // First snapshot
    checkNewEntries(true);

    // High durability polling interval (runs every 3.5 seconds)
    const interval = setInterval(() => {
      checkNewEntries(false);
    }, 3500);

    // Instant local broadcast interceptor! (When test validation is performed in the same tab / admin workspace)
    const handleLocalBroadcast = () => {
      checkNewEntries(false);
    };
    window.addEventListener('new-checkin-event', handleLocalBroadcast);

    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('new-checkin-event', handleLocalBroadcast);
    };
  }, []);

  // Double check-in modal auto-dismiss timer
  useEffect(() => {
    if (activeAlert) {
      const timer = setTimeout(() => {
        setActiveAlert(null);
      }, 7000); // Closes automatically after 7 seconds to keep dashboard clear
      return () => clearTimeout(timer);
    }
  }, [activeAlert]);

  // 🛡️ Protección: Solo admins, recepcionistas y coaches
  if ((profile?.role as string) !== 'admin' && (profile?.role as string) !== 'recepcionista') {
    return <Navigate to="/mobile" replace />;
  }

  const primaryColor = settings?.primary_color || '#A3E635';
  let bgClass = "bg-zinc-950";
  let bgInlineStyle: any = {};
  
  const bgStyle = settings?.background_style || 'brand_glow';

  if (bgStyle === 'pure_black') {
    bgClass = "bg-[#000000]";
  } else if (bgStyle === 'coal_vignette') {
    bgInlineStyle = {
      background: 'radial-gradient(circle at center, #1b1b1f 0%, #09090b 100%)'
    };
  } else if (bgStyle === 'brand_glow') {
    bgInlineStyle = {
      background: `radial-gradient(circle at 85% 85%, ${primaryColor}1f 0%, #09090b 65%, #000000 100%)`
    };
  } else if (bgStyle === 'brand_aurora') {
    bgInlineStyle = {
      background: `radial-gradient(ellipse at top left, ${primaryColor}22 0%, transparent 50%), radial-gradient(ellipse at bottom right, ${primaryColor}18 0%, #09090b 80%)`
    };
  } else if (bgStyle === 'ocean_deep') {
    bgInlineStyle = {
      background: 'radial-gradient(circle at 80% 20%, #0f172a 0%, #020617 65%, #000000 100%), radial-gradient(circle at 20% 80%, #0369a122 0%, transparent 50%)'
    };
  } else if (bgStyle === 'cyber_violet') {
    bgInlineStyle = {
      background: 'radial-gradient(circle at 80% 20%, #2e1065 0%, #090514 65%, #000000 100%), radial-gradient(circle at 15% 85%, #7e22ce22 0%, transparent 50%)'
    };
  } else if (bgStyle === 'amber_sunset') {
    bgInlineStyle = {
      background: 'radial-gradient(circle at 85% 85%, #451a03 0%, #0c0a09 65%, #000000 100%), radial-gradient(circle at 15% 15%, #b4530922 0%, transparent 50%)'
    };
  } else if (bgStyle === 'bio_emerald') {
    bgInlineStyle = {
      background: 'radial-gradient(circle at 85% 15%, #064e3b 0%, #022c22 65%, #000000 100%), radial-gradient(circle at 15% 85%, #05966922 0%, transparent 50%)'
    };
  } else if (bgStyle === 'slate_clean') {
    bgInlineStyle = {
      background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)'
    };
  }

  return (
    <div 
      className={`flex h-screen h-dvh w-full max-w-[100vw] ${bgClass} overflow-hidden relative transition-all duration-700`}
      style={bgInlineStyle}
    >
      {/* 🏛️ PORTAL AMBIENT BRAND BACKDROP */}
      {settings?.banner_url && (
        <div 
          className="absolute inset-0 pointer-events-none z-0 opacity-[4%] mix-blend-color-dodge bg-cover bg-center filter blur-2xl scale-105 select-none overflow-hidden transition-all duration-1000"
          style={{ backgroundImage: `url(${settings.banner_url})` }}
        />
      )}

      <ToastContainer />
      <Sidebar collapsed={sidebarCollapsed} setCollapsed={toggleSidebar} />
      
      <div className="flex flex-1 min-w-0 flex-col bg-transparent overflow-hidden relative z-10">
        <header className="h-16 shrink-0 border-b border-zinc-800 px-4 md:px-8 flex items-center justify-between bg-zinc-950/20 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <span className="text-zinc-500 text-sm">Panel de Administración</span>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-medium text-white">{user?.email?.split('@')[0]}</p>
                <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">
                  {profile?.role === 'admin' ? 'Super Admin' : profile?.role === 'coach' ? 'Entrenador' : 'Staff'}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center border border-zinc-700 overflow-hidden">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <UserIcon className="w-5 h-5 text-zinc-400" />
                )}
              </div>
            </div>
            <button
              onClick={signOut}
              className="p-2 text-zinc-500 hover:text-white transition-colors"
              title="Cerrar sesión"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Expiring Subscriptions System-wide Persistent Alert Banner */}
        {expiringCount > 0 && !isExpiringBannerDismissed && (
          <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 md:px-8 py-3 flex items-center justify-between gap-3 text-amber-200 transition-all shrink-0 z-20">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-1.5 bg-amber-500/20 rounded-xl text-amber-400 shrink-0">
                <AlertTriangle className="w-5 h-5 animate-pulse" />
              </div>
              <p className="text-xs sm:text-sm font-bold truncate">
                <span className="text-white font-extrabold">{expiringCount} membresía{expiringCount > 1 ? 's' : ''}</span> por vencer en los próximos 5 días.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  navigate('/subscriptions?tab=expiring');
                }}
                className="px-3.5 py-1.5 bg-amber-400 text-black hover:bg-amber-300 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-md hover:scale-105 active:scale-95 cursor-pointer flex items-center gap-1"
              >
                <span>Ver Suscripciones</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsExpiringBannerDismissed(true)}
                className="p-1.5 text-amber-400/80 hover:text-white hover:bg-amber-500/20 rounded-lg transition-all cursor-pointer"
                title="Cerrar notificación temporalmente"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden bg-transparent p-4 md:p-8 relative z-10">
          <Outlet />
        </main>
      </div>

      {/* Real-time Entrance Check-in Big Alert Banner (for Admins) */}
      <AnimatePresence>
        {activeAlert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
            onClick={() => setActiveAlert(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className={`w-full max-w-sm p-8 rounded-[2.5rem] border text-center space-y-6 shadow-2xl relative ${
                activeAlert.status === 'success'
                  ? 'bg-zinc-900 border-lime-500/40 shadow-lime-500/10'
                  : 'bg-zinc-900 border-red-500/40 shadow-red-500/10'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {activeAlert.status === 'success' ? (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-lime-400 text-black p-4 rounded-full shadow-[0_0_30px_rgba(163,230,53,0.45)]">
                  <ShieldCheck className="w-10 h-10 stroke-[2.5]" />
                </div>
              ) : (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-500 text-white p-4 rounded-full shadow-[0_0_30px_rgba(239,68,68,0.45)]">
                  <ShieldAlert className="w-10 h-10 stroke-[2.5]" />
                </div>
              )}

              <div className="pt-4 space-y-1">
                <span className={`text-[10px] font-black uppercase tracking-[0.25em] border px-3 py-1 rounded-full ${
                  activeAlert.status === 'success' 
                    ? 'bg-lime-400/10 text-lime-400 border-lime-400/20' 
                    : 'bg-red-400/10 text-red-400 border-red-400/20'
                }`}>
                  {activeAlert.status === 'success' ? 'INGRESO AUTORIZADO' : 'INGRESO NEGADO'}
                </span>
                <h3 className="text-2xl md:text-3xl font-black text-white uppercase italic tracking-tight pt-2">
                  {activeAlert.athlete_name || 'Atleta'}
                </h3>
                <p className="text-zinc-500 text-xs font-mono">
                  Identificación: {activeAlert.cedula_entered}
                </p>
              </div>

              {/* Avatar if exists */}
              <div className="flex justify-center">
                <div className="w-24 h-24 rounded-2xl border-2 border-zinc-800 bg-zinc-950 overflow-hidden flex items-center justify-center">
                  {activeAlert.profiles?.avatar_url ? (
                    <img
                      src={activeAlert.profiles.avatar_url}
                      alt=""
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <UserIcon className="w-10 h-10 text-zinc-700" />
                  )}
                </div>
              </div>

              {/* Msg/Actions */}
              <div className="bg-zinc-950 border border-zinc-900 rounded-2xl p-4 space-y-1 font-mono">
                {activeAlert.status === 'success' ? (
                  <>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Estado Suscripción</p>
                    <p className="text-xs text-lime-400 font-black">MEMBRESÍA ACTIVA</p>
                  </>
                ) : (
                  <>
                    <p className="text-[10px] text-red-400 font-black tracking-widest">MEMBRESÍA INACTIVA / VENCIDA</p>
                    <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                      {activeAlert.error_message || 'El atleta no cuenta con membresías o su plan ha vencido.'}
                    </p>
                  </>
                )}
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setActiveAlert(null)}
                  className="w-full py-3.5 bg-zinc-800 hover:bg-zinc-750 text-white text-xs font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer"
                >
                  Cerrar Alerta
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
