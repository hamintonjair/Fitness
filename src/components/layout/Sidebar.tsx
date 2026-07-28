import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { 
  BarChart3, 
  Users, 
  Dumbbell, 
  Settings,
  LayoutDashboard,
  Award,
  CreditCard,
  UserCheck,
  Coffee,
  Cake,
  ChevronLeft,
  ChevronRight,
  ClipboardList
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { settingsService } from '../../services/settingsService';
import { adminService } from '../../services/adminService';
import { useAuthStore } from '../../store/useAuthStore';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Tótem de Acceso', href: '/totem', icon: UserCheck, roles: ['admin', 'recepcionista'], target: '_blank' },
  { name: 'Registro de Accesos', href: '/checkin-logs', icon: ClipboardList, roles: ['admin', 'recepcionista'] },
  { name: 'Equipo', href: '/users', icon: UserCheck, roles: ['admin'] },
  { name: 'Clientes', href: '/clients', icon: Users, roles: ['admin', 'recepcionista', 'coach'] },
  { name: 'Ejercicios', href: '/exercises', icon: Dumbbell, roles: ['coach'] },
  { name: 'Rutinas', href: '/routines', icon: Award, roles: ['coach'] },
  { name: 'Tienda y Cafetería', href: '/store', icon: Coffee, roles: ['admin', 'recepcionista', 'coach'] },
  { name: 'Suscripciones', href: '/subscriptions', icon: Award, roles: ['admin', 'recepcionista'] },
  { name: 'Pagos', href: '/admin-payments', icon: CreditCard, roles: ['admin'] },
  { name: 'Reportes', href: '/reports', icon: BarChart3, roles: ['admin'] },
  { name: 'Cumpleaños', href: '/birthdays', icon: Cake, roles: ['admin', 'recepcionista', 'coach'] },
];

export function Sidebar({ collapsed, setCollapsed }: SidebarProps) {
  const { profile } = useAuthStore();
  const [gymName, setGymName] = useState('Fitness Admin');
  const [logoUrl, setLogoUrl] = useState('');
  const [upcomingBirthdaysCount, setUpcomingBirthdaysCount] = useState<number>(0);

  const filteredNavigation = navigation.filter(item => {
    if (!item.roles) return true;
    return item.roles.includes(profile?.role as string);
  });

  useEffect(() => {
    try {
      const local = settingsService.getLocalSettings();
      if (local) {
        if (local.gym_name) setGymName(local.gym_name);
        if (local.logo_url) setLogoUrl(local.logo_url);
      }
    } catch (e) {
      console.warn('Error reading local settings', e);
    }

    const loadBirthdaysCount = async () => {
      try {
        const allProfiles = await adminService.getAllProfiles();
        if (!allProfiles) return;
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let count = 0;
        allProfiles.forEach((p: any) => {
          if (!p.birth_date) return;
          const parts = p.birth_date.split('-');
          let birthDate: Date;
          if (parts.length === 3) {
            birthDate = new Date(
              parseInt(parts[0], 10),
              parseInt(parts[1], 10) - 1,
              parseInt(parts[2], 10),
              0, 0, 0, 0
            );
          } else {
            birthDate = new Date(p.birth_date);
            birthDate.setHours(0,0,0,0);
          }

          const isTodayBirthday = today.getMonth() === birthDate.getMonth() && today.getDate() === birthDate.getDate();
          if (isTodayBirthday) {
            count++;
            return;
          }

          const nextBirthday = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
          if (today > nextBirthday) {
            nextBirthday.setFullYear(today.getFullYear() + 1);
          }

          const diffTime = nextBirthday.getTime() - today.getTime();
          const daysUntil = Math.round(diffTime / (1000 * 60 * 60 * 24));
          if (daysUntil >= 0 && daysUntil <= 5) {
            count++;
          }
        });

        setUpcomingBirthdaysCount(count);
      } catch (e) {
        console.warn('Error calculating upcoming birthdays in Sidebar:', e);
      }
    };

    loadBirthdaysCount();

    // Listen to potential changes in storage to update metadata live
    const handleStorage = () => {
      try {
        const local = settingsService.getLocalSettings();
        if (local) {
          if (local.gym_name) setGymName(local.gym_name);
          if (local.logo_url) setLogoUrl(local.logo_url);
        }
      } catch (e) {}
    };

    const handleSettingsUpdate = (settings: any) => {
       if (settings.gym_name) setGymName(settings.gym_name);
       if (settings.logo_url) setLogoUrl(settings.logo_url);
    };

    const handleSettingsChanged = (e: any) => handleSettingsUpdate(e.detail);
    window.addEventListener('app-settings-changed', handleSettingsChanged);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('flexflow-birthdays-changed', loadBirthdaysCount);

    return () => {
       window.removeEventListener('storage', handleStorage);
       window.removeEventListener('app-settings-changed', handleSettingsChanged);
       window.removeEventListener('flexflow-birthdays-changed', loadBirthdaysCount);
    };
  }, []);

  return (
    <div className={cn(
      "flex flex-col bg-zinc-900 border-r border-zinc-800 h-full relative transition-all duration-350 ease-in-out shrink-0",
      collapsed ? "w-20" : "w-64"
    )}>
      {/* Botón de Contracción/Expansión */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute top-6 -right-3.5 z-50 w-7 h-7 rounded-full bg-zinc-850 border border-zinc-750 hover:border-lime-400 text-zinc-400 hover:text-white flex items-center justify-center shadow-lg transition-all cursor-pointer hover:scale-105"
        title={collapsed ? "Expandir menú" : "Colapsar menú"}
      >
        {collapsed ? <ChevronRight className="w-4 h-4 text-lime-400" /> : <ChevronLeft className="w-4 h-4 text-lime-400" />}
      </button>

      <div className={cn(
        "p-6 flex items-center border-b border-zinc-850/40 mb-2 transition-all duration-300",
        collapsed ? "justify-center px-4" : "gap-3"
      )}>
        {logoUrl ? (
          <img src={logoUrl} alt="Logo" className="w-8 h-8 rounded-lg object-contain shrink-0" referrerPolicy="no-referrer" />
        ) : (
          <Dumbbell className="w-8 h-8 text-lime-400 shrink-0" />
        )}
        <span className={cn(
          "text-sm font-black tracking-tight text-white uppercase truncate transition-all duration-300 inline-block",
          collapsed ? "w-0 opacity-0 ml-0" : "w-auto opacity-100 ml-3"
        )}>
          {gymName}
        </span>
      </div>
      
      <nav className="flex-1 px-4 space-y-1 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-zinc-800">
        {filteredNavigation.map((item) => {
          const isExternal = item.target === '_blank';
          if (isExternal) {
            return (
              <a
                key={item.name}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "flex items-center rounded-xl transition-all duration-200 text-zinc-400 hover:text-white hover:bg-zinc-800",
                  collapsed ? "justify-center p-3" : "gap-3 px-4 py-3 text-sm font-medium"
                )}
                title={collapsed ? item.name : undefined}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                <span className={cn(
                  "text-sm font-medium transition-all duration-300 whitespace-nowrap overflow-hidden inline-block",
                  collapsed ? "w-0 opacity-0 ml-0" : "w-auto opacity-100 ml-3"
                )}>
                  {item.name}
                </span>
              </a>
            );
          }
          return (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) => cn(
                "flex items-center rounded-xl transition-all duration-200 relative",
                collapsed ? "justify-center p-3" : "gap-3 px-4 py-3 text-sm font-medium",
                isActive 
                  ? "bg-lime-400 text-black shadow-[0_0_15px_rgba(163,230,53,0.2)]" 
                  : "text-zinc-400 hover:text-white hover:bg-zinc-800"
              )}
              title={collapsed ? item.name : undefined}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              <span className={cn(
                "text-sm font-medium transition-all duration-300 whitespace-nowrap overflow-hidden inline-block flex-1",
                collapsed ? "w-0 opacity-0 ml-0" : "w-auto opacity-100 ml-3"
              )}>
                {item.name}
              </span>
              {item.href === '/birthdays' && upcomingBirthdaysCount > 0 && (
                collapsed ? (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-amber-400 text-black text-[9px] font-mono font-black flex items-center justify-center shadow-lg border border-black animate-bounce">
                    {upcomingBirthdaysCount}
                  </span>
                ) : (
                  <span className="ml-auto px-2 py-0.5 rounded-full bg-amber-400 text-black text-[10px] font-mono font-extrabold shadow-sm animate-pulse shrink-0">
                    {upcomingBirthdaysCount}
                  </span>
                )
              )}
            </NavLink>
          );
        })}
      </nav>

      {(profile?.role === 'admin' || profile?.role === 'coach') && (
        <div className="p-4 border-t border-zinc-800">
          <NavLink
            to="/settings"
            className={({ isActive }) => cn(
              "flex items-center rounded-xl transition-all duration-200",
              collapsed ? "justify-center p-3" : "gap-3 px-4 py-3 text-sm font-medium",
              isActive ? "text-white" : "text-zinc-400 hover:text-white"
            )}
            title={collapsed ? "Configuración" : undefined}
          >
            <Settings className="w-5 h-5 shrink-0" />
            <span className={cn(
              "text-sm font-medium transition-all duration-300 whitespace-nowrap overflow-hidden inline-block",
              collapsed ? "w-0 opacity-0 ml-0" : "w-auto opacity-100 ml-3"
            )}>
              Configuración
            </span>
          </NavLink>
        </div>
      )}
    </div>
  );
}
