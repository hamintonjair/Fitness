import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { DollarSign, User, Calendar, CreditCard, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function Payments() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter">Historial de Pagos</h1>
          <p className="text-zinc-500 font-medium italic">Registro de transacciones y facturación</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 px-6 py-4 rounded-2xl">
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">Ingresos Totales (Corte)</p>
          <p className="text-2xl font-black text-lime-400 italic">${totalRevenue.toLocaleString()}</p>
        </div>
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
              <AnimatePresence mode="popLayout">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={5} className="px-8 py-6 h-20 bg-zinc-900/50" />
                    </tr>
                  ))
                ) : payments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-8 py-20 text-center text-zinc-600 font-bold uppercase text-[10px] tracking-widest">
                      Aún no hay transacciones registradas
                    </td>
                  </tr>
                ) : payments.map((payment) => (
                  <motion.tr 
                    key={payment.id} 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="hover:bg-zinc-800/30 transition-all group"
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
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
