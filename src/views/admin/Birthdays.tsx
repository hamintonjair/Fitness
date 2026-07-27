import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { birthdayService, BirthdayGreeting } from '../../services/birthdayService';
import { settingsService } from '../../services/settingsService';
import { useAuthStore } from '../../store/useAuthStore';
import { 
  Gift, 
  Cake, 
  Check, 
  Send, 
  AlertCircle, 
  Search, 
  User, 
  Calendar, 
  Eye, 
  Sparkles,
  Smartphone,
  CheckCircle2,
  Trash2,
  Bell,
  Clock,
  ChevronLeft,
  ChevronRight,
  Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useToastStore } from '../../store/useToastStore';

interface BirthdayProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  role: 'user' | 'admin' | 'recepcionista' | 'coach';
  avatar_url: string | null;
  birth_date: string | null;
  phone?: string | null; // fallbacks to prompt or placeholder
  age: number | null;
  daysUntil: number | null;
  isConfirmed: boolean;
  needsAttention: boolean; // within 5 days or today and not confirmed
}

export function Birthdays() {
  const { profile: loggedProfile } = useAuthStore();
  const { show: toast } = useToastStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [profiles, setProfiles] = useState<BirthdayProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [appSettings, setAppSettings] = useState<any>(null);

  // Tabs: 'all' | 'today' | 'upcoming5' | 'pending' | 'noDate'
  const initialTab = searchParams.get('tab') || 'all';
  const [activeTab, setActiveTab] = useState<'all' | 'today' | 'upcoming5' | 'pending' | 'noDate'>(
    ['all', 'today', 'upcoming5', 'pending', 'noDate'].includes(initialTab) ? (initialTab as any) : 'all'
  );

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && ['all', 'today', 'upcoming5', 'pending', 'noDate'].includes(paramTab)) {
      setActiveTab(paramTab as any);
    }
  }, [searchParams]);

  const handleTabChange = (tab: 'all' | 'today' | 'upcoming5' | 'pending' | 'noDate') => {
    setActiveTab(tab);
    setSearchParams({ tab });
    setCurrentPage(1);
  };

  // Greeting modals
  const [selectedProfile, setSelectedProfile] = useState<BirthdayProfile | null>(null);
  const [customMessage, setCustomMessage] = useState('');
  const [isAppGreetingOpen, setIsAppGreetingOpen] = useState(false);
  const [isWhatsappModalOpen, setIsWhatsappModalOpen] = useState(false);
  const [whatsappPhone, setWhatsappPhone] = useState('');

  // Status metrics
  const [attentionCount, setAttentionCount] = useState(0);

  // Predefined messages
  const presetMessages = [
    "¡Feliz Cumpleaños! Te deseamos un excelente día lleno de energía, salud y metas cumplidas. ¡Gracias por ser parte de nuestra familia! 🎉🎂",
    "¡Muchas felicidades en tu día! Que este nuevo año de vida venga lleno de fuerza, récords personales y mucho éxito. ¡A entrenar duro hoy! 💪🔥",
    "¡Feliz Cumpleaños de parte de todo el equipo de Monster! Esperamos que pases un día extraordinario. Nos vemos pronto en el box. 🧁🎈"
  ];

  useEffect(() => {
    loadData();
    const handleBirthdaysChanged = () => loadData(true);
    window.addEventListener('flexflow-birthdays-changed', handleBirthdaysChanged);
    return () => {
      window.removeEventListener('flexflow-birthdays-changed', handleBirthdaysChanged);
    };
  }, []);

  async function loadData(isSilent = false) {
    if (!isSilent) setLoading(true);
    try {
      const [allProfiles, settings] = await Promise.all([
        adminService.getAllProfiles(),
        settingsService.getSettings()
      ]);
      setAppSettings(settings);

      const currentYear = new Date().getFullYear();
      const today = new Date();
      // Set hours to 0 to compare exact dates
      today.setHours(0, 0, 0, 0);

      const mapped: BirthdayProfile[] = (allProfiles || []).map((p: any) => {
        const bDateStr = p.birth_date;
        let age: number | null = null;
        let daysUntil: number | null = null;
        let needsAttention = false;

        if (bDateStr) {
          let birthDate: Date;
          const parts = bDateStr.split('-');
          if (parts.length === 3) {
            birthDate = new Date(
              parseInt(parts[0], 10),
              parseInt(parts[1], 10) - 1,
              parseInt(parts[2], 10),
              0, 0, 0, 0
            );
          } else {
            birthDate = new Date(bDateStr);
            birthDate.setHours(0,0,0,0);
          }
          
          // Calculate current age
          age = today.getFullYear() - birthDate.getFullYear();
          const m = today.getMonth() - birthDate.getMonth();
          if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            age--;
          }

          // Check if today is the birthday (ignoring year)
          const isTodayBirthday = today.getMonth() === birthDate.getMonth() && today.getDate() === birthDate.getDate();

          // Next birthday
          const nextBirthday = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
          if (today > nextBirthday) {
            nextBirthday.setFullYear(today.getFullYear() + 1);
          }

          const diffTime = nextBirthday.getTime() - today.getTime();
          daysUntil = Math.round(diffTime / (1000 * 60 * 60 * 24));
          if (isTodayBirthday) {
            daysUntil = 0;
          }

          // Needs attention: 5 days before birthday (daysUntil 0 to 5) and not confirmed
          const isConfirmed = birthdayService.isCelebrationConfirmed(p.id, currentYear);
          needsAttention = (daysUntil !== null && daysUntil >= 0 && daysUntil <= 5) && !isConfirmed;
        }

        return {
          id: p.id,
          full_name: p.full_name,
          email: p.email,
          role: p.role,
          avatar_url: p.avatar_url,
          birth_date: bDateStr,
          phone: p.phone || '', // Check if phone exists, fallback to empty
          age,
          daysUntil,
          isConfirmed: birthdayService.isCelebrationConfirmed(p.id, currentYear),
          needsAttention
        };
      });

      // Sort by daysUntil asc (closest birthdays first) - placing null/undated at the end
      mapped.sort((a, b) => {
        if (!a.birth_date) return 1;
        if (!b.birth_date) return -1;
        return (a.daysUntil ?? 999) - (b.daysUntil ?? 999);
      });

      setProfiles(mapped);
      setAttentionCount(mapped.filter(p => p.needsAttention).length);
    } catch (e: any) {
      console.error(e);
      toast('Error al cargar datos de cumpleaños.', 'error');
    } finally {
      setLoading(false);
    }
  }

  const handleConfirmCelebration = (profileId: string) => {
    birthdayService.confirmCelebration(profileId);
    window.dispatchEvent(new CustomEvent('flexflow-birthdays-changed'));
    toast('¡Celebración confirmada correctamente! Se desactivó la alerta de notificación.', 'success');
    loadData(true);
  };

  const handleOpenAppGreeting = (profile: BirthdayProfile) => {
    if (profile.daysUntil !== 0) {
      toast(`⚠️ Solo puedes enviar mensajes el día del cumpleaños del integrante.`, 'warning');
      return;
    }
    setSelectedProfile(profile);
    setCustomMessage(presetMessages[0]);
    setIsAppGreetingOpen(true);
  };

  const handleSendAppGreeting = () => {
    if (!selectedProfile) return;
    birthdayService.sendGreeting(
      selectedProfile.id,
      customMessage,
      loggedProfile?.full_name || 'Admin de Monster'
    );
    toast('¡Mensaje enviado al usuario dentro de la aplicación!', 'success');
    setIsAppGreetingOpen(false);
    setSelectedProfile(null);
  };

  const handleOpenWhatsapp = (profile: BirthdayProfile) => {
    if (profile.daysUntil !== 0) {
      toast(`⚠️ Solo puedes enviar mensajes de WhatsApp el día del cumpleaños del integrante.`, 'warning');
      return;
    }
    if (!profile.phone || !profile.phone.trim()) {
      toast(`⚠️ El integrante ${profile.full_name || 'seleccionado'} no tiene un número de celular registrado en la base de datos. Por favor, edita su perfil para registrar su celular.`, 'warning');
      return;
    }
    setSelectedProfile(profile);
    setCustomMessage(presetMessages[0]);
    setWhatsappPhone(profile.phone);
    setIsWhatsappModalOpen(true);
  };

  const handleSendWhatsapp = () => {
    if (!selectedProfile) return;
    const cleanPhone = whatsappPhone.replace(/\D/g, '');
    if (!cleanPhone) {
      toast('Por favor ingresa un número de teléfono válido para enviar.', 'error');
      return;
    }
    
    // Create WhatsApp URL
    const encodedText = encodeURIComponent(customMessage);
    const url = `https://wa.me/${cleanPhone}?text=${encodedText}`;
    window.open(url, '_blank');
    
    toast('Se abrió WhatsApp con el mensaje estructurado.', 'success');
    setIsWhatsappModalOpen(false);
    setSelectedProfile(null);
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'recepcionista': return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
      case 'coach': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default: return 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin': return 'Administrador';
      case 'recepcionista': return 'Recepción';
      case 'coach': return 'Coach';
      default: return 'Cliente / Atleta';
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Sin fecha';
    const bday = new Date(dateStr);
    const months = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    // We add 1 day to correct UTC shift if rendering standard YYYY-MM-DD
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const day = parseInt(parts[2], 10);
      const monthIdx = parseInt(parts[1], 10) - 1;
      const year = parts[0];
      return `${day} de ${months[monthIdx]}, ${year}`;
    }
    return dateStr;
  };

  // Counts for tabs
  const allCount = profiles.length;
  const todayCount = profiles.filter(p => p.birth_date && p.daysUntil === 0).length;
  const upcoming5Count = profiles.filter(p => p.birth_date && p.daysUntil !== null && p.daysUntil >= 1 && p.daysUntil <= 5).length;
  const pendingCount = profiles.filter(p => p.needsAttention).length;
  const noDateCount = profiles.filter(p => !p.birth_date).length;

  // Filter by Tab
  const tabFilteredProfiles = profiles.filter(p => {
    if (activeTab === 'today') return p.birth_date && p.daysUntil === 0;
    if (activeTab === 'upcoming5') return p.birth_date && p.daysUntil !== null && p.daysUntil >= 1 && p.daysUntil <= 5;
    if (activeTab === 'pending') return p.needsAttention;
    if (activeTab === 'noDate') return !p.birth_date;
    return true; // 'all'
  });

  // Filter by Search Term
  const filteredProfiles = tabFilteredProfiles.filter(p => {
    const term = searchTerm.toLowerCase();
    return (
      (p.full_name || '').toLowerCase().includes(term) ||
      (p.email || '').toLowerCase().includes(term) ||
      getRoleLabel(p.role).toLowerCase().includes(term)
    );
  });

  // Pagination Math
  const totalPages = Math.ceil(filteredProfiles.length / itemsPerPage);
  const paginatedProfiles = filteredProfiles.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  return (
    <div className="p-8 space-y-8 bg-black min-h-screen text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-black italic tracking-tighter text-white uppercase">
            Módulo de Cumpleaños
          </h1>
          <p className="text-zinc-500 text-xs font-black uppercase tracking-widest mt-1">
            Gestiona, celebra y saluda al personal interno y a tus clientes
          </p>
        </div>

        {/* Search & Stats */}
        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <Search className="w-4 h-4 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2" />
            <input 
              type="text"
              placeholder="Buscar por nombre, correo o rol..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-3 pl-12 pr-4 text-xs font-medium text-white placeholder-zinc-500 focus:outline-none focus:border-lime-400 transition-all"
            />
          </div>
        </div>
      </div>

      {/* Alertas de Notificación Dinámicas */}
      <AnimatePresence>
        {attentionCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="p-6 bg-gradient-to-r from-red-500/10 to-amber-500/10 border border-red-500/20 rounded-[2rem] flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-xl"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-400/20 rounded-2xl flex items-center justify-center shrink-0">
                <Bell className="w-6 h-6 text-red-400 animate-bounce" />
              </div>
              <div>
                <h3 className="text-lg font-black uppercase text-red-400 leading-tight">Celebraciones Urgentes de Cumpleaños</h3>
                <p className="text-zinc-400 text-xs mt-1">Hay <strong className="text-white">{attentionCount}</strong> cumpleaños que ocurren HOY o dentro de los próximos 5 días sin confirmación de celebración.</p>
              </div>
            </div>
            <div className="text-xs text-zinc-500 uppercase tracking-widest font-bold bg-zinc-900 p-3 rounded-xl border border-white/5 shrink-0 self-end md:self-center">
              ⏳ Alerta Activa de 5 Días
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div 
          onClick={() => handleTabChange('today')}
          className="p-6 bg-zinc-900 border border-zinc-850 rounded-[2rem] flex items-center justify-between cursor-pointer hover:border-lime-400/40 transition-all group"
        >
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 bg-lime-400/10 rounded-2xl flex items-center justify-center group-hover:scale-105 transition-all">
              <Cake className="w-7 h-7 text-lime-400" />
            </div>
            <div>
              <p className="text-zinc-500 text-[10px] font-black uppercase tracking-wider">Hoy Cumplen Año</p>
              <p className="text-3xl font-black mt-1 font-mono text-lime-400">
                {todayCount}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-zinc-600 group-hover:text-lime-400 transition-colors" />
        </div>

        <div 
          onClick={() => handleTabChange('upcoming5')}
          className="p-6 bg-zinc-900 border border-zinc-850 rounded-[2rem] flex items-center justify-between cursor-pointer hover:border-amber-400/40 transition-all group"
        >
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 bg-amber-400/10 rounded-2xl flex items-center justify-center group-hover:scale-105 transition-all">
              <Clock className="w-7 h-7 text-amber-400" />
            </div>
            <div>
              <p className="text-zinc-500 text-[10px] font-black uppercase tracking-wider">Próximos 5 Días</p>
              <p className="text-3xl font-black mt-1 font-mono text-amber-400">
                {upcoming5Count}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-zinc-600 group-hover:text-amber-400 transition-colors" />
        </div>

        <div 
          onClick={() => handleTabChange('pending')}
          className="p-6 bg-zinc-900 border border-zinc-850 rounded-[2rem] flex items-center justify-between cursor-pointer hover:border-red-400/40 transition-all group"
        >
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 bg-red-400/10 rounded-2xl flex items-center justify-center group-hover:scale-105 transition-all">
              <Bell className="w-7 h-7 text-red-400" />
            </div>
            <div>
              <p className="text-zinc-500 text-[10px] font-black uppercase tracking-wider">Planificación Pendiente (≤5d)</p>
              <p className="text-3xl font-black mt-1 font-mono text-red-400">{pendingCount}</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-zinc-600 group-hover:text-red-400 transition-colors" />
        </div>
      </div>

      {/* Tabs Filter Selector */}
      <div className="flex flex-wrap gap-2 bg-zinc-950 p-2 border border-zinc-850 rounded-[2rem]">
        <button
          onClick={() => handleTabChange('all')}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl transition-all cursor-pointer font-black text-xs uppercase tracking-wider ${
            activeTab === 'all'
              ? 'bg-zinc-800 text-white shadow-lg border border-zinc-700'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
          }`}
        >
          <span>Todos los Integrantes</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-zinc-900 text-zinc-300 border border-zinc-700/50">
            {allCount}
          </span>
        </button>

        <button
          onClick={() => handleTabChange('today')}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl transition-all cursor-pointer font-black text-xs uppercase tracking-wider ${
            activeTab === 'today'
              ? 'bg-lime-400 text-black shadow-lg shadow-lime-400/10'
              : 'text-lime-400 hover:bg-lime-400/10 border border-lime-400/20'
          }`}
        >
          <Cake className="w-4 h-4" />
          <span>Hoy ({todayCount})</span>
        </button>

        <button
          onClick={() => handleTabChange('upcoming5')}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl transition-all cursor-pointer font-black text-xs uppercase tracking-wider relative overflow-hidden ${
            activeTab === 'upcoming5'
              ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20'
              : 'text-amber-400 hover:bg-amber-500/10 border border-amber-500/20'
          }`}
        >
          <Clock className={`w-4 h-4 ${upcoming5Count > 0 ? 'animate-bounce' : ''}`} />
          <span>Próximos (1-5 días)</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
            activeTab === 'upcoming5' ? 'bg-black text-amber-400' : 'bg-amber-400/20 text-amber-300'
          }`}>
            {upcoming5Count}
          </span>
        </button>

        <button
          onClick={() => handleTabChange('pending')}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl transition-all cursor-pointer font-black text-xs uppercase tracking-wider ${
            activeTab === 'pending'
              ? 'bg-red-500 text-white shadow-lg shadow-red-500/20'
              : 'text-red-400 hover:bg-red-500/10 border border-red-500/20'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Por Festejar (≤5d)</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
            activeTab === 'pending' ? 'bg-black/40 text-white' : 'bg-red-500/20 text-red-300'
          }`}>
            {pendingCount}
          </span>
        </button>

        <button
          onClick={() => handleTabChange('noDate')}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl transition-all cursor-pointer font-black text-xs uppercase tracking-wider ${
            activeTab === 'noDate'
              ? 'bg-zinc-700 text-white shadow-lg'
              : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/50'
          }`}
        >
          <span>Sin Registrar</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-zinc-900 text-zinc-400">
            {noDateCount}
          </span>
        </button>
      </div>

      {/* Contextual Banner per Tab */}
      {activeTab === 'today' && (
        <div className="bg-lime-400/10 border border-lime-400/30 rounded-2xl p-4 flex items-start gap-4 text-lime-200">
          <Cake className="w-5 h-5 text-lime-400 shrink-0 mt-0.5 animate-bounce" />
          <div className="space-y-1">
            <h4 className="text-xs font-black uppercase tracking-wider text-lime-300">
              Cumpleaños de Hoy ({todayCount})
            </h4>
            <p className="text-[11px] text-zinc-300 leading-relaxed">
              Aprovecha para enviar saludos personalizados a través de la aplicación o directamente vía WhatsApp.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'upcoming5' && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-start gap-4 text-amber-200">
          <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 animate-pulse" />
          <div className="space-y-1">
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-300">
              Cumpleaños Próximos en 1 a 5 Días ({upcoming5Count})
            </h4>
            <p className="text-[11px] text-zinc-300 leading-relaxed">
              Integrantes que cumplirán años dentro de los próximos 5 días. Puedes confirmar con anticipación el festejo o preparar el saludo especial.
            </p>
          </div>
        </div>
      )}

      {/* Tabla General de Perfiles */}
      <div className="bg-zinc-900/50 border border-zinc-850 rounded-[2.5rem] overflow-hidden">
        <div className="p-6 border-b border-zinc-850 bg-zinc-900/50 flex justify-between items-center">
          <h2 className="text-xl font-black uppercase tracking-tight text-white flex items-center gap-2">
            <Gift className="w-5 h-5 text-lime-400" />
            Integrantes en esta vista
          </h2>
          <span className="text-xs bg-zinc-800 text-zinc-400 font-bold px-3 py-1.5 rounded-full select-none">
            Mostrando {filteredProfiles.length}
          </span>
        </div>

        {loading ? (
          <div className="p-20 text-center text-zinc-500 font-bold uppercase tracking-widest animate-pulse">
            Cargando base de datos de cumpleaños...
          </div>
        ) : filteredProfiles.length === 0 ? (
          <div className="p-20 text-center text-zinc-500 font-bold uppercase tracking-widest">
            Ningún integrante coincide con la búsqueda o filtro seleccionado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-850/60 text-zinc-500 text-[10px] font-black uppercase tracking-wider select-none bg-zinc-900/30">
                  <th className="p-6">Nombre e Información</th>
                  <th className="p-6">Rol de Acceso</th>
                  <th className="p-6">Fecha Nacimiento</th>
                  <th className="p-6">Edad de Vida</th>
                  <th className="p-6">Días a Cumplir</th>
                  <th className="p-6 text-right">Estrategia y Mensajería</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850/40">
                {paginatedProfiles.map((p) => {
                  const hasBirthdaySet = !!p.birth_date;
                  return (
                    <tr 
                      key={p.id} 
                      className={`hover:bg-zinc-900/50 transition-colors group ${p.needsAttention ? 'bg-red-500/5 hover:bg-red-500/10' : ''}`}
                    >
                      <td className="p-6">
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            {p.avatar_url ? (
                              <img src={p.avatar_url} alt="" className="w-11 h-11 rounded-xl object-cover border border-white/5" />
                            ) : (
                              <div className="w-11 h-11 bg-zinc-805/50 border border-zinc-800 rounded-xl flex items-center justify-center">
                                <User className="w-4 h-4 text-zinc-500" />
                              </div>
                            )}
                            {p.needsAttention && (
                              <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-zinc-900 animate-ping" />
                            )}
                          </div>
                          <div>
                            <span className="font-bold text-white block group-hover:text-lime-400 transition-colors">
                              {p.full_name || 'Sin Nombre'}
                            </span>
                            <span className="text-[10px] text-zinc-500 font-medium block">
                              {p.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="p-6">
                        <span className={`px-2.5 py-1 text-[9px] font-black uppercase tracking-wider rounded-md border ${getRoleBadgeColor(p.role)}`}>
                          {getRoleLabel(p.role)}
                        </span>
                      </td>

                      <td className="p-6 font-mono text-zinc-300">
                        {hasBirthdaySet ? formatDate(p.birth_date) : (
                          <span className="text-zinc-650 italic text-xs uppercase font-sans font-bold">Sin registrar</span>
                        )}
                      </td>

                      <td className="p-6">
                        {hasBirthdaySet ? (
                          <div className="flex items-center gap-2">
                            <span className="font-black text-white text-base font-mono">{p.age}</span>
                            <span className="text-[10px] text-zinc-500 font-bold uppercase">años</span>
                          </div>
                        ) : (
                          <span className="text-zinc-600">—</span>
                        )}
                      </td>

                      <td className="p-6 font-mono">
                        {hasBirthdaySet ? (
                          p.daysUntil === 0 ? (
                            <span className="px-3 py-1 bg-gradient-to-r from-lime-400 to-emerald-500 text-black font-black text-[10px] uppercase tracking-wider rounded-full shadow-lg shadow-lime-400/20 animate-pulse">
                              🎂 ¡HOY!
                            </span>
                          ) : p.daysUntil === 1 ? (
                            <span className="text-amber-400 font-black text-xs uppercase flex items-center gap-1">
                              🔥 Mañana
                            </span>
                          ) : p.daysUntil !== null && p.daysUntil <= 5 ? (
                            <span className="text-amber-400 font-black text-xs uppercase flex items-center gap-1">
                              🔔 En {p.daysUntil} días
                            </span>
                          ) : (
                            <span className="text-zinc-400 text-sm font-bold">
                              En {p.daysUntil} días
                            </span>
                          )
                        ) : (
                          <span className="text-zinc-600">—</span>
                        )}
                      </td>

                      <td className="p-6 text-right">
                        <div className="flex items-center justify-end gap-2.5">
                          {hasBirthdaySet ? (
                            <>
                              {/* Confirm celebration for this year */}
                              {!p.isConfirmed ? (
                                <button
                                  onClick={() => handleConfirmCelebration(p.id)}
                                  className="px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                                  title="Confirmar que se le festejó para detener alertas"
                                >
                                  {p.daysUntil !== null && p.daysUntil <= 5 ? 'Confirmar Festejo' : 'Pre-Confirmar'}
                                </button>
                              ) : (
                                <span className="px-3 py-2 bg-zinc-800 text-zinc-600 rounded-xl text-[10px] font-black uppercase tracking-wider border border-zinc-800 select-none flex items-center gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-zinc-600" />
                                  Celebrado ({new Date().getFullYear()})
                                </span>
                              )}

                              {/* WhatsApp Message */}
                              <button
                                onClick={() => handleOpenWhatsapp(p)}
                                disabled={p.daysUntil !== 0}
                                className={`p-2.5 border rounded-xl transition-all ${
                                  p.daysUntil !== 0
                                    ? 'bg-[#25D366]/5 border-[#25D366]/10 text-[#25D366]/40 cursor-not-allowed'
                                    : 'bg-[#25D366]/10 hover:bg-[#25D366]/20 border-[#25D366]/20 text-[#25D366] cursor-pointer'
                                }`}
                                title={p.daysUntil !== 0 ? "Solo disponible el día de su cumpleaños" : "Enviar saludo por WhatsApp"}
                              >
                                <Smartphone className="w-4 h-4" />
                              </button>

                              {/* App Greeting */}
                              <button
                                onClick={() => handleOpenAppGreeting(p)}
                                disabled={p.daysUntil !== 0}
                                className={`p-2.5 border rounded-xl transition-all ${
                                  p.daysUntil !== 0
                                    ? 'bg-lime-400/5 border-lime-400/10 text-lime-400/40 cursor-not-allowed'
                                    : 'bg-lime-400/10 hover:bg-lime-400/20 border-lime-400/20 text-lime-400 cursor-pointer'
                                }`}
                                title={p.daysUntil !== 0 ? "Solo disponible el día de su cumpleaños" : "Enviar saludo a la aplicación"}
                              >
                                <Send className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <span className="text-zinc-600 text-xs italic font-bold">Falta fecha en perfil</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-8 py-5 bg-zinc-900 border-t border-zinc-850">
            <div className="text-xs text-zinc-400 font-medium">
              Mostrando <strong className="text-white font-mono">{((currentPage - 1) * itemsPerPage) + 1}</strong> - <strong className="text-white font-mono">{Math.min(currentPage * itemsPerPage, filteredProfiles.length)}</strong> de <strong className="text-white font-mono">{filteredProfiles.length}</strong> integrantes
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:hover:bg-zinc-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Anterior</span>
              </button>

              <div className="flex items-center gap-1 px-2 text-xs font-mono font-bold text-zinc-400">
                Página <span className="text-white">{currentPage}</span> / {totalPages}
              </div>

              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:hover:bg-zinc-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Siguiente</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL SALUDO EN LA APP */}
      <AnimatePresence>
        {isAppGreetingOpen && selectedProfile && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-zinc-850 flex justify-between items-center bg-zinc-900/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-lime-400/10 rounded-xl flex items-center justify-center">
                    <Send className="w-5 h-5 text-lime-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black uppercase text-white tracking-tight">Enviar Mensaje App</h3>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">A: {selectedProfile.full_name}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsAppGreetingOpen(false)}
                  className="text-zinc-500 hover:text-white transition-colors"
                >
                  <Check className="w-6 h-6 rotate-45" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                {/* Preset selectors */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Plantillas Predeterminadas</label>
                  <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                    {presetMessages.map((msg, idx) => (
                      <button
                        key={idx}
                        onClick={() => setCustomMessage(msg)}
                        className={`w-full p-3 rounded-xl border text-left text-[11px] font-medium transition-all ${
                          customMessage === msg 
                            ? 'bg-lime-400/5 border-lime-400/30 text-lime-400' 
                            : 'bg-zinc-950/30 border-white/5 text-zinc-400 hover:bg-zinc-950/50'
                        }`}
                      >
                        {msg}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Text area */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Mensaje Personalizado</label>
                  <textarea
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    rows={4}
                    placeholder="Escribe un mensaje de cumpleaños..."
                    className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-2xl p-4 text-xs font-bold focus:outline-none focus:border-lime-400 transition-all leading-relaxed"
                  />
                </div>

                <button 
                  type="button"
                  onClick={handleSendAppGreeting}
                  disabled={!customMessage.trim()}
                  className="w-full bg-lime-400 text-black py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-lime-500 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-lime-400/10"
                >
                  <Send className="w-3.5 h-3.5" /> Enviar Mensaje
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL SALUDO EN WHATSAPP */}
      <AnimatePresence>
        {isWhatsappModalOpen && selectedProfile && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-zinc-850 flex justify-between items-center bg-zinc-900/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#25D366]/10 rounded-xl flex items-center justify-center">
                    <Smartphone className="w-5 h-5 text-[#25D366]" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black uppercase text-white tracking-tight">Enviar Mensaje WhatsApp</h3>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">A: {selectedProfile.full_name}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsWhatsappModalOpen(false)}
                  className="text-zinc-500 hover:text-white transition-colors"
                >
                  <Check className="w-6 h-6 rotate-45" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                {/* Telephone field */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Número de WhatsApp Registrado</label>
                  <input
                    type="tel"
                    value={whatsappPhone}
                    disabled
                    readOnly
                    className="w-full bg-zinc-950/50 border border-zinc-850 text-zinc-400 rounded-2xl p-4 text-xs font-mono font-bold cursor-not-allowed select-all opacity-75"
                  />
                  <p className="text-[8px] text-zinc-500 font-bold uppercase leading-snug">Tomando automáticamente el número de celular registrado en la base de datos.</p>
                </div>

                {/* Preset selectors */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Plantillas Predeterminadas</label>
                  <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                    {presetMessages.map((msg, idx) => (
                      <button
                        key={idx}
                        onClick={() => setCustomMessage(msg)}
                        className={`w-full p-3 rounded-xl border text-left text-[11px] font-medium transition-all ${
                          customMessage === msg 
                            ? 'bg-[#25D366]/5 border-[#25D366]/30 text-[#25D366]' 
                            : 'bg-zinc-950/30 border-white/5 text-zinc-400 hover:bg-zinc-950/50'
                        }`}
                      >
                        {msg}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Text area */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Mensaje a Enviar</label>
                  <textarea
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    rows={4}
                    className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-2xl p-4 text-xs font-bold focus:outline-none focus:border-lime-400 transition-all leading-relaxed"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSendWhatsapp}
                  disabled={!customMessage.trim() || !whatsappPhone.trim()}
                  className="w-full bg-[#25D366] text-black py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-[#20ba5a] transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-[#25D366]/10"
                >
                  <Smartphone className="w-3.5 h-3.5" /> Enviar por WhatsApp
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
