import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { Mail, Calendar, CreditCard, ChevronRight, CheckCircle2, AlertTriangle, Clock, Trash2, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function Subscriptions() {
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadSubscriptions();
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

  const filteredSubscriptions = subscriptions.filter(sub =>
    sub.profiles?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sub.profiles?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sub.status?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredSubscriptions.length / itemsPerPage);
  const paginatedSubscriptions = filteredSubscriptions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter">Membresías</h1>
          <p className="text-zinc-500 font-medium italic">Control de suscripciones SaaS y renovaciones</p>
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

      <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex items-start gap-4">
        <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5 animate-pulse" />
        <div className="space-y-1">
          <h4 className="text-xs font-black text-white uppercase tracking-wider">Efecto colateral al cancelar o eliminar suscripción</h4>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            <strong>ADVERTENCIA:</strong> Al cancelar/eliminar la membresía de un atleta, se le retirará el acceso premium a los entrenamientos de inmediato, su estado en el sistema móvil pasará de "Activo" a "Expirado/Cancelado" y no podrá realizar check-ins ni ver rutinas hasta que registre un nuevo pago. Su historial financiero se conservará para auditoría general.
          </p>
        </div>
      </div>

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
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Actualizado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={9} className="px-8 py-6 h-20 bg-zinc-900/50" />
                    </tr>
                  ))
                ) : paginatedSubscriptions.map((sub) => (
                  <tr 
                    key={sub.id} 
                    className="hover:bg-zinc-800/30 transition-colors group"
                  >
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-white">{sub.profiles?.full_name || 'Usuario'}</span>
                        <span className="text-[10px] font-medium text-zinc-500">{sub.profiles?.email}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        sub.status === 'active' ? 'bg-lime-400/10 text-lime-400 border border-lime-400/20' : 
                        sub.status === 'trialing' ? 'bg-blue-400/10 text-blue-400 border border-blue-400/20' :
                        'bg-red-400/10 text-red-400 border border-red-400/20'
                      }`}>
                        {sub.status === 'active' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        <span key={sub.status} translate="no" className="notranslate">
                          {sub.status === 'active' ? 'ACTIVA' : sub.status === 'trialing' ? 'PRUEBA' : 'EXPIRADA'}
                        </span>
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest bg-zinc-800 px-3 py-1 rounded-lg">
                        {sub.plan_type === 'yearly' ? 'Anual' : 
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
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                          {(() => {
                            const diffMs = new Date(sub.current_period_end).getTime() - new Date().getTime();
                            const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
                            const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
                            const isAtWarning = sub.status === 'active' && diffHours > 0 && diffHours <= 48;
                            const isExpired = diffHours <= 0 || sub.status !== 'active';

                            return (
                              <>
                                <div className={`w-2.5 h-2.5 rounded-full ${isExpired ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]' : isAtWarning ? 'bg-amber-400 animate-pulse shadow-[0_0_8px_rgba(251,191,36,0.6)]' : 'bg-lime-400 shadow-[0_0_8px_rgba(163,230,53,0.6)]'}`} />
                                <div className="flex flex-col">
                                  <span className={`text-sm font-bold italic whitespace-nowrap ${isExpired ? 'text-red-400' : isAtWarning ? 'text-amber-400 font-extrabold animate-pulse' : 'text-white'}`}>
                                    {isExpired ? 'Expirado' : isAtWarning ? `${diffHours} hs` : `${diffDays} días`}
                                  </span>
                                  {isAtWarning && (
                                    <span className="text-[9px] text-amber-500/80 font-black uppercase tracking-wider flex items-center gap-1 animate-pulse">
                                      <AlertTriangle className="w-2.5 h-2.5 text-amber-400" />
                                      ¡Por vencer!
                                    </span>
                                  )}
                                </div>
                              </>
                            );
                          })()}
                        </div>
                        <button 
                          onClick={() => {
                            if(confirm('¿Está seguro de CANCELAR esta membresía?\n\nCONSECUENCIAS:\n- El atleta perderá el estado de membresía "Activo" de inmediato.\n- Se le revocará el acceso premium a rutinas, reservas y check-ins en la app móvil.\n- El estado de la suscripción pasará a ser "cancelled".')) {
                              adminService.updateSubscription(sub.user_id, 'cancelled').then(() => loadSubscriptions());
                            }
                          }}
                          className="p-2 text-red-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                          title="Cancelar membresía de forma permanente"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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
                        {new Date(sub.created_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-[10px] font-mono text-zinc-500">
                        {new Date(sub.updated_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-8 py-4 bg-zinc-900 border border-zinc-800 rounded-2xl">
          <div className="text-sm text-zinc-500 font-medium">
            Mostrando {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, filteredSubscriptions.length)} de {filteredSubscriptions.length} suscripciones
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 bg-zinc-800 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-zinc-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Anterior
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                  currentPage === page
                    ? 'bg-lime-400 text-black'
                    : 'bg-zinc-800 text-white hover:bg-zinc-700'
                }`}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 bg-zinc-800 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-zinc-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
