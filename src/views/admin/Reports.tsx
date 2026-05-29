import React, { useEffect, useState, useMemo } from 'react';
import { adminService } from '../../services/adminService';
import { settingsService, SystemSettings } from '../../services/settingsService';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';
import { FileText, Download, Filter, TrendingUp, Users, CreditCard, ChevronDown, Check } from 'lucide-react';
import { jsPDF } from 'jspdf';

export function Reports() {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [data, setData] = useState<any>({
    monthlyRevenue: [],
    userGrowth: [],
    planDistribution: [],
    muscleGroupDistribution: []
  });

  // Filter States
  const [showFilters, setShowFilters] = useState(false);
  const [timeRange, setTimeRange] = useState<'all' | '3months' | '1month'>('all');
  const [revenueSource, setRevenueSource] = useState<'all' | 'membership' | 'store'>('all');
  const [paymentMethod, setPaymentMethod] = useState<'all' | 'cash' | 'transfer'>('all');

  useEffect(() => {
    async function loadReports() {
      try {
        const [historical, detailed, systemSettings] = await Promise.all([
          adminService.getHistoricalStats(),
          adminService.getDetailedReportData(),
          settingsService.getSettings()
        ]);

        setData({
          monthlyRevenue: historical,
          userGrowth: detailed.userGrowth,
          planDistribution: detailed.planDistribution,
          muscleGroupDistribution: detailed.muscleGroupDistribution
        });
        setSettings(systemSettings);
      } catch (error) {
        console.error('Error fetching reports data:', error);
      } finally {
        setLoading(false);
      }
    }
    loadReports();
  }, []);

  // Compute filtered dataset reactively for user growth
  const filteredUserGrowth = useMemo(() => {
    let list = [...(data.userGrowth || [])];
    if (timeRange === '3months') {
      list = list.slice(-3);
    } else if (timeRange === '1month') {
      list = list.slice(-1);
    }
    return list;
  }, [data.userGrowth, timeRange]);

  // Compute filtered dataset reactively for revenue
  const filteredRevenue = useMemo(() => {
    let list = [...(data.monthlyRevenue || [])];
    
    // 1. Time range filter
    if (timeRange === '3months') {
      list = list.slice(-3);
    } else if (timeRange === '1month') {
      list = list.slice(-1);
    }

    // 2. Revenue source & payment method filter
    return list.map(item => {
      let membershipVal = item.membership;
      let storeVal = item.store;

      // Filter store payment method FIRST (affects store sales)
      if (paymentMethod === 'cash') {
        storeVal = item.payment_methods?.cash ?? 0;
      } else if (paymentMethod === 'transfer') {
        storeVal = item.payment_methods?.transfer ?? 0;
      }

      // Filter revenue source SECOND so it overrides correctly
      if (revenueSource === 'membership') {
        storeVal = 0;
      } else if (revenueSource === 'store') {
        membershipVal = 0;
      }

      return {
        ...item,
        membership: membershipVal,
        store: storeVal,
        revenue: membershipVal + storeVal
      };
    });
  }, [data.monthlyRevenue, timeRange, revenueSource, paymentMethod]);

  const COLORS = ['#A3E635', '#27272a', '#3f3f46', '#52525b'];

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'letter'
      });

      // Headers/Branding
      doc.setFillColor(24, 24, 27); // Charcoal Background
      doc.rect(0, 0, 216, 42, 'F');

      const brandName = settings?.gym_name || 'FORCE ACADEMY ILUMINO';
      const brandSlogan = settings?.welcome_message || 'CENTRO DE INTELIGENCIA DE NEGOCIO Y DESEMPEÑO DE RUTINAS';

      doc.setTextColor(255, 255, 255);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(brandName.length > 22 ? 16 : 22);
      doc.text(brandName.toUpperCase(), 15, 18);

      doc.setFont('Helvetica', 'oblique');
      doc.setFontSize(9);
      doc.setTextColor(161, 161, 170); // Zinc 400
      const truncatedSlogan = brandSlogan.length > 72 ? `${brandSlogan.substring(0, 72)}...` : brandSlogan;
      doc.text(truncatedSlogan.toUpperCase(), 15, 26);
      
      const localeDate = new Date().toLocaleDateString('es-ES', { 
        year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' 
      });
      doc.text(`Generado: ${localeDate}`, 15, 32);

      // Active Filter Metadata Indicators on the header
      const fTime = timeRange === 'all' ? 'Últimos 6 meses' : timeRange === '3months' ? 'Últimos 3 meses' : 'Este mes';
      const fSource = revenueSource === 'all' ? 'Todo (Memb + Barra)' : revenueSource === 'membership' ? 'Solo Membresías' : 'Solo Ventas Barra';
      const fMethod = paymentMethod === 'all' ? 'Todos los métodos' : paymentMethod === 'cash' ? 'Solo Efectivo' : 'Solo Transferencia';
      
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(161, 161, 170); // Zinc 400
      doc.text(`Filtros: Período: ${fTime.toUpperCase()} | Origen: ${fSource.toUpperCase()} | Pago: ${fMethod.toUpperCase()}`, 15, 37);

      // Add Company info on Right Header block
      if (settings) {
        doc.setFontSize(7.5);
        doc.setFont('Helvetica', 'normal');
        doc.setTextColor(180, 180, 185); // silver
        let rightY = 13;
        
        if (settings.tax_id) {
          doc.text(`NIT: ${settings.tax_id}`, 145, rightY);
          rightY += 4.5;
        }
        if (settings.address) {
          const truncAddr = settings.address.length > 34 ? `${settings.address.substring(0, 31)}...` : settings.address;
          doc.text(`Dir: ${truncAddr.toUpperCase()}`, 145, rightY);
          rightY += 4.5;
        }
        if (settings.contact_phone) {
          doc.text(`Tel: ${settings.contact_phone}`, 145, rightY);
          rightY += 4.5;
        }
        if (settings.contact_email) {
          const truncMail = settings.contact_email.length > 34 ? `${settings.contact_email.substring(0, 31)}...` : settings.contact_email;
          doc.text(`Email: ${truncMail}`, 145, rightY);
        }
      }

      // Section 1: Financial Report
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(24, 24, 27);
      
      let sectionTitle = '1. ANÁLISIS ECONÓMICO Y DE VENTAS';
      if (revenueSource === 'membership') {
        sectionTitle = '1. ANÁLISIS ECONÓMICO (SÓLO MEMBRESÍAS)';
      } else if (revenueSource === 'store') {
        sectionTitle = '1. ANÁLISIS ECONÓMICO (SÓLO CAFETERÍA/BARRA)';
      }
      doc.text(sectionTitle, 15, 55);
      doc.setDrawColor(228, 228, 231);
      doc.line(15, 58, 201, 58);

      // Totals calculation
      let totalMembership = 0;
      let totalStore = 0;
      filteredRevenue.forEach((item: any) => {
        totalMembership += item.membership;
        totalStore += item.store;
      });
      const totalCombined = totalMembership + totalStore;

      // Summary Cards inside PDF (drawn with clean rectangles)
      doc.setFillColor(244, 244, 245); // Light Gray
      
      let tableHeaderY = 107;
      
      if (revenueSource === 'membership') {
        doc.rect(15, 63, 186, 20, 'F');
        
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(82, 82, 91);
        doc.text('INGRESOS TOTALES POR MEMBRESÍAS:', 20, 75);
        
        doc.setFont('Helvetica', 'bold');
        doc.setTextColor(101, 163, 13); // Lime 600
        doc.setFontSize(12);
        doc.text(`$${totalMembership.toLocaleString('es-CO')} COP`, 120, 75);
        
        tableHeaderY = 95;
      } else if (revenueSource === 'store') {
        doc.rect(15, 63, 186, 20, 'F');
        
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(82, 82, 91);
        const methSuffix = paymentMethod === 'cash' ? ' (EFECTIVO)' : paymentMethod === 'transfer' ? ' (TRANSFERENCIA)' : '';
        doc.text(`INGRESOS TOTALES CAFETERÍA/BARRA${methSuffix}:`, 20, 75);
        
        doc.setFont('Helvetica', 'bold');
        doc.setTextColor(101, 163, 13); // Lime 600
        doc.setFontSize(12);
        doc.text(`$${totalStore.toLocaleString('es-CO')} COP`, 120, 75);
        
        tableHeaderY = 95;
      } else {
        doc.rect(15, 63, 186, 32, 'F');

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(82, 82, 91);
        doc.text('Ingresos Totales por Membresías:', 20, 71);
        doc.setFont('Helvetica', 'bold');
        doc.setTextColor(24, 24, 27);
        doc.text(`$${totalMembership.toLocaleString('es-CO')} COP`, 120, 71);

        doc.setFont('Helvetica', 'normal');
        doc.setTextColor(82, 82, 91);
        const methSuffix = paymentMethod === 'cash' ? ' (Solo Efectivo)' : paymentMethod === 'transfer' ? ' (Solo Transferencia)' : '';
        doc.text(`Ingresos Totales por Cafetería/Barra${methSuffix}:`, 20, 79);
        doc.setFont('Helvetica', 'bold');
        doc.setTextColor(24, 24, 27);
        doc.text(`$${totalStore.toLocaleString('es-CO')} COP`, 120, 79);

        doc.setDrawColor(163, 230, 53); // Lime 400 border line
        doc.setLineWidth(0.4);
        doc.line(20, 84, 196, 84);

        doc.setFont('Helvetica', 'bold');
        doc.text('INGRESOS OPERATIVOS COMBINADOS:', 20, 91);
        doc.setTextColor(101, 163, 13); // Lime 600
        doc.setFontSize(11);
        doc.text(`$${totalCombined.toLocaleString('es-CO')} COP`, 120, 91);
        
        tableHeaderY = 107;
      }

      // Table Header
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(113, 113, 122);
      
      if (revenueSource === 'membership') {
        doc.text('Período (Mes)', 20, tableHeaderY);
        doc.text('Ingresos de Membresías', 95, tableHeaderY);
        doc.text('Total Neto', 165, tableHeaderY);
      } else if (revenueSource === 'store') {
        const methLabel = paymentMethod === 'cash' ? ' (Efectivo)' : paymentMethod === 'transfer' ? ' (Transferencia)' : '';
        doc.text('Período (Mes)', 20, tableHeaderY);
        doc.text(`Ventas Cafetería / Barra${methLabel}`, 95, tableHeaderY);
        doc.text('Total Neto', 165, tableHeaderY);
      } else {
        doc.text('Período (Mes)', 20, tableHeaderY);
        doc.text('Membresías', 65, tableHeaderY);
        doc.text('Cafetería / Barra', 115, tableHeaderY);
        doc.text('Total Neto', 165, tableHeaderY);
      }
      
      doc.setDrawColor(228, 228, 231);
      doc.setLineWidth(0.2);
      doc.line(15, tableHeaderY + 3, 201, tableHeaderY + 3);

      // Table Rows
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(63, 63, 70);
      let yPos = tableHeaderY + 10;
      
      filteredRevenue.forEach((item: any) => {
        doc.text(item.name || 'Mes', 20, yPos);
        
        if (revenueSource === 'membership') {
          doc.text(`$${item.membership.toLocaleString('es-CO')} COP`, 95, yPos);
          doc.setFont('Helvetica', 'bold');
          doc.setTextColor(24, 24, 27);
          doc.text(`$${item.revenue.toLocaleString('es-CO')} COP`, 165, yPos);
        } else if (revenueSource === 'store') {
          doc.text(`$${item.store.toLocaleString('es-CO')} COP`, 95, yPos);
          doc.setFont('Helvetica', 'bold');
          doc.setTextColor(24, 24, 27);
          doc.text(`$${item.revenue.toLocaleString('es-CO')} COP`, 165, yPos);
        } else {
          doc.text(`$${item.membership.toLocaleString('es-CO')} COP`, 65, yPos);
          doc.text(`$${item.store.toLocaleString('es-CO')} COP`, 115, yPos);
          doc.setFont('Helvetica', 'bold');
          doc.setTextColor(24, 24, 27);
          doc.text(`$${item.revenue.toLocaleString('es-CO')} COP`, 165, yPos);
        }
        
        doc.setFont('Helvetica', 'normal');
        doc.setTextColor(63, 63, 70);
        
        yPos += 7;
      });

      // Section 2: Logistics & Membership plans
      yPos += 8;
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(24, 24, 27);
      doc.text('2. PLANES DE SUSCRIPCIÓN Y LOGÍSTICA DE ENTRENAMIENTO', 15, yPos);
      doc.line(15, yPos + 3, 201, yPos + 3);
      yPos += 10;

      // Plan list header
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(113, 113, 122);
      doc.text('TIPO DE SUSCRIPCIÓN', 20, yPos);
      doc.text('CANTIDAD', 60, yPos);

      doc.text('ENFOQUE CARDIO/MUSCULAR', 110, yPos);
      doc.text('% SESIONES', 165, yPos);
      doc.line(20, yPos + 2, 196, yPos + 2);
      yPos += 8;

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(63, 63, 70);

      const leftItems = data.planDistribution || [];
      const rightItems = data.muscleGroupDistribution || [];
      const maxLen = Math.max(leftItems.length, rightItems.length);

      for (let i = 0; i < maxLen; i++) {
        if (leftItems[i]) {
          doc.text(`${leftItems[i].name}:`, 20, yPos);
          doc.setFont('Helvetica', 'bold');
          doc.text(`${leftItems[i].value} atletas`, 60, yPos);
          doc.setFont('Helvetica', 'normal');
        }
        if (rightItems[i]) {
          doc.text(`${rightItems[i].name}:`, 110, yPos);
          doc.setFont('Helvetica', 'bold');
          doc.text(`${rightItems[i].count}%`, 165, yPos);
          doc.setFont('Helvetica', 'normal');
        }
        yPos += 7;
      }

      // Footer accent
      doc.setFillColor(24, 24, 27);
      doc.rect(0, 262, 216, 18, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8);
      doc.setFont('Helvetica', 'normal');
      doc.text(`Este reporte es un reflejo inalterable del desempeño integrado de ${settings?.gym_name || 'Force Academy'}. Prohibida su copia.`, 15, 272);
      doc.text('Página 1 de 1', 185, 272);

      const fileBrandName = (settings?.gym_name || 'Force_Academy').trim().replace(/[^a-zA-Z0-9]/g, '_');
      doc.save(`${fileBrandName}_Inteligencia_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (e) {
      console.error('Pdf Generation Exception:', e);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-white">
        <div className="w-12 h-12 border-4 border-lime-400 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-zinc-500 font-medium italic text-sm">Espere mientras procesamos las métricas globales...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20">
      {/* Upper header action area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter">Centro de Inteligencia</h1>
          <p className="text-zinc-500 font-medium italic text-sm">Análisis detallado de crecimiento y rendimiento</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            id="reports-filter-toggle"
            onClick={() => setShowFilters(!showFilters)}
            className={`px-5 py-3 rounded-2xl flex items-center gap-2 font-bold text-xs uppercase tracking-widest transition-all border ${
              showFilters 
                ? 'bg-lime-400 text-black border-lime-400 font-black' 
                : 'bg-zinc-900 border-zinc-800 text-white hover:bg-zinc-800'
            }`}
          >
            <Filter className="w-4 h-4" />
            Filtros
            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-300 ${showFilters ? 'rotate-180' : ''}`} />
          </button>
          
          <button 
            id="reports-export-pdf"
            onClick={handleExportPDF}
            className="bg-zinc-900 border border-zinc-800 text-white hover:border-lime-400 hover:text-lime-350 transition-all font-black uppercase text-xs px-6 py-3.5 rounded-2xl flex items-center gap-2 shadow-xl"
          >
            <Download className="w-4 h-4 text-lime-400" />
            Exportar PDF
          </button>
        </div>
      </div>

      {/* Toggled Filters Panel Drawer */}
      <AnimatePresence>
        {showFilters && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden bg-zinc-900/80 backdrop-blur-md border border-zinc-800/80 rounded-[2rem] p-6 text-white"
          >
            <div className="text-xs text-zinc-400 uppercase tracking-widest font-black mb-4">Ajustar visualizaciones de datos:</div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Filter 1: Time Range */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500">Período Histórico</label>
                <div className="flex flex-col gap-1.5">
                  {[
                    { key: 'all', label: 'Últimos 6 meses' },
                    { key: '3months', label: 'Últimos 3 meses' },
                    { key: '1month', label: 'Este mes' }
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      onClick={() => setTimeRange(opt.key as any)}
                      className={`flex items-center justify-between text-left text-xs px-4 py-2.5 rounded-xl transition-all ${
                        timeRange === opt.key 
                          ? 'bg-lime-400/10 text-lime-400 border border-lime-400/20 font-bold' 
                          : 'bg-zinc-950/40 text-zinc-300 border border-transparent hover:bg-zinc-900'
                      }`}
                    >
                      {opt.label}
                      {timeRange === opt.key && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Filter 2: Revenue Source */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500">Fuente de Ingreso</label>
                <div className="flex flex-col gap-1.5">
                  {[
                    { key: 'all', label: 'Todo (Membresías + Barra)' },
                    { key: 'membership', label: 'Sólo Membresías' },
                    { key: 'store', label: 'Sólo Ventas de Barra' }
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      onClick={() => setRevenueSource(opt.key as any)}
                      className={`flex items-center justify-between text-left text-xs px-4 py-2.5 rounded-xl transition-all ${
                        revenueSource === opt.key 
                          ? 'bg-lime-400/10 text-lime-400 border border-lime-400/20 font-bold' 
                          : 'bg-zinc-950/40 text-zinc-300 border border-transparent hover:bg-zinc-900'
                      }`}
                    >
                      {opt.label}
                      {revenueSource === opt.key && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Filter 3: Payment formulation */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500">Forma de Pago (De Barra)</label>
                <div className="flex flex-col gap-1.5">
                  {[
                    { key: 'all', label: 'Cualquier forma' },
                    { key: 'cash', label: 'Sólo Efectivo' },
                    { key: 'transfer', label: 'Sólo Transferencia' }
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      onClick={() => setPaymentMethod(opt.key as any)}
                      className={`flex items-center justify-between text-left text-xs px-4 py-2.5 rounded-xl transition-all ${
                        paymentMethod === opt.key 
                          ? 'bg-lime-400/10 text-lime-400 border border-lime-400/20 font-bold' 
                          : 'bg-zinc-950/40 text-zinc-300 border border-transparent hover:bg-zinc-900'
                      }`}
                    >
                      {opt.label}
                      {paymentMethod === opt.key && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* User Growth Line Chart */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-zinc-900 border border-zinc-800 p-8 rounded-[3rem] space-y-6"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-blue-400/10 rounded-xl flex items-center justify-center text-blue-400">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-xl font-black text-white italic uppercase tracking-tight">Crecimiento de Atletas</h3>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={filteredUserGrowth}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                <XAxis dataKey="name" stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                   contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '16px' }}
                   itemStyle={{ color: '#60a5fa', fontWeight: 900, fontSize: '10px' }}
                />
                <Line type="monotone" dataKey="users" stroke="#60a5fa" strokeWidth={4} dot={{ r: 6, fill: '#60a5fa' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Revenue Bar Chart (Stacked Break-down showing BOTH memberships and store purchases individually) */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-zinc-900 border border-zinc-800 p-8 rounded-[3rem] space-y-6"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-lime-400/10 rounded-xl flex items-center justify-center text-lime-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="text-xl font-black text-white italic uppercase tracking-tight">Ingresos Mensuales</h3>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={filteredRevenue}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                <XAxis dataKey="name" stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                   contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '16px' }}
                   itemStyle={{ fontWeight: 900, fontSize: '10px' }}
                   formatter={(value: any, name: any) => [`$${Number(value).toLocaleString('es-CO')} COP`, name === 'membership' ? 'Membresías' : 'Ventas Barra']}
                />
                <Legend 
                  iconType="circle" 
                  wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} 
                  formatter={(value) => value === 'membership' ? 'Membresías' : 'Ventas Barra'}
                />
                <Bar dataKey="membership" name="membership" fill="#A3E635" stackId="a" radius={[0, 0, 0, 0]} />
                <Bar dataKey="store" name="store" fill="#60a5fa" stackId="a" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Plan Distribution Pie Chart */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-zinc-900 border border-zinc-800 p-8 rounded-[3rem] space-y-6"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-purple-400/10 rounded-xl flex items-center justify-center text-purple-400">
              <CreditCard className="w-5 h-5" />
            </div>
            <h3 className="text-xl font-black text-white italic uppercase tracking-tight">Tipo de Membresía</h3>
          </div>
          <div className="h-[300px] w-full flex items-center justify-center">
            {data.planDistribution && data.planDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.planDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {data.planDistribution.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                     contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '16px' }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center space-y-2">
                <p className="text-zinc-500 text-xs italic">Sin datos de membresías activas</p>
                <p className="text-[10px] text-zinc-600">Registre atletas con suscripción activa para ver esta métrica</p>
              </div>
            )}
          </div>
        </motion.div>

        {/* Exercises Distribution */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-zinc-900 border border-zinc-800 p-8 rounded-[3rem] space-y-6"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-orange-400/10 rounded-xl flex items-center justify-center text-orange-400">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="text-xl font-black text-white italic uppercase tracking-tight">Enfoque de Ejercicios</h3>
          </div>
          <div className="space-y-4">
            {data.muscleGroupDistribution && data.muscleGroupDistribution.length > 0 ? (
              data.muscleGroupDistribution.map((item: any, i: number) => (
                <div key={item.name} className="space-y-2">
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                    <span className="text-white">{item.name}</span>
                    <span className="text-lime-400">{item.count}%</span>
                  </div>
                  <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${item.count}%` }}
                      transition={{ duration: 1, delay: 0.5 + (i * 0.1) }}
                      className="h-full bg-lime-400"
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="py-12 text-center space-y-2">
                <p className="text-zinc-500 text-xs italic">Sin ejercicios en la biblioteca</p>
                <p className="text-[10px] text-zinc-600">Registre ejercicios en el catálogo general para habilitar la distribución</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
