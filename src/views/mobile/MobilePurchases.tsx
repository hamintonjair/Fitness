import React, { useEffect, useState } from "react";
import {
  ShoppingBag,
  Search,
  Calendar,
  ChevronDown,
  CheckCircle2,
  Clock,
  MapPin,
  Coffee,
  CreditCard,
  Receipt,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/useAuthStore";
import { motion, AnimatePresence } from "motion/react";

export function MobilePurchases() {
  const { user } = useAuthStore();
  const [sales, setSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "pending">("all");

  // Pagination
  const [page, setPage] = useState(1);
  const ITEMS_PER_PAGE = 5;

  useEffect(() => {
    if (!user?.id) return;

    loadSales(true);

    // Poll for changes since realtime might not be enabled for this table in Supabase
    const intervalId = setInterval(() => {
      loadSales(false);
    }, 3000);

    return () => {
      clearInterval(intervalId);
    };
  }, [user]);

  async function loadSales(showLoading = true) {
    if (showLoading) setLoading(true);
    try {
      const { data, error } = await supabase
        .from("sales")
        .select(
          `
          *,
          sale_items (
            *,
            products (
              name
            )
          )
        `,
        )
        .eq("user_id", user?.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setSales(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      if (showLoading) setLoading(false);
    }
  }

  const filteredSales = sales.filter((s) => {
    if (tab === "pending") return s.payment_status === "pending";
    return true;
  });

  const totalPages = Math.ceil(filteredSales.length / ITEMS_PER_PAGE);
  const paginatedSales = filteredSales.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE,
  );

  const pendingTotal = sales
    .filter((s) => s.payment_status === "pending")
    .reduce((acc, sale) => acc + Number(sale.total_amount), 0);

  const getMethodText = (method: string) => {
    switch (method) {
      case "cash":
        return "Efectivo";
      case "transfer":
        return "Transferencia";
      case "tab":
        return "Cuenta Cliente";
      default:
        return method;
    }
  };

  return (
    <div className="p-4 space-y-6 pt-12 pb-32">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-black italic uppercase tracking-tighter text-white">
          Mis Compras
        </h1>
        <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px]">
          Historial de consumo en tienda
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-zinc-900 rounded-2xl">
        <button
          onClick={() => {
            setTab("all");
            setPage(1);
          }}
          className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
            tab === "all"
              ? "bg-lime-400 text-black shadow-lg"
              : "text-zinc-500 hover:text-white"
          }`}
        >
          Historial Total
        </button>
        <button
          onClick={() => {
            setTab("pending");
            setPage(1);
          }}
          className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
            tab === "pending"
              ? "bg-amber-400 text-black shadow-lg"
              : "text-zinc-500 hover:text-white"
          }`}
        >
          Por Pagar
        </button>
      </div>

      {tab === "pending" && pendingTotal > 0 && (
        <div className="bg-amber-400/10 border border-amber-400/20 p-6 rounded-3xl text-center flex flex-col items-center justify-center space-y-2">
          <Receipt className="w-8 h-8 text-amber-500 mb-2" />
          <p className="text-[10px] font-black uppercase tracking-wider text-amber-500/80">
            Saldo Pendiente (Tabs)
          </p>
          <p className="text-4xl font-mono font-black text-amber-500">
            ${pendingTotal.toLocaleString()}
          </p>
          <p className="text-xs text-amber-500/60 font-medium">
            Puedes cancelar tus consumos acumulados en recepción al salir del
            turno.
          </p>
        </div>
      )}

      {loading ? (
        <div className="py-20 flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-lime-400"></div>
        </div>
      ) : filteredSales.length === 0 ? (
        <div className="py-20 text-center bg-zinc-900/50 rounded-[2rem] border border-zinc-800">
          <ShoppingBag className="w-12 h-12 text-zinc-600 mx-auto opacity-50 mb-4" />
          <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px]">
            No hay compras que mostrar
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {paginatedSales.map((sale) => (
              <motion.div
                key={sale.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="space-y-1">
                    <div className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5 font-bold">
                      <Calendar className="w-3.5 h-3.5 text-lime-400" />
                      {new Date(sale.created_at).toLocaleDateString()} •{" "}
                      {new Date(sale.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                    <div className="text-lg font-mono font-black text-white">
                      ${Number(sale.total_amount).toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right">
                    {sale.payment_status === "paid" ? (
                      <span className="inline-flex items-center gap-1 bg-lime-400/10 text-lime-400 border border-lime-400/20 px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider">
                        <CheckCircle2 className="w-3 h-3" /> Pagado
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-amber-400/10 text-amber-400 border border-amber-400/20 px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider">
                        <Clock className="w-3 h-3" /> Pendiente
                      </span>
                    )}
                    <p className="text-[9px] text-zinc-500 uppercase font-bold mt-1.5">
                      {getMethodText(sale.payment_method)}
                    </p>
                  </div>
                </div>

                <div className="space-y-3.5 border-t border-zinc-800 pt-4">
                  {sale.sale_items?.map((item: any, i: number) => {
                    const quantity = Number(item.quantity || 1);
                    const subtotal = Number(item.subtotal || 0);
                    const unitPrice = Number(item.unit_price || (quantity > 0 ? subtotal / quantity : 0));

                    return (
                      <div
                        key={i}
                        className="flex justify-between items-center gap-4 text-xs bg-zinc-950/40 p-3 rounded-2xl border border-zinc-800/50"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-white text-[13px] leading-tight truncate">
                            {item.products?.name || item.product_name || "Producto"}
                          </p>
                          <p className="text-[10px] text-zinc-500 uppercase font-black tracking-wider mt-1 flex items-center gap-1.5">
                            <span>Cant: <strong className="text-zinc-300">{quantity}</strong></span>
                            <span className="text-zinc-700">•</span>
                            <span>Valor unitario: <strong className="text-zinc-300 font-mono">${unitPrice.toLocaleString()}</strong></span>
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[10px] text-zinc-450 uppercase font-black tracking-widest leading-none mb-1">Total</p>
                          <span className="font-mono text-xs font-bold text-lime-400">
                            ${subtotal.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-6 border-t border-zinc-900/80">
              <motion.button
                whileTap={page > 1 ? { scale: 0.95 } : undefined}
                disabled={page === 1}
                onClick={() => {
                  setPage(page - 1);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-xs font-black uppercase tracking-wider transition-all ${
                  page === 1
                    ? "bg-zinc-950 border-zinc-900 text-zinc-700 cursor-not-allowed"
                    : "bg-zinc-900 hover:bg-zinc-850 active:bg-zinc-950 border-zinc-800 hover:border-zinc-700 text-zinc-300"
                }`}
              >
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span>Anterior</span>
              </motion.button>

              <div className="flex flex-col items-center gap-0.5 select-none">
                <span className="text-[10px] text-zinc-500 uppercase font-black tracking-widest">Página</span>
                <span className="font-mono text-xs font-bold text-white bg-zinc-900 px-3.5 py-1 rounded-full border border-zinc-850 shadow-inner">
                  {page} <span className="text-zinc-650 font-normal">/</span> {totalPages}
                </span>
              </div>

              <motion.button
                whileTap={page < totalPages ? { scale: 0.95 } : undefined}
                disabled={page === totalPages}
                onClick={() => {
                  setPage(page + 1);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-xs font-black uppercase tracking-wider transition-all ${
                  page === totalPages
                    ? "bg-zinc-950 border-zinc-900 text-zinc-700 cursor-not-allowed"
                    : "bg-zinc-900 hover:bg-zinc-850 active:bg-zinc-950 border-zinc-800 hover:border-zinc-700 text-zinc-300"
                }`}
              >
                <span>Siguiente</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </motion.button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
