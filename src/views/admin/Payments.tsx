import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { DollarSign, Search, ChevronLeft, ChevronRight } from 'lucide-react';

export function Payments() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadPayments();
  }, []);

  async function loadPayments() {
    try {
      const data = await adminService.getPayments();
      setPayments(data || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  const totalRevenue = payments.reduce((acc, curr) => acc + Number(curr.amount), 0);

  // Filter payments by search
  const filteredPayments = payments.filter((payment) => {
    const term = searchTerm.toLowerCase();
    const name = payment.profiles?.full_name || '';
    const email = payment.profiles?.email || '';
    const tx = payment.transaction_id || payment.id || '';
    return name.toLowerCase().includes(term) || email.toLowerCase().includes(term) || tx.toLowerCase().includes(term);
  });

  const totalPages = Math.ceil(filteredPayments.length / itemsPerPage);
  const paginatedPayments = filteredPayments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter">Historial de Pagos</h1>
          <p className="text-zinc-500 font-medium italic">Registro de transacciones y facturación</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 px-6 py-4 rounded-2xl">
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">Ingresos Totales (Corte)</p>
          <p className="text-2xl font-black text-lime-400 italic">${totalRevenue.toLocaleString()}</p>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          placeholder="Buscar transacción por atleta, email o ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl pl-12 pr-4 py-3.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-lime-400/50 transition-all"
        />
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-[2.5rem] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Transacción</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Usuario</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Monto</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Estado</th>
                <th className="px-8 py-5 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={5} className="px-8 py-6 h-20 bg-zinc-900/50" />
                    </tr>
                  ))
                ) : paginatedPayments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-8 py-20 text-center text-zinc-600 font-bold uppercase text-[10px] tracking-widest">
                      {searchTerm ? 'No se encontraron pagos con la búsqueda' : 'Aún no hay transacciones registradas'}
                    </td>
                  </tr>
                ) : paginatedPayments.map((payment) => (
                  <tr 
                    key={payment.id} 
                    className="hover:bg-zinc-800/30 transition-colors group"
                  >
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-zinc-800 rounded-xl flex items-center justify-center border border-zinc-700">
                          <DollarSign className="w-5 h-5 text-zinc-500 group-hover:text-lime-400 transition-colors" />
                        </div>
                        <span className="text-[10px] font-mono text-zinc-500 uppercase">{payment.transaction_id || payment.id.slice(0,8)}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-white">{payment.profiles?.full_name || 'Atleta'}</span>
                        <span className="text-[10px] font-medium text-zinc-500">{payment.profiles?.email}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-sm font-black text-white italic">${payment.amount} <span className="text-[10px] not-italic text-zinc-600">USD</span></span>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        payment.status === 'succeeded' ? 'bg-lime-400/10 text-lime-400 border border-lime-400/20' : 'bg-red-400/10 text-red-400 border border-red-400/20'
                      }`}>
                        {payment.status}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-[10px] font-mono text-zinc-500 uppercase">{new Date(payment.created_at).toLocaleString()}</p>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-8 py-5 bg-zinc-900 border-t border-zinc-850">
            <div className="text-xs text-zinc-400 font-medium">
              Mostrando <strong className="text-white font-mono">{((currentPage - 1) * itemsPerPage) + 1}</strong> - <strong className="text-white font-mono">{Math.min(currentPage * itemsPerPage, filteredPayments.length)}</strong> de <strong className="text-white font-mono">{filteredPayments.length}</strong> transacciones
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
    </div>
  );
}
