import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { useAuthStore } from '../../store/useAuthStore';
import { 
  Users, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Search, 
  RefreshCw, 
  Calendar, 
  Clock, 
  Smartphone,
  ShieldAlert,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CheckinLog {
  id: string;
  user_id: string | null;
  athlete_name: string;
  cedula_entered: string;
  status: 'success' | 'expired' | 'not_found' | string;
  error_message: string | null;
  created_at: string;
  profiles?: {
    full_name: string | null;
    avatar_url: string | null;
    phone: string | null;
    cedula: string | null;
    email: string | null;
  } | null;
}

export default function CheckinLogs() {
  const { profile } = useAuthStore();
  const isReceptionist = profile?.role === 'recepcionista';

  const [logs, setLogs] = useState<CheckinLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);
  const itemsPerPage = 12;

  useEffect(() => {
    loadLogs();
  }, []);

  async function loadLogs() {
    setLoading(true);
    try {
      await adminService.cleanupCheckinLogs();
      const data = await adminService.getCheckinLogs();
      setLogs(data || []);
    } catch (error) {
      console.error('Error fetching checkin logs:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleClearAll() {
    setClearing(true);
    try {
      if (filterDate) {
        await adminService.clearCheckinLogsByDate(filterDate);
        // Filtrar localmente los que no coinciden con la fecha borrada
        setLogs(prev => prev.filter(log => {
          const logDate = log.created_at.split('T')[0];
          return logDate !== filterDate;
        }));
      } else {
        await adminService.clearAllCheckinLogs();
        setLogs([]);
      }
      setShowClearConfirm(false);
    } catch (error) {
      console.error('Error clearing logs:', error);
      alert('Error al limpiar el historial. Verifique su conexión o permisos.');
    } finally {
      setClearing(false);
    }
  }

  // Filter logs
  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      (log.athlete_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.cedula_entered || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.error_message || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.profiles?.email || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = filterStatus === 'all' || log.status === filterStatus;

    let matchesDate = true;
    if (filterDate) {
      const logDate = log.created_at.split('T')[0];
      matchesDate = logDate === filterDate;
    }

    return matchesSearch && matchesStatus && matchesDate;
  });

  // Calculate Metrics
  const totalAttempts = logs.length;
  const successCount = logs.filter(l => l.status === 'success').length;
  const expiredCount = logs.filter(l => l.status === 'expired').length;
  const notFoundCount = logs.filter(l => l.status === 'not_found').length;

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
  const paginatedLogs = filteredLogs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterStatus, filterDate]);

  function getStatusBadge(status: string) {
    switch (status) {
      case 'success':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold leading-5 bg-lime-400/10 text-lime-400 border border-lime-400/20 uppercase tracking-wider">
            <CheckCircle className="w-3.5 h-3.5" /> Acceso Permitido
          </span>
        );
      case 'expired':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold leading-5 bg-red-400/10 text-red-400 border border-red-400/20 uppercase tracking-wider">
            <XCircle className="w-3.5 h-3.5" /> Membresía Vencida
          </span>
        );
      case 'not_found':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold leading-5 bg-orange-400/10 text-orange-400 border border-orange-400/20 uppercase tracking-wider">
            <AlertCircle className="w-3.5 h-3.5" /> No Registrado
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold leading-5 bg-zinc-400/10 text-zinc-400 border border-zinc-400/20 uppercase tracking-wider">
            Intento Externo
          </span>
        );
    }
  }

  return (
    <div className="space-y-8">
      {/* Header section with clean visual layout */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter">Registro de Tótem</h1>
          <p className="text-zinc-500 font-medium italic">Historial de validación de membresías y control de accesos en tiempo real</p>
        </div>
        <div className="flex items-center gap-3">
          {!isReceptionist && (
            <button
              onClick={() => setShowClearConfirm(true)}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-red-500/10 hover:bg-red-500/20 text-red-500 font-bold text-xs uppercase tracking-wider border border-red-500/20 transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              {filterDate ? `Limpiar Día (${filterDate})` : 'Limpiar Todo'}
            </button>
          )}
          <button
            onClick={loadLogs}
            disabled={loading}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs uppercase tracking-wider border border-zinc-800 transition-all select-none hover:scale-102 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showClearConfirm && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => setShowClearConfirm(false)}
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-zinc-900 border border-white/10 w-full max-w-sm p-8 rounded-[2.5rem] space-y-6 shadow-2xl"
            >
              <div className="text-center space-y-4">
                <div className="w-20 h-20 bg-red-500/10 border border-red-500/20 rounded-3xl flex items-center justify-center mx-auto">
                   <Trash2 className="w-10 h-10 text-red-500" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white">
                    {filterDate ? '¿Borrar Día?' : '¿Borrar Historial?'}
                  </h3>
                  <p className="text-zinc-500 text-sm font-medium">
                    {filterDate 
                      ? `Esta acción eliminará todos los registros de acceso del día ${filterDate} de forma permanente.` 
                      : 'Esta acción eliminará todos los registros de acceso actuales de forma permanente.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <button 
                  onClick={() => setShowClearConfirm(false)}
                  className="bg-zinc-800 hover:bg-zinc-700 text-white p-4 rounded-2xl font-black uppercase text-xs tracking-widest transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleClearAll}
                  disabled={clearing}
                  className="bg-red-600 hover:bg-red-500 text-white p-4 rounded-2xl font-black uppercase text-xs tracking-widest transition-all shadow-lg shadow-red-500/20 flex items-center justify-center gap-2"
                >
                  {clearing ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Confirmar'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-[2rem] flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-zinc-500 mb-1">Total Intentos</p>
            <p className="text-2xl font-black text-white">{totalAttempts}</p>
          </div>
          <div className="p-3 rounded-2xl bg-zinc-800 text-zinc-300">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-[2rem] flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-lime-400 mb-1">Accesos Exitosos</p>
            <p className="text-2xl font-black text-lime-400">{successCount}</p>
          </div>
          <div className="p-3 rounded-2xl bg-lime-400/10 text-lime-400 border border-lime-400/10">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-[2rem] flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-red-400 mb-1">Membresías Vencidas</p>
            <p className="text-2xl font-black text-red-400">{expiredCount}</p>
          </div>
          <div className="p-3 rounded-2xl bg-red-400/10 text-red-400 border border-red-400/10">
            <XCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-[2rem] flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-orange-400 mb-1">Identificaciones Inválidas</p>
            <p className="text-2xl font-black text-orange-400">{notFoundCount}</p>
          </div>
          <div className="p-3 rounded-2xl bg-orange-400/10 text-orange-400 border border-orange-400/10">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters and Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
          <input
            type="text"
            placeholder="Buscar por cédula o nombre de atleta..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 text-white pl-12 pr-6 py-3.5 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold placeholder-zinc-600"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          {/* Date Picker Input */}
          <div className="relative flex items-center bg-zinc-900 border border-zinc-800 rounded-2xl focus-within:border-lime-400 transition-all px-4 py-2.5 text-white min-w-[180px]">
            <Calendar className="w-4 h-4 text-zinc-500 mr-2 shrink-0" />
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="bg-transparent text-white font-bold outline-none text-xs uppercase tracking-wider h-full w-full select-none cursor-pointer placeholder-zinc-600 [color-scheme:dark]"
            />
            {filterDate && (
              <button 
                onClick={() => setFilterDate('')}
                className="ml-2 text-zinc-400 hover:text-white font-black text-sm uppercase transition-colors shrink-0"
                title="Limpiar fecha"
              >
                ×
              </button>
            )}
          </div>

          <div className="flex gap-2">
            {['all', 'success', 'expired', 'not_found'].map((status) => {
              const label = status === 'all' ? 'Todos' : status === 'success' ? 'Permitidos' : status === 'expired' ? 'Vencidos' : 'No Registrados';
              return (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider border select-none transition-all cursor-pointer ${
                    filterStatus === status 
                      ? 'bg-lime-400 text-black border-lime-400 font-extrabold shadow-sm' 
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main List Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-[2.5rem] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/50">
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Atleta / Identificación</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Estado</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Cédula Marcada</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Fecha y Hora</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Motivo de Alerta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={5} className="px-8 py-6 h-20 bg-zinc-900/20" />
                  </tr>
                ))
              ) : paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-16 text-center text-zinc-500 font-medium italic">
                    Ningún registro de acceso coincide con su búsqueda en este momento.
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => {
                  const displayDate = new Date(log.created_at).toLocaleString('es-CO', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                  });

                  // Try to find custom label matching errors gracefully
                  const fallbackName = log.athlete_name || 'Desconocido';
                  const avatarLetter = fallbackName.charAt(0).toUpperCase();

                  return (
                    <tr key={log.id} className="hover:bg-zinc-800/20 transition-all duration-150">
                      <td className="px-8 py-4.5">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-sm text-zinc-200 border border-zinc-700/50 ${
                            log.status === 'success' ? 'bg-lime-400/10 border-lime-400/20' : 'bg-zinc-800'
                          }`}>
                            {avatarLetter}
                          </div>
                          <div>
                            <p className="font-extrabold text-white text-sm tracking-tight">{fallbackName}</p>
                            <p className="text-zinc-500 text-xs font-semibold uppercase">{log.profiles?.email || 'N/A'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-4.5">
                        {getStatusBadge(log.status)}
                      </td>
                      <td className="px-8 py-4.5 font-mono text-xs text-zinc-300 font-bold">
                        {log.cedula_entered}
                      </td>
                      <td className="px-8 py-4.5">
                        <div className="flex flex-col gap-0.5 text-xs">
                          <div className="flex items-center gap-1.5 font-bold text-zinc-300">
                            <Clock className="w-3.5 h-3.5 text-zinc-500" /> {displayDate}
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-4.5 text-xs text-zinc-400 font-bold">
                        {log.error_message || <span className="text-zinc-600 italic font-normal">–</span>}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        {!loading && totalPages > 1 && (
          <div className="px-8 py-4 bg-zinc-950 border-t border-zinc-800 flex items-center justify-between">
            <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">
              Pág. {currentPage} de {totalPages} ({filteredLogs.length} registros)
            </span>
            <div className="flex gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 text-zinc-400 disabled:opacity-30 rounded-lg text-xs font-black uppercase tracking-wider transition-colors hover:text-white select-none disabled:pointer-events-none cursor-pointer"
              >
                Anterior
              </button>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 text-zinc-400 disabled:opacity-30 rounded-lg text-xs font-black uppercase tracking-wider transition-colors hover:text-white select-none disabled:pointer-events-none cursor-pointer"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
