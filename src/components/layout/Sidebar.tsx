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
  Cake
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { settingsService } from '../../services/settingsService';
import { useAuthStore } from '../../store/useAuthStore';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Equipo', href: '/users', icon: UserCheck, roles: ['admin', 'recepcionista'] },
  { name: 'Clientes', href: '/clients', icon: Users, roles: ['admin', 'recepcionista', 'coach'] },
  { name: 'Ejercicios', href: '/exercises', icon: Dumbbell, roles: ['recepcionista', 'coach'] },
  { name: 'Rutinas', href: '/routines', icon: Award, roles: ['recepcionista', 'coach'] },
  { name: 'Tienda y Cafetería', href: '/store', icon: Coffee, roles: ['admin', 'recepcionista', 'coach'] },
  { name: 'Suscripciones', href: '/subscriptions', icon: Award, roles: ['admin', 'recepcionista'] },
  { name: 'Pagos', href: '/admin-payments', icon: CreditCard, roles: ['admin', 'recepcionista'] },
  { name: 'Reportes', href: '/reports', icon: BarChart3, roles: ['admin'] },
  { name: 'Cumpleaños', href: '/birthdays', icon: Cake, roles: ['admin', 'recepcionista', 'coach'] },
];

export function Sidebar() {
  const { profile } = useAuthStore();
  const [gymName, setGymName] = useState('FlexFlow Admin');
  const [logoUrl, setLogoUrl] = useState('');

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
    return () => {
       window.removeEventListener('storage', handleStorage);
       window.removeEventListener('app-settings-changed', handleSettingsChanged);
    };
  }, []);

  return (
    <div className="flex flex-col w-64 bg-zinc-900 border-r border-zinc-800 h-full">
      <div className="p-6 flex items-center gap-3 border-b border-zinc-850/40 mb-2">
        {logoUrl ? (
          <img src={logoUrl} alt="Logo" className="w-8 h-8 rounded-lg object-contain shrink-0" referrerPolicy="no-referrer" />
        ) : (
          <Dumbbell className="w-8 h-8 text-lime-400 shrink-0" />
        )}
        <span className="text-sm font-black tracking-tight text-white uppercase truncate">{gymName}</span>
      </div>
      
      <nav className="flex-1 px-4 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800">
        {filteredNavigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            className={({ isActive }) => cn(
              "flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200",
              isActive 
                ? "bg-lime-400 text-black shadow-[0_0_15px_rgba(163,230,53,0.2)]" 
                : "text-zinc-400 hover:text-white hover:bg-zinc-800"
            )}
          >
            <item.icon className="w-5 h-5" />
            {item.name}
          </NavLink>
        ))}
      </nav>

      {(profile?.role === 'admin' || profile?.role === 'coach') && (
        <div className="p-4 border-t border-zinc-800">
          <NavLink
            to="/settings"
            className={({ isActive }) => cn(
              "flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200",
              isActive ? "text-white" : "text-zinc-400 hover:text-white"
            )}
          >
            <Settings className="w-5 h-5" />
            Configuración
          </NavLink>
        </div>
      )}
    </div>
  );
}
