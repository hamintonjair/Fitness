import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { 
  Users, 
  CreditCard, 
  TrendingUp, 
  Activity, 
  Clock, 
  ArrowUpRight, 
  ShoppingBag, 
  AlertTriangle, 
  Sparkles, 
  DollarSign, 
  Flame, 
  TrendingDown,
  Info,
  Dumbbell,
  ChevronLeft,
  ChevronRight,
  Lock,
  Unlock,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuthStore } from '../../store/useAuthStore';
import { useToastStore } from '../../store/useToastStore';
import { settingsService } from '../../services/settingsService';
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend 
} from 'recharts';

export function Dashboard() {
  const { profile } = useAuthStore();
  const toast = useToastStore((s) => s.show);
  const [confirmCloseSession, setConfirmCloseSession] = useState(false);
  const [isClosingSession, setIsClosingSession] = useState(false);
  const [settings, setSettings] = useState<any>(null);
  const [stats, setStats] = useState({ 
    totalUsers: 0, 
    activeUsers: 0, 
    retentionRate: 0,
    membershipRevenue: 0,
    storeRevenue: 0,
    totalRevenue: 0,
    totalPayments: 0,
    totalSalesCount: 0,
    lowStockCount: 0
  });
  
  const [historicalData, setHistoricalData] = useState<any[]>([]);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [recentCheckins, setRecentCheckins] = useState<any[]>([]);
  const [openSession, setOpenSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [chartMode, setChartMode] = useState<'both' | 'comparison'>('both');
  const [selectedActivityFilter, setSelectedActivityFilter] = useState<'all' | 'workouts' | 'sales'>('all');
  const [activityPage, setActivityPage] = useState(1);

  const handleFilterChange = (filter: 'all' | 'workouts' | 'sales') => {
    setSelectedActivityFilter(filter);
    setActivityPage(1);
  };

  useEffect(() => {
    // Load local settings immediately
    setSettings(settingsService.getLocalSettings());
    // Fetch live settings
    settingsService.getSettings().then(setSettings);

    async function loadDashboardData() {
      setLoading(true);
      try {
        const [statsData, histData, activityData, checkinData, openSessionData] = await Promise.all([
          adminService.getAdminStats(),
          adminService.getHistoricalStats(),
          adminService.getRecentActivity(),
          adminService.getRecentCheckins(),
          adminService.getCurrentOpenSession()
        ]);
        
        // Merge with stats state safely
        setStats(prev => ({
          ...prev,
          ...statsData
        }));
        
        setHistoricalData(histData);
        setRecentActivity(activityData);
        setRecentCheckins(checkinData);
        setOpenSession(openSessionData);
      } catch (error) {
        console.error('Error al cargar datos del tablero administrativo:', error);
      } finally {
        setLoading(false);
      }
    }
    loadDashboardData();
  }, []);

  const formatCurrency = (val: number) => {
    return `$${Number(val).toLocaleString('es-CO')} COP`;
  };

  const dashboardCards = [
    { 
      name: 'Atletas Registrados', 
      value: stats.totalUsers, 
      desc: `${stats.activeUsers} con membresía activa`,
      icon: Users, 
      color: 'text-sky-400', 
      bg: 'bg-sky-500/10 border-sky-500/20' 
    },
    { 
      name: 'Membresías Activas', 
      value: stats.activeUsers, 
      desc: `Tasa de retención: ${stats.retentionRate}%`,
      icon: CreditCard, 
      color: 'text-lime-400', 
      bg: 'bg-lime-500/10 border-lime-500/20' 
    },
    { 
      name: 'Ingresos Totales (Caja)', 
      value: formatCurrency(stats.totalRevenue), 
      hidden: profile?.role === 'coach',
      desc: `Planes: ${stats.totalPayments} | Cafetería: ${stats.totalSalesCount}`,
      icon: TrendingUp, 
      color: 'text-purple-400', 
      bg: 'bg-purple-500/10 border-purple-500/20',
      doubleMetric: true,
      subTexts: [
        { label: 'Suscripciones', value: formatCurrency(stats.membershipRevenue), color: 'text-zinc-400' },
        { label: 'Store & Cafetería', value: formatCurrency(stats.storeRevenue), color: 'text-lime-400' }
      ]
    },
    { 
      name: 'Stock Crítico Cafetería', 
      value: stats.lowStockCount, 
      hidden: profile?.role === 'coach',
      desc: stats.lowStockCount > 0 ? '¡Productos requieren abastecimiento!' : 'Todo el inventario óptimo',
      icon: stats.lowStockCount > 0 ? AlertTriangle : ShoppingBag, 
      color: stats.lowStockCount > 0 ? 'text-amber-400' : 'text-emerald-400', 
      bg: stats.lowStockCount > 0 ? 'bg-amber-500/10 border-amber-500/20 animate-pulse' : 'bg-emerald-500/10 border-emerald-500/20' 
    },
  ].filter(card => !card.hidden);

  // Client-side filtration for unified feed (Only current day)
  const todayActivities = recentActivity.filter(act => {
    if (!act.timestamp) return false;
    const actDate = new Date(act.timestamp);
    const today = new Date();
    return actDate.getDate() === today.getDate() &&
           actDate.getMonth() === today.getMonth() &&
           actDate.getFullYear() === today.getFullYear();
  });

  const filteredActivities = todayActivities.filter(act => {
    if (selectedActivityFilter === 'all') return true;
    if (selectedActivityFilter === 'workouts') return act.type === 'workout';
    if (selectedActivityFilter === 'sales') return act.type === 'sale';
    return true;
  });

  const ITEMS_PER_PAGE = 5;
  const totalPages = Math.ceil(filteredActivities.length / ITEMS_PER_PAGE);
  const startIndex = (activityPage - 1) * ITEMS_PER_PAGE;
  const paginatedActivities = filteredActivities.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  return (
    <div className="space-y-8 pb-20">
      {/* 🏛️ BANNER CORPORATIVO DIGITAL */}
      {settings?.banner_url && (
        <div className="relative h-44 sm:h-56 w-full rounded-[2.5rem] overflow-hidden border border-zinc-800/80 shadow-2xl group">
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent z-10" />
          <img 
            src={settings.banner_url} 
            alt="Gym Corporate Banner" 
            className="w-full h-full object-cover filter brightness-75 group-hover:scale-105 transition-transform duration-[2000ms]"
            referrerPolicy="no-referrer"
          />
          <div className="absolute bottom-6 left-6 right-6 z-20 flex items-end gap-4 sm:gap-6">
            {settings?.logo_url ? (
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-zinc-950/90 rounded-2xl p-2.5 border border-white/10 shadow-lg flex items-center justify-center shrink-0 backdrop-blur-md">
                <img src={settings.logo_url} alt="Gym Logo" className="w-full h-full object-contain" />
              </div>
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-lime-400 rounded-2xl p-4 shadow-lg flex items-center justify-center shrink-0">
                <Dumbbell className="w-8 h-8 text-black" />
              </div>
            )}
            <div className="pb-1">
              <h2 className="text-xl sm:text-2xl font-black text-white italic uppercase tracking-tight">{settings?.gym_name || 'MONSTER PRO'}</h2>
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">{settings?.welcome_message || 'Tu templo de entrenamiento digital'}</p>
            </div>
          </div>
        </div>
      )}

      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter flex items-center gap-2">
            Panel de Control
            <Sparkles className="w-5 h-5 text-lime-400 shrink-0" />
          </h1>
          <p className="text-zinc-500 font-medium italic text-sm">Resumen financiero y operativo unificado de Monster Club y Cafetería</p>
        </div>
        <div className="flex items-center gap-2 bg-zinc-900 px-4 py-2 border border-zinc-850 rounded-2xl text-[10px] font-mono text-zinc-400">
          <Clock className="w-3.5 h-3.5 text-lime-400 mr-1 animate-spin" style={{ animationDuration: '4s' }} />
          ÚLTIMA ACTUALIZACIÓN: {new Date().toLocaleTimeString('es-CO')}
        </div>
      </div>

      {/* 💵 ESTADO DE CAJA REGISTRADORA (Arqueo) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full"
      >
        {loading ? (
          <div className="h-20 bg-zinc-900/50 border border-zinc-800 rounded-[2rem] animate-pulse" />
        ) : openSession ? (
          <div className="bg-lime-400/5 border border-lime-400/20 p-5 rounded-[2rem] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-lg shadow-lime-400/5">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-lime-400/10 flex items-center justify-center border border-lime-400/20 text-lime-400 shrink-0">
                <Unlock className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-lime-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-lime-400"></span>
                  </span>
                  <p className="text-xs font-black text-white uppercase tracking-wider">Caja Abierta y Activa</p>
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  Iniciada por <span className="font-bold text-zinc-300">{openSession.opened_by}</span> el{' '}
                  <span className="font-mono text-zinc-300">{new Date(openSession.opened_at).toLocaleDateString('es-CO')}</span> a las{' '}
                  <span className="font-mono text-zinc-300">{new Date(openSession.opened_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</span>
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 shrink-0">
              <div className="flex flex-col sm:items-end gap-1">
                <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Monto Inicial en Caja</span>
                <span className="text-sm font-black text-lime-400">{formatCurrency(openSession.opening_balance)}</span>
              </div>
              
              {profile?.role === 'admin' && (
                <button
                  onClick={() => setConfirmCloseSession(true)}
                  className="bg-red-500/10 hover:bg-red-500 hover:text-black border border-red-500/20 text-red-400 font-black text-[10px] uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all active:scale-95 flex items-center gap-2 shadow-lg hover:shadow-red-500/10 shrink-0"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Cerrar Caja (Admin)
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-zinc-950/40 border border-zinc-900 px-6 py-5 rounded-[2rem] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-zinc-900 flex items-center justify-center border border-zinc-800 text-zinc-500 shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black text-zinc-400 uppercase tracking-wider">No hay cajas abiertas</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Para procesar ventas, renovaciones o activaciones de membresías, debes abrir la caja registradora en el módulo de <span className="font-bold text-zinc-400">Tienda (Arqueo)</span>.
                </p>
              </div>
            </div>
            <div className="shrink-0 self-start sm:self-center">
              <span className="inline-flex bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase text-zinc-500 tracking-wider">
                Cerrada
              </span>
            </div>
          </div>
        )}
      </motion.div>

      {/* Grid de Stats Bento Style */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {dashboardCards.map((card, i) => (
          <motion.div
            key={card.name}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className={`bg-zinc-900 border p-6 rounded-[2.5rem] flex flex-col justify-between min-h-[140px] hover:border-zinc-700 transition-all ${card.bg}`}
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[9px] font-black uppercase tracking-widest text-zinc-500">{card.name}</p>
                <h3 className="text-2xl font-black text-white italic mt-1.5">{loading ? '...' : card.value}</h3>
              </div>
              <div className="w-10 h-10 bg-black/40 rounded-xl flex items-center justify-center border border-zinc-800 shrink-0">
                <card.icon className={`w-5 h-5 ${card.color}`} />
              </div>
            </div>

            {/* Sub metric splites for revenues */}
            {card.doubleMetric && !loading && (
              <div className="mt-3 pt-3 border-t border-zinc-850 grid grid-cols-2 gap-2 text-[9px] font-bold uppercase tracking-wider">
                {card.subTexts?.map((sub, sIdx) => (
                  <div key={sIdx} className="space-y-0.5">
                    <span className="text-zinc-600 block">{sub.label}</span>
                    <span className={sub.color}>{sub.value}</span>
                  </div>
                ))}
              </div>
            )}

            <p className="text-[10px] font-medium text-zinc-400 mt-2 truncate flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${card.color.includes('lime') || card.color.includes('emerald') ? 'bg-lime-400' : 'bg-zinc-500'}`} />
              {card.desc}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Main Charts and Operations Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Gráfica de Ingresos Consolidada */}
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 p-8 rounded-[3rem] space-y-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-black text-white italic uppercase tracking-tight flex items-center gap-2">
                Crecimiento Financiero
              </h2>
              <p className="text-[11px] text-zinc-500 font-medium">Análisis consolidado mensual de membresías y ventas</p>
            </div>
            
            {/* Toggles for charts */}
            <div className="flex items-center gap-1.5 bg-black p-1.5 rounded-2xl border border-zinc-850 shrink-0">
              <button
                type="button"
                onClick={() => setChartMode('both')}
                className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                  chartMode === 'both' 
                    ? 'bg-lime-400 text-black' 
                    : 'text-zinc-500 hover:text-white'
                }`}
              >
                Área Stack
              </button>
              <button
                type="button"
                onClick={() => setChartMode('comparison')}
                className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                  chartMode === 'comparison' 
                    ? 'bg-lime-400 text-black' 
                    : 'text-zinc-500 hover:text-white'
                }`}
              >
                Barras Comparación
              </button>
            </div>
          </div>
          
          <div className="h-[300px] w-full pt-4">
            {loading ? (
              <div className="h-full w-full bg-zinc-850 animate-pulse rounded-[2rem]" />
            ) : historicalData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === 'both' ? (
                  <AreaChart data={historicalData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorMembership" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorStore" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#a3e635" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#a3e635" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#71717a', fontSize: 10, fontWeight: 700 }}
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#71717a', fontSize: 9, fontWeight: 700 }}
                      tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '16px', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', fontSize: '11px', color: '#fff' }}
                      itemStyle={{ fontWeight: 800, textTransform: 'uppercase', fontSize: '10px' }}
                      formatter={(value: any, name: string) => [
                        formatCurrency(Number(value)), 
                        name === 'membership' ? 'Membresías' : name === 'store' ? 'Cafetería & Suplementos' : 'Ingresos Totales'
                      ]}
                    />
                    <Legend 
                      verticalAlign="top" 
                      height={36} 
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: '10px', textTransform: 'uppercase', fontWeight: 'bold', color: '#a1a1aa' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="membership" 
                      stackId="1"
                      stroke="#38bdf8" 
                      strokeWidth={3}
                      fillOpacity={1} 
                      fill="url(#colorMembership)" 
                    />
                    <Area 
                      type="monotone" 
                      dataKey="store" 
                      stackId="1"
                      stroke="#a3e635" 
                      strokeWidth={3}
                      fillOpacity={1} 
                      fill="url(#colorStore)" 
                    />
                  </AreaChart>
                ) : (
                  <BarChart data={historicalData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#71717a', fontSize: 10, fontWeight: 700 }}
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#71717a', fontSize: 9, fontWeight: 700 }}
                      tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '16px', fontSize: '11px' }}
                      formatter={(value: any, name: string) => [
                        formatCurrency(Number(value)), 
                        name === 'membership' ? 'Membresías' : name === 'store' ? 'Cafetería' : 'Revisión'
                      ]}
                    />
                    <Legend 
                      verticalAlign="top" 
                      height={36} 
                      iconType="square"
                      iconSize={8}
                      wrapperStyle={{ fontSize: '10px', textTransform: 'uppercase', fontWeight: 'bold' }}
                    />
                    <Bar dataKey="membership" fill="#38bdf8" radius={[4, 4, 0, 0]} name="membership" />
                    <Bar dataKey="store" fill="#a3e635" radius={[4, 4, 0, 0]} name="store" />
                  </BarChart>
                )}
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-zinc-650 font-bold uppercase text-[10px] tracking-widest gap-2">
                <TrendingUp className="w-8 h-8 text-zinc-800" />
                No se registran datos suficientes para construir gráficos históricos.
              </div>
            )}
          </div>

          <div className="bg-zinc-950/40 border border-zinc-850 p-4 rounded-2xl flex items-center gap-3.5 text-xs">
            <Info className="w-5 h-5 text-lime-400 shrink-0" />
            <p className="text-zinc-400 font-medium">
              El análisis consolidado muestra que las <strong className="text-white font-bold">Membresías representaron el {stats.totalRevenue > 0 ? Math.round((stats.membershipRevenue / stats.totalRevenue) * 100) : 0}%</strong> de los ingresos totales, complementados por el restante <strong className="text-white font-bold">{stats.totalRevenue > 0 ? Math.round((stats.storeRevenue / stats.totalRevenue) * 100) : 0}%</strong> de ventas directas de barra y snacks.
            </p>
          </div>
        </div>

        {/* Actividad Reciente Cruzada (Timeline) */}
        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[3rem] space-y-6 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-black text-white italic uppercase tracking-tight">Actividad en Vivo</h2>
              <div className="flex items-center gap-2 text-[10px] font-black text-lime-400 uppercase tracking-widest bg-lime-400/10 px-3 py-1 rounded-full border border-lime-500/20">
                <span className="w-2 h-2 rounded-full bg-lime-400 animate-ping" />
                Live Feed
              </div>
            </div>
            <p className="text-[11px] text-zinc-500">Eventos de rutina y transacciones de barra unificadas</p>

            {/* Quick Filters for timeline */}
            <div className="flex items-center gap-1.5 mt-4 bg-black p-1 rounded-xl border border-zinc-900">
              <button 
                type="button"
                onClick={() => handleFilterChange('all')}
                className={`flex-1 text-center py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${
                  selectedActivityFilter === 'all' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                Todos
              </button>
              <button 
                type="button"
                onClick={() => handleFilterChange('workouts')}
                className={`flex-1 text-center py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${
                  selectedActivityFilter === 'workouts' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                Rutinas
              </button>
              <button 
                type="button"
                onClick={() => handleFilterChange('sales')}
                className={`flex-1 text-center py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${
                  selectedActivityFilter === 'sales' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                Ventas
              </button>
            </div>
          </div>

          <div className="space-y-4 my-4 overflow-y-auto max-h-[300px] pr-2 scrollbar-thin">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-14 bg-zinc-850 animate-pulse rounded-2xl" />
              ))
            ) : paginatedActivities.length > 0 ? (
              <AnimatePresence mode="popLayout">
                {paginatedActivities.map((activity, i) => (
                  <motion.div 
                    key={activity.timestamp + i} 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center gap-3.5 group p-2 rounded-2xl hover:bg-zinc-950/40 border border-transparent hover:border-zinc-855 transition-all cursor-default"
                  >
                    {/* User profile avatar or letters badge */}
                    {activity.avatar ? (
                      <img 
                        src={activity.avatar} 
                        alt={activity.userName} 
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-xl object-cover border border-zinc-800"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-zinc-950 border border-zinc-800 rounded-xl flex items-center justify-center text-xs font-black text-zinc-400 capitalize">
                        {activity.userName?.slice(0, 2) || '?'}
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-1">
                        <p className="text-[11px] font-black text-white truncate group-hover:text-lime-400 transition-colors">
                          {activity.userName}
                        </p>
                        
                        {activity.amount !== null && (
                          <span className="text-[10px] font-mono font-black text-lime-400 bg-lime-500/10 px-1.5 py-0.5 rounded border border-lime-500/10 shrink-0">
                            +{formatCurrency(activity.amount)}
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={`text-[8px] font-black px-1.5 py-0.5 rounded border uppercase tracking-wider shrink-0 ${activity.badgeColor}`}>
                          {activity.type === 'workout' ? '🏋️ Rutina' : activity.category || '☕ Barra'}
                        </span>
                        <p className="text-[9px] font-medium text-zinc-500 truncate">{activity.desc}</p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 font-mono text-[9px] text-zinc-650 shrink-0 select-none">
                      <Clock className="w-3.5 h-3.5 text-zinc-800 group-hover:text-zinc-400 transition-colors" />
                      <span>{new Date(activity.timestamp).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            ) : (
              <div className="py-14 text-center text-zinc-650 font-bold uppercase text-[9px] tracking-widest flex flex-col items-center gap-2">
                <Activity className="w-7 h-7 text-zinc-800" />
                Sin reportes registrados hoy para este filtro.
              </div>
            )}
          </div>

          {/* Pagination Controls */}
          {!loading && totalPages > 1 && (
            <div className="flex justify-between items-center bg-black/40 border border-zinc-850 p-2.5 rounded-2xl my-2">
              <button
                type="button"
                disabled={activityPage === 1}
                onClick={() => setActivityPage(prev => Math.max(prev - 1, 1))}
                className="px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest text-zinc-400 hover:text-white disabled:opacity-20 disabled:pointer-events-none transition-all flex items-center gap-1 bg-zinc-950/50 border border-zinc-850 hover:border-zinc-700"
              >
                <ChevronLeft className="w-3.5 h-3.5 text-lime-400" />
                Anterior
              </button>
              <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500">
                Pág. <span className="text-white">{activityPage}</span> de {totalPages}
              </span>
              <button
                type="button"
                disabled={activityPage === totalPages}
                onClick={() => setActivityPage(prev => Math.min(prev + 1, totalPages))}
                className="px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest text-zinc-400 hover:text-white disabled:opacity-20 disabled:pointer-events-none transition-all flex items-center gap-1 bg-zinc-950/50 border border-zinc-850 hover:border-zinc-700"
              >
                Siguiente
                <ChevronRight className="w-3.5 h-3.5 text-lime-400" />
              </button>
            </div>
          )}

          <div className="text-[10px] text-zinc-500 font-bold text-center border-t border-zinc-850 pt-4">
            Los resultados se refrescan en tiempo real con Supabase
          </div>
        </div>

        {/* Validaciones recientes (10 min) */}
        {recentCheckins.length > 0 && (
          <div className="lg:col-span-3 bg-zinc-900 border border-zinc-800 p-8 rounded-[3rem] space-y-4">
            <h2 className="text-xl font-black text-white italic uppercase tracking-tight flex items-center gap-2">
              <Clock className="w-5 h-5 text-lime-400" />
              Check-ins en los últimos 10 min
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {recentCheckins.map(c => (
                <div key={c.id} className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-white truncate mr-2">{c.profiles?.full_name || 'Desconocido'}</span>
                  <span className={`px-2 py-0.5 rounded font-black uppercase text-[9px] ${c.status === 'success' ? 'bg-lime-400/10 text-lime-400' : 'bg-red-400/10 text-red-400'}`}>
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Panel de Retención y Recomendaciones Inteligentes */}
      <div className="bg-gradient-to-r from-lime-400 via-lime-300 to-lime-500 p-1 rounded-[3rem] shadow-[0_15px_40px_rgba(163,230,53,0.15)]">
        <div className="bg-black rounded-[2.9rem] p-10 flex flex-col md:flex-row items-center justify-between gap-8 text-center md:text-left">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="w-16 h-16 bg-lime-400 text-black rounded-3xl flex items-center justify-center shadow-[0_10px_30px_rgba(163,230,53,0.3)] shrink-0">
              <Flame className="w-9 h-9 animate-bounce" style={{ animationDuration: '3s' }} />
            </div>
            <div className="space-y-1">
              <h3 className="text-3xl font-black text-white italic uppercase tracking-tighter">
                Fidelización Activa del {stats.retentionRate}%
              </h3>
              <p className="text-zinc-400 text-xs max-w-xl">
                Su tasa de fidelización indica que la gran mayoría de los atletas registrados este período mantienen suscripciones premium recurrentes y adquieren suplementos deportivos de forma asidua.
              </p>
            </div>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl w-full md:w-auto text-left flex flex-col gap-1.5 shrink-0">
            <span className="text-[8px] font-black uppercase tracking-widest text-lime-400">Consejo Administrativo</span>
            <span className="text-[10px] text-zinc-400 leading-relaxed font-bold">
              {stats.lowStockCount > 0 
                ? `⚠️ Tienes ${stats.lowStockCount} insumo(s) críticos en la cafetería. Repón stock para no perder ventas en hora alta.`
                : '✅ Niveles de inventario óptimos. Recomienda suplementación alta en proteínas post-entrenamiento.'
              }
            </span>
          </div>
        </div>
      </div>

      {/* Modal de Confirmación de Cierre de Caja */}
      <AnimatePresence>
        {confirmCloseSession && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-2xl p-6 relative"
            >
              <button
                onClick={() => setConfirmCloseSession(false)}
                className="absolute top-6 right-6 text-zinc-500 hover:text-white transition-colors"
                disabled={isClosingSession}
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 text-red-400 mb-4">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center border border-red-500/20">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm uppercase tracking-wider text-white">Cerrar Caja Abierta</h3>
                  <p className="text-[10px] font-bold text-zinc-500">CONFIRMACIÓN ADMINISTRATIVA</p>
                </div>
              </div>

              <div className="space-y-4">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  ¿Está seguro de que desea cerrar la caja de <span className="text-white font-bold">{openSession?.opened_by}</span>?
                </p>
                
                <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-850/80 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Monto Inicial (Base):</span>
                    <span className="font-mono text-zinc-300">{formatCurrency(openSession?.opening_balance)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Iniciada por:</span>
                    <span className="text-zinc-300 font-medium">{openSession?.opened_by}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Fecha de Apertura:</span>
                    <span className="font-mono text-zinc-300">
                      {openSession && new Date(openSession.opened_at).toLocaleString('es-CO')}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-zinc-500 leading-relaxed italic bg-zinc-950/40 p-3 rounded-xl border border-zinc-900/60">
                  El sistema consultará las ventas realizadas desde la apertura, calculará automáticamente el saldo en efectivo/transferencias esperado y cerrará la sesión sin diferencias (Diferencia: $0).
                </p>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setConfirmCloseSession(false)}
                  className="flex-1 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white font-black text-xs uppercase tracking-wider py-3.5 rounded-2xl transition-all"
                  disabled={isClosingSession}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setIsClosingSession(true);
                    try {
                      await adminService.calculateAndCloseSession(
                        openSession.id,
                        openSession.opened_at,
                        openSession.opening_balance,
                        `Cierre forzado y calculado desde Dashboard por Admin (${profile?.full_name || 'Admin'}).`
                      );
                      toast('Caja cerrada con éxito y balances calculados.', 'success');
                      setConfirmCloseSession(false);
                      // Reload open session state on dashboard
                      const updatedSession = await adminService.getCurrentOpenSession();
                      setOpenSession(updatedSession);
                    } catch (err: any) {
                      toast(`Error al cerrar la caja: ${err.message || err}`, 'error');
                    } finally {
                      setIsClosingSession(false);
                    }
                  }}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-black font-black text-xs uppercase tracking-wider py-3.5 rounded-2xl transition-all shadow-lg shadow-red-500/10 flex items-center justify-center gap-2 active:scale-95"
                  disabled={isClosingSession}
                >
                  {isClosingSession ? 'Cerrando...' : 'Confirmar Cierre'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
