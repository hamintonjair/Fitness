import { useState, useEffect } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { ToastContainer } from '../ui/ToastContainer';
import { useAuthStore } from '../../store/useAuthStore';
import { LogOut, User as UserIcon } from 'lucide-react';
import { settingsService } from '../../services/settingsService';

export function AdminLayout() {
  const { user, profile, signOut } = useAuthStore();
  const [settings, setSettings] = useState<any>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      const saved = localStorage.getItem('admin-sidebar-collapsed');
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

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

  // 🛡️ Protección: Solo admins, recepcionistas y coaches
  if ((profile?.role as string) !== 'admin' && (profile?.role as string) !== 'recepcionista') {
    return <Navigate to="/mobile" replace />;
  }

  const primaryColor = settings?.primary_color || '#A3E635';
  let bgClass = "bg-zinc-950";
  let bgInlineStyle: any = {};
  
  if (settings?.background_style === 'pure_black') {
    bgClass = "bg-[#000000]";
  } else if (settings?.background_style === 'coal_vignette') {
    bgInlineStyle = {
      background: 'radial-gradient(circle at center, #1b1b1f 0%, #09090b 100%)'
    };
  } else if (settings?.background_style === 'brand_glow') {
    bgInlineStyle = {
      background: `radial-gradient(circle at 85% 85%, ${primaryColor}0f 0%, #09090b 65%, #000000 100%)`
    };
  } else if (settings?.background_style === 'brand_aurora') {
    bgInlineStyle = {
      background: `linear-gradient(135deg, ${primaryColor}06 0%, #09090b 50%, ${primaryColor}0b 100%)`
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

        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden bg-transparent p-4 md:p-8 relative z-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
