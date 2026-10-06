import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { Mail, Calendar, CreditCard, ChevronLeft, ChevronRight, CheckCircle2, AlertTriangle, Clock, Trash2, Search, Edit, X, RefreshCw, Filter, Sparkles, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function Subscriptions() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Tab filter: 'all' | 'active' | 'expiring' | 'expired'
  const initialTab = searchParams.get('tab') || searchParams.get('filter') || 'all';
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'expiring' | 'expired'>(
    ['all', 'active', 'expiring', 'expired'].includes(initialTab) ? (initialTab as any) : 'all'
  );

  // Sync state if URL query param changes
  useEffect(() => {
    const param = searchParams.get('tab') || searchParams.get('filter');
    if (param && ['all', 'active', 'expiring', 'expired'].includes(param)) {
      setActiveTab(param as any);
    }
  }, [searchParams]);

  const handleTabChange = (tab: 'all' | 'active' | 'expiring' | 'expired') => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  // Editing Membership State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedSubscriptionForEdit, setSelectedSubscriptionForEdit] = useState<any>(null);
  const [editStartDate, setEditStartDate] = useState('');
  const [editStartTime, setEditStartTime] = useState('00:00');
  const [editEndDate, setEditEndDate] = useState('');
  const [editEndTime, setEditEndTime] = useState('23:59');
  const [editAmount, setEditAmount] = useState('');
  const [editStatus, setEditStatus] = useState('active');
  const [editPlanType, setEditPlanType] = useState('monthly');
  const [selectedQuickExtend, setSelectedQuickExtend] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const formatDateForInput = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatTimeForInput = (d: Date) => {
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  // Quick Extend helper for Edit Modal (hours)
  const addHoursToEditEnd = (hoursToAdd: number) => {
    try {
      const endString = editEndDate && editEndTime ? `${editEndDate}T${editEndTime}:00` : (editEndDate ? `${editEndDate}T12:00:00` : '');
      let baseDate = endString ? new Date(endString) : new Date();
      const now = new Date();
      
      // Si la fecha base ya pasó o no es válida, arrancar desde ahora
      if (isNaN(baseDate.getTime()) || baseDate.getTime() < now.getTime()) {
        baseDate = now;
        setEditStartDate(formatDateForInput(now));
        setEditStartTime(formatTimeForInput(now));
      }
      
      const endDate = new Date(baseDate.getTime() + hoursToAdd * 60 * 60 * 1000);
      setEditEndDate(formatDateForInput(endDate));
      setEditEndTime(formatTimeForInput(endDate));
      setEditStatus('active');
      setEditPlanType('hourly');
      setSelectedQuickExtend(hoursToAdd === 1 ? '1h' : '2h');
    } catch (e) {
      console.error(e);
    }
  };

  // Quick Extend helper for Edit Modal (days)
  const addDaysToEditEnd = (daysToAdd: number) => {
    try {
      const endString = editEndDate && editEndTime ? `${editEndDate}T${editEndTime}:00` : (editEndDate ? `${editEndDate}T12:00:00` : '');
      let baseDate = endString ? new Date(endString) : new Date();
      const now = new Date();
      if (isNaN(baseDate.getTime()) || baseDate.getTime() < now.getTime()) {
        baseDate = now;
      }
      baseDate.setDate(baseDate.getDate() + daysToAdd);
      
      setEditEndDate(formatDateForInput(baseDate));
      setEditEndTime('23:59');
      setEditStatus('active');
      if (daysToAdd === 15) {
        setEditPlanType('biweekly');
      } else if (daysToAdd === 1 || daysToAdd === 3) {
        setEditPlanType('daily');
      }
      setSelectedQuickExtend(`${daysToAdd}d`);
    } catch (e) {
      console.error(e);
    }
  };

  // Quick Extend helper for Edit Modal (calendar months/years)
  const addMonthsToEditEnd = (monthsToAdd: number) => {
    try {
      const endString = editEndDate && editEndTime ? `${editEndDate}T${editEndTime}:00` : (editEndDate ? `${editEndDate}T12:00:00` : '');
      let baseDate = endString ? new Date(endString) : new Date();
      const now = new Date();
      if (isNaN(baseDate.getTime()) || baseDate.getTime() < now.getTime()) {
        baseDate = now;
      }
      
      const targetMonth = baseDate.getMonth() + monthsToAdd;
      const originalDay = baseDate.getDate();
      baseDate.setMonth(targetMonth);
      if (baseDate.getDate() !== originalDay) {
        baseDate.setDate(0);
      }
      
      setEditEndDate(formatDateForInput(baseDate));
      setEditEndTime('23:59');
      setEditStatus('active');
      setEditPlanType(monthsToAdd === 12 ? 'yearly' : 'monthly');
      setSelectedQuickExtend(monthsToAdd === 12 ? '12m' : '1m');
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveEditSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubscriptionForEdit) return;
    
    setIsSavingEdit(true);
    try {
      const startDateTime = new Date(`${editStartDate}T${editStartTime || '00:00'}:00`).toISOString();
      const endDateTime = new Date(`${editEndDate}T${editEndTime || '23:59:59'}:00`).toISOString();
      
      await adminService.updateSubscriptionDates(selectedSubscriptionForEdit.id, {
        current_period_start: startDateTime,
        current_period_end: endDateTime,
        amount_paid: parseFloat(editAmount) || 0,
        status: editStatus as any,
        plan_type: editPlanType
      });
      
      const finalStatus = editStatus === 'active' ? 'active' : 'suspended';
      await adminService.updateProfile(selectedSubscriptionForEdit.user_id, { status: finalStatus });

      setIsEditModalOpen(false);
      setSelectedSubscriptionForEdit(null);
      
      // Notify global admin layout to re-check expiring alerts
      window.dispatchEvent(new CustomEvent('subscriptions-updated'));
      await loadSubscriptions();
    } catch (err: any) {
      console.error('Error al guardar edición de membresía:', err);
      alert('Error al guardar cambios: ' + (err.message || err));
    } finally {
      setIsSavingEdit(false);
    }
  };

  useEffect(() => {
    loadSubscriptions();

    const handleSubscriptionsUpdated = () => loadSubscriptions();
    window.addEventListener('subscriptions-updated', handleSubscriptionsUpdated);
    return () => window.removeEventListener('subscriptions-updated', handleSubscriptionsUpdated);
  }, []);

  async function loadSubscriptions() {
    try {
      const data = await adminService.getSubscriptions();
      setSubscriptions(data || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  // Calculate stats & filter sets
  const nowMs = Date.now();

  const getSubMeta = (sub: any) => {
    const endDateMs = new Date(sub.current_period_end).getTime();
    const diffMs = endDateMs - nowMs;
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
    
    const isActive = sub.status === 'active' && diffMs > 0;
    const isExpiringSoon = sub.status === 'active' && diffMs > 0 && diffDays <= 5;
    const isExpired = sub.status !== 'active' || diffMs <= 0;

    return { diffMs, diffDays, diffHours, isActive, isExpiringSoon, isExpired };
  };

  const allCount = subscriptions.length;
  const activeCount = subscriptions.filter(s => getSubMeta(s).isActive).length;
  const expiringCount = subscriptions.filter(s => getSubMeta(s).isExpiringSoon).length;
  const expiredCount = subscriptions.filter(s => getSubMeta(s).isExpired).length;

  const tabFilteredSubscriptions = subscriptions.filter(sub => {
    const meta = getSubMeta(sub);
    if (activeTab === 'active') return meta.isActive;
    if (activeTab === 'expiring') return meta.isExpiringSoon;
    if (activeTab === 'expired') return meta.isExpired;
    return true; // 'all'
  });

  const searchFilteredSubscriptions = tabFilteredSubscriptions.filter(sub =>
    sub.profiles?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sub.profiles?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sub.status?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(searchFilteredSubscriptions.length / itemsPerPage);
  const paginatedSubscriptions = searchFilteredSubscriptions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, activeTab]);

  return (
    <div className="space-y-8">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter">Membresías</h1>
          <p className="text-zinc-500 font-medium italic">Control de suscripciones SaaS, renovaciones y alertas de vencimiento</p>
        </div>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
          <input
            type="text"
            placeholder="Buscar por nombre, email o estado..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full sm:w-80 bg-zinc-950 border border-zinc-800 text-white pl-12 pr-6 py-3 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold placeholder-zinc-600"
          />
        </div>
      </div>

      {/* Tabs Filter Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-zinc-950 p-2 border border-zinc-850 rounded-[2rem]">
        <button
          onClick={() => handleTabChange('all')}
          className={`flex items-center justify-between px-5 py-3.5 rounded-2xl transition-all cursor-pointer font-black text-xs uppercase tracking-wider ${
            activeTab === 'all'
              ? 'bg-zinc-800 text-white shadow-lg border border-zinc-700'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
          }`}
        >
          <span>Todas</span>
          <span className="ml-2 px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-zinc-900 text-zinc-300 border border-zinc-700/50">
            {allCount}
          </span>
        </button>

        <button
          onClick={() => handleTabChange('active')}
          className={`flex items-center justify-between px-5 py-3.5 rounded-2xl transition-all cursor-pointer font-black text-xs uppercase tracking-wider ${
            activeTab === 'active'
              ? 'bg-lime-400 text-black shadow-lg shadow-lime-400/10'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-900/50'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>Activas</span>
          </span>
          <span className={`ml-2 px-2.5 py-0.5 rounded-full text-[10px] font-mono ${
            activeTab === 'active' ? 'bg-black/20 text-black' : 'bg-lime-400/10 text-lime-400'
          }`}>
            {activeCount}
          </span>
        </button>

        <button
          onClick={() => handleTabChange('expiring')}
          className={`flex items-center justify-between px-5 py-3.5 rounded-2xl transition-all cursor-pointer font-black text-xs uppercase tracking-wider relative overflow-hidden ${
            activeTab === 'expiring'
              ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20'
              : 'text-amber-400 hover:bg-amber-500/10 border border-amber-500/20'
          }`}
        >
          <span className="flex items-center gap-1.5 z-10">
            <AlertTriangle className={`w-4 h-4 ${expiringCount > 0 ? 'animate-bounce' : ''}`} />
            <span>Por Vencer (≤5d)</span>
          </span>
          <span className={`ml-2 px-2.5 py-0.5 rounded-full text-[10px] font-mono z-10 font-bold ${
            activeTab === 'expiring' ? 'bg-black text-amber-400 font-extrabold' : 'bg-amber-400/20 text-amber-300'
          }`}>
            {expiringCount}
          </span>
        </button>

        <button
          onClick={() => handleTabChange('expired')}
          className={`flex items-center justify-between px-5 py-3.5 rounded-2xl transition-all cursor-pointer font-black text-xs uppercase tracking-wider ${
            activeTab === 'expired'
              ? 'bg-red-500 text-white shadow-lg shadow-red-500/20'
              : 'text-red-400 hover:bg-red-500/10 border border-red-500/20'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>Vencidas</span>
          </span>
          <span className={`ml-2 px-2.5 py-0.5 rounded-full text-[10px] font-mono ${
            activeTab === 'expired' ? 'bg-black/40 text-white' : 'bg-red-500/20 text-red-300'
          }`}>
            {expiredCount}
          </span>
        </button>
      </div>

      {/* Banner per active Tab context */}
      {activeTab === 'expiring' && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-start gap-4 text-amber-200">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 animate-pulse" />
          <div className="space-y-1 min-w-0">
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-300">
              Suscripciones Próximas a Vencer ({expiringCount})
            </h4>
            <p className="text-[11px] text-zinc-300 leading-relaxed">
              Mostrando atletas con membresía activa cuyo vencimiento ocurrirá dentro de los próximos 5 días. Haz clic en <Edit className="w-3 h-3 inline text-lime-400" /> para ampliar su fecha de vencimiento y renovar su plan.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'expired' && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 flex items-start gap-4 text-red-200">
          <Clock className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div className="space-y-1 min-w-0">
            <h4 className="text-xs font-black uppercase tracking-wider text-red-300">
              Membresías Expiradas o Canceladas ({expiredCount})
            </h4>
            <p className="text-[11px] text-zinc-300 leading-relaxed">
              Estos atletas actualmente no cuentan con acceso activo. Puedes editar su suscripción para reactivarlos asignándoles una nueva fecha de vencimiento y estado "Activa".
            </p>
          </div>
        </div>
      )}

      {activeTab === 'all' && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex items-start gap-4">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5 animate-pulse" />
          <div className="space-y-1">
            <h4 className="text-xs font-black text-white uppercase tracking-wider">Efecto colateral al cancelar o eliminar suscripción</h4>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              <strong>ADVERTENCIA:</strong> Al cancelar/eliminar la membresía de un atleta, se le retirará el acceso premium a los entrenamientos de inmediato, su estado en el sistema móvil pasará de "Activo" a "Expirado/Cancelado" y no podrá realizar check-ins ni ver rutinas hasta que registre un nuevo pago. Su historial financiero se conservará para auditoría general.
            </p>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-[2.5rem] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Usuario</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Estado</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Plan</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Periodo</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Vencimiento</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Monto Pagado</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Método Pago</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Creado</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={9} className="px-8 py-6 h-20 bg-zinc-900/50" />
                    </tr>
                  ))
                ) : paginatedSubscriptions.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-8 py-12 text-center text-zinc-500">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <AlertCircle className="w-8 h-8 text-zinc-600" />
                        <p className="text-sm font-bold text-zinc-400">No se encontraron suscripciones en este filtro</p>
                        <p className="text-xs text-zinc-600">Intenta cambiar la búsqueda o el filtro seleccionado.</p>
                      </div>
                    </td>
                  </tr>
                ) : paginatedSubscriptions.map((sub) => {
                  const meta = getSubMeta(sub);

                  return (
                  <tr 
                    key={sub.id} 
                    className={`transition-colors group ${
                      meta.isExpiringSoon ? 'bg-amber-500/5 hover:bg-amber-500/10' : 'hover:bg-zinc-800/30'
                    }`}
                  >
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-white">{sub.profiles?.full_name || 'Usuario'}</span>
                        <span className="text-[10px] font-medium text-zinc-500">{sub.profiles?.email}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        meta.isActive ? 'bg-lime-400/10 text-lime-400 border border-lime-400/20' : 
                        sub.status === 'trialing' ? 'bg-blue-400/10 text-blue-400 border border-blue-400/20' :
                        'bg-red-400/10 text-red-400 border border-red-400/20'
                      }`}>
                        {meta.isActive ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        <span key={sub.status} translate="no" className="notranslate">
                          {meta.isActive ? 'ACTIVA' : sub.status === 'trialing' ? 'PRUEBA' : 'EXPIRADA'}
                        </span>
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest bg-zinc-800 px-3 py-1 rounded-lg">
                        {sub.plan_type === 'yearly' ? 'Anual' : 
                         sub.plan_type === 'biweekly' ? '15 Días' :
                         sub.plan_type === 'daily' ? 'Por Día' :
                         sub.plan_type === 'hourly' ? 'Por Horas' : 'Mensual'}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                       <p className="text-[10px] font-mono text-zinc-500 uppercase">
                        {new Date(sub.current_period_start).toLocaleDateString()} {sub.plan_type === 'hourly' && new Date(sub.current_period_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} — 
                        {new Date(sub.current_period_end).toLocaleDateString()} {sub.plan_type === 'hourly' && new Date(sub.current_period_end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <div className={`w-2.5 h-2.5 rounded-full ${
                          meta.isExpired ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]' : 
                          meta.isExpiringSoon ? 'bg-amber-400 animate-pulse shadow-[0_0_8px_rgba(251,191,36,0.6)]' : 
                          'bg-lime-400 shadow-[0_0_8px_rgba(163,230,53,0.6)]'
                        }`} />
                        <div className="flex flex-col">
                          <span className={`text-sm font-bold italic whitespace-nowrap ${
                            meta.isExpired ? 'text-red-400' : 
                            meta.isExpiringSoon ? 'text-amber-400 font-extrabold animate-pulse' : 
                            'text-white'
                          }`}>
                            {meta.isExpired ? 'Expirado' : meta.diffHours <= 48 ? `${meta.diffHours} hs` : `${meta.diffDays} días`}
                          </span>
                          {meta.isExpiringSoon && (
                            <span className="text-[9px] text-amber-500/90 font-black uppercase tracking-wider flex items-center gap-1 animate-pulse">
                              <AlertTriangle className="w-2.5 h-2.5 text-amber-400" />
                              Por vencer (≤5d)
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-sm font-bold text-white">
                        ${sub.amount_paid ? sub.amount_paid.toFixed(2) : '0.00'}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        sub.payment_method === 'cash' ? 'bg-green-400/10 text-green-400 border border-green-400/20' : 'bg-blue-400/10 text-blue-400 border border-blue-400/20'
                      }`}>
                        {sub.payment_method === 'cash' ? 'Efectivo' : 'Transferencia'}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-[10px] font-mono text-zinc-500">
                        {new Date(sub.created_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={() => {
                            setSelectedSubscriptionForEdit(sub);
                            const start = new Date(sub.current_period_start);
                            const end = new Date(sub.current_period_end);

                            setEditStartDate(formatDateForInput(start));
                            setEditStartTime(formatTimeForInput(start));
                            setEditEndDate(formatDateForInput(end));
                            setEditEndTime(formatTimeForInput(end));
                            setEditAmount(sub.amount_paid?.toString() || '0');
                            setEditStatus(sub.status || 'active');
                            setEditPlanType(sub.plan_type || 'monthly');
                            setSelectedQuickExtend(null);
                            setIsEditModalOpen(true);
                          }}
                          className="px-3 py-1.5 bg-lime-400/10 text-lime-400 hover:bg-lime-400 hover:text-black rounded-xl transition-all font-bold text-xs flex items-center gap-1 cursor-pointer"
                          title="Ampliación de fecha o edición"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>Ampliar / Editar</span>
                        </button>
                        <button 
                          onClick={() => {
                            if(confirm('¿Está seguro de CANCELAR esta membresía?\n\nCONSECUENCIAS:\n- El atleta perderá el estado de membresía "Activo" de inmediato.\n- Se le revocará el acceso premium a rutinas, reservas y check-ins en la app móvil.\n- El estado de la suscripción pasará a ser "cancelled".')) {
                              adminService.updateSubscription(sub.user_id, 'cancelled').then(() => {
                                window.dispatchEvent(new CustomEvent('subscriptions-updated'));
                                loadSubscriptions();
                              });
                            }
                          }}
                          className="p-2 text-red-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                          title="Cancelar membresía de forma permanente"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-8 py-5 bg-zinc-900 border-t border-zinc-850">
            <div className="text-xs text-zinc-400 font-medium">
              Mostrando <strong className="text-white font-mono">{((currentPage - 1) * itemsPerPage) + 1}</strong> - <strong className="text-white font-mono">{Math.min(currentPage * itemsPerPage, searchFilteredSubscriptions.length)}</strong> de <strong className="text-white font-mono">{searchFilteredSubscriptions.length}</strong> suscripciones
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

      {/* Edit & Extend Modal */}
      <AnimatePresence>
        {isEditModalOpen && selectedSubscriptionForEdit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            
            {/* Modal Content */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-[2.5rem] overflow-hidden shadow-2xl z-10"
            >
              <div className="p-8 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-black text-white italic uppercase tracking-tighter">Ampliación / Edición de Membresía</h3>
                    <p className="text-xs text-zinc-500 font-medium">Extiende la fecha de vencimiento para renovar el acceso</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="p-3 bg-zinc-950/40 hover:bg-zinc-850 border border-white/5 text-zinc-400 hover:text-white rounded-2xl transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="bg-zinc-950/40 p-4 border border-white/5 rounded-2xl space-y-1">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Atleta</p>
                  <p className="text-sm font-black text-white">{selectedSubscriptionForEdit.profiles?.full_name}</p>
                  <p className="text-xs text-zinc-400 font-mono">{selectedSubscriptionForEdit.profiles?.email}</p>
                </div>

                <form onSubmit={handleSaveEditSubscription} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[8px] font-black uppercase tracking-widest text-zinc-300 ml-1 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-lime-400" />
                      <span>Fecha y Hora de Inicio *</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        type="date"
                        value={editStartDate}
                        onChange={(e) => {
                          setEditStartDate(e.target.value);
                          setSelectedQuickExtend(null);
                        }}
                        className="w-full bg-zinc-950 border border-zinc-850 text-white px-3 py-2.5 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold text-xs [color-scheme:dark]"
                      />
                      <input
                        type="time"
                        value={editStartTime}
                        onChange={(e) => {
                          setEditStartTime(e.target.value);
                          setSelectedQuickExtend(null);
                        }}
                        className="w-full bg-zinc-950 border border-zinc-850 text-white px-3 py-2.5 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold text-xs [color-scheme:dark]"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-amber-400 ml-1 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-amber-400" />
                      <span>Fecha y Hora de Vencimiento *</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        type="date"
                        value={editEndDate}
                        onChange={(e) => {
                          setEditEndDate(e.target.value);
                          setSelectedQuickExtend(null);
                        }}
                        className="w-full bg-zinc-950 border border-amber-500/40 text-white px-3 py-2.5 rounded-2xl outline-none focus:border-amber-400 transition-all font-bold text-xs [color-scheme:dark]"
                      />
                      <input
                        type="time"
                        value={editEndTime}
                        onChange={(e) => {
                          setEditEndTime(e.target.value);
                          setSelectedQuickExtend(null);
                        }}
                        className="w-full bg-zinc-950 border border-amber-500/40 text-white px-3 py-2.5 rounded-2xl outline-none focus:border-amber-400 transition-all font-bold text-xs [color-scheme:dark]"
                      />
                    </div>

                    {/* Quick Extend Buttons */}
                    <div className="space-y-1 pt-1">
                      <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">Botones Rápidos de Ampliación:</p>
                      <div className="grid grid-cols-4 gap-1.5">
                        <button
                          type="button"
                          onClick={() => addDaysToEditEnd(1)}
                          className={`py-2 px-2 text-[10px] font-black uppercase rounded-xl transition-all cursor-pointer border text-center ${
                            selectedQuickExtend === '1d'
                              ? 'bg-lime-400 text-black border-lime-400 shadow-md shadow-lime-400/20'
                              : 'bg-zinc-800 hover:bg-lime-400 hover:text-black text-zinc-200 border-zinc-700'
                          }`}
                        >
                          +1 Día
                        </button>
                        <button
                          type="button"
                          onClick={() => addDaysToEditEnd(3)}
                          className={`py-2 px-2 text-[10px] font-black uppercase rounded-xl transition-all cursor-pointer border text-center ${
                            selectedQuickExtend === '3d'
                              ? 'bg-lime-400 text-black border-lime-400 shadow-md shadow-lime-400/20'
                              : 'bg-zinc-800 hover:bg-lime-400 hover:text-black text-zinc-200 border-zinc-700'
                          }`}
                        >
                          +3 Días
                        </button>
                        <button
                          type="button"
                          onClick={() => addDaysToEditEnd(15)}
                          className={`py-2 px-2 text-[10px] font-black uppercase rounded-xl transition-all cursor-pointer border text-center ${
                            selectedQuickExtend === '15d'
                              ? 'bg-lime-400 text-black border-lime-400 shadow-md shadow-lime-400/20'
                              : 'bg-zinc-800 hover:bg-lime-400 hover:text-black text-zinc-200 border-zinc-700'
                          }`}
                        >
                          +15 Días
                        </button>
                        <button
                          type="button"
                          onClick={() => addMonthsToEditEnd(1)}
                          className={`py-2 px-2 text-[10px] font-black uppercase rounded-xl transition-all cursor-pointer border text-center ${
                            selectedQuickExtend === '1m'
                              ? 'bg-lime-400 text-black border-lime-400 shadow-md shadow-lime-400/20'
                              : 'bg-zinc-800 hover:bg-lime-400 hover:text-black text-zinc-200 border-zinc-700'
                          }`}
                        >
                          +1 Mes
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[8px] font-black uppercase tracking-widest text-zinc-400 ml-1">Monto Pagado ($) *</label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      min="0"
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-850 text-white px-4 py-3 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[8px] font-black uppercase tracking-widest text-zinc-400 ml-1">Estado de Membresía</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-850 text-white px-4 py-3 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold text-xs"
                    >
                      <option value="active">Activa</option>
                      <option value="trialing">Período de Prueba</option>
                      <option value="expired">Expirada / Vencida</option>
                      <option value="cancelled">Cancelada</option>
                    </select>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="submit"
                      disabled={isSavingEdit}
                      className="flex-1 bg-lime-400 text-black py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-lime-300 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 cursor-pointer shadow-lg shadow-lime-400/20"
                    >
                      {isSavingEdit ? 'Guardando...' : 'Guardar y Ampliar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditModalOpen(false)}
                      className="w-1/3 bg-zinc-800 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-zinc-700 transition-all active:scale-95 cursor-pointer"
                    >
                      Cerrar
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
