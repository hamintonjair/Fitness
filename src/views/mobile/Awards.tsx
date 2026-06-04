import React, { useState, useEffect } from 'react';
import { Award, Zap, Target, Star, Trophy, Flame, TrendingUp, Scale, Ruler, ChevronRight, Plus, Calendar, Trash2, X, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { metricsService, BodyMetric } from '../../services/metricsService';
import { settingsService } from '../../services/settingsService';
import { routineService, WorkoutLog } from '../../services/routineService';

export function Awards() {
  const [metrics, setMetrics] = useState<BodyMetric[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'logros' | 'metricas'>('logros');
  const [settings, setSettings] = useState<any>(settingsService.getLocalSettings());

  // Form States for a new metric
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [weight, setWeight] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [chest, setChest] = useState('');
  const [waist, setWaist] = useState('');
  const [hips, setHips] = useState('');
  const [biceps, setBiceps] = useState('');
  const [thighs, setThighs] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // States for metric details modal
  const [selectedMetric, setSelectedMetric] = useState<BodyMetric | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    const isAnyModalOpen = isModalOpen || !!selectedMetric;
    const event = new CustomEvent('mobile-modal-state', {
      detail: { open: isAnyModalOpen }
    });
    window.dispatchEvent(event);
  }, [isModalOpen, selectedMetric]);

  useEffect(() => {
    async function init() {
      const s = await settingsService.getSettings();
      setSettings(s);
      loadData();
    }
    init();
  }, [activeTab]);

  async function loadData() {
    try {
      setLoading(true);
      const mData = await metricsService.getMetrics();
      setMetrics(mData || []);
      const wData = await routineService.getWorkoutHistory();
      setWorkouts(wData || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  // Experience and Level System Calculations
  const workoutsCount = workouts.length;
  const metricsCount = metrics.length;
  
  // Rebalanced XP system (100 XP per workout, 50 XP per metric log)
  const totalXp = (workoutsCount * 100) + (metricsCount * 50);

  // Progressive level thresholds (making it harder & more realistic to level up)
  // Level 1: 0 - 499 XP (needs 5 workouts or metrics to Level 2)
  // Level 2: 500 - 1199 XP (needs around 12 workouts / logs to Level 3)
  // Level 3: 1200 - 2199 XP (needs more than a month of consistent logging to Level 4)
  // Level 4: 2200 - 3499 XP
  // Level 5: 3500 - 4999 XP
  // Level 6: 5000 - 6999 XP
  // Level 7: 7000 - 9499 XP
  // Level 8: 9500 - 12499 XP
  // Level 9: 12500 - 15999 XP
  // Level 10+: 16000+ XP
  const levelThresholds = [0, 500, 1200, 2200, 3500, 5000, 7000, 9500, 12500, 16000];
  
  let level = 1;
  for (let i = levelThresholds.length - 1; i >= 0; i--) {
    if (totalXp >= levelThresholds[i]) {
      level = i + 1;
      break;
    }
  }

  const currentLevelMinXp = levelThresholds[level - 1];
  const nextLevelMinXp = levelThresholds[level] || (currentLevelMinXp + 4000);
  const currentLevelXp = totalXp - currentLevelMinXp;
  const xpNeededForNextLevel = nextLevelMinXp - currentLevelMinXp;
  const progressPercentage = Math.min(100, Math.round((currentLevelXp / xpNeededForNextLevel) * 100));

  let levelTitle = 'Atleta Principiante';
  if (level >= 10) levelTitle = 'Leyenda del Gym';
  else if (level >= 7) levelTitle = 'Atleta de Élite';
  else if (level >= 5) levelTitle = 'Guerrero del Fitness';
  else if (level >= 3) levelTitle = 'Atleta Amateur';
  else if (level === 2) levelTitle = 'Iniciando el Camino';

  const achievements = [
    { id: 1, name: 'Primer Entrenamiento', icon: Zap, unlocked: workoutsCount >= 1, color: 'text-white', bg: workoutsCount >= 1 ? 'bg-emerald-500' : 'bg-zinc-800' },
    { id: 2, name: 'Racha Activa (3+)', icon: Flame, unlocked: workoutsCount >= 3, color: workoutsCount >= 3 ? 'text-orange-400' : 'text-zinc-600', bg: workoutsCount >= 3 ? 'bg-orange-400/10' : 'bg-zinc-800' },
    { id: 3, name: 'Guerrero de Hierro', icon: Trophy, unlocked: workoutsCount >= 10, color: workoutsCount >= 10 ? 'text-yellow-400' : 'text-zinc-600', bg: workoutsCount >= 10 ? 'bg-yellow-400/10' : 'bg-zinc-800' },
    { id: 4, name: 'Maestro de la Rutina', icon: Target, unlocked: metricsCount >= 3, color: metricsCount >= 3 ? 'text-blue-400' : 'text-zinc-600', bg: metricsCount >= 3 ? 'bg-blue-400/10' : 'bg-zinc-800' },
    { id: 5, name: 'Súper Atleta', icon: Star, unlocked: workoutsCount >= 15, color: workoutsCount >= 15 ? 'text-purple-400' : 'text-zinc-600', bg: workoutsCount >= 15 ? 'bg-purple-400/10' : 'bg-zinc-800' },
    { id: 6, name: 'Constancia Pura', icon: TrendingUp, unlocked: workoutsCount >= 5, color: workoutsCount >= 5 ? 'text-emerald-400' : 'text-zinc-600', bg: workoutsCount >= 5 ? 'bg-emerald-400/10' : 'bg-zinc-800' },
  ];

  const latestMetric = metrics[0] || null;
  const currentWeight = latestMetric?.weight_kg ? `${latestMetric.weight_kg} kg` : '--';
  const currentBodyFat = latestMetric?.body_fat_percentage ? `${latestMetric.body_fat_percentage} %` : '--';

  async function handleAddMetric(e: React.FormEvent) {
    e.preventDefault();
    if (!weight) return;
    try {
      setIsSaving(true);
      await metricsService.addMetric({
        weight_kg: parseFloat(weight) || null,
        body_fat_percentage: bodyFat ? parseFloat(bodyFat) : null,
        chest_cm: chest ? parseFloat(chest) : null,
        waist_cm: waist ? parseFloat(waist) : null,
        hips_cm: hips ? parseFloat(hips) : null,
        biceps_cm: biceps ? parseFloat(biceps) : null,
        thighs_cm: thighs ? parseFloat(thighs) : null,
        recorded_at: new Date().toISOString()
      });
      // Reset inputs
      setWeight('');
      setBodyFat('');
      setChest('');
      setWaist('');
      setHips('');
      setBiceps('');
      setThighs('');
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteMetric(id: string) {
    try {
      await metricsService.deleteMetric(id);
      setSelectedMetric(null);
      setShowDeleteConfirm(false);
      loadData();
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="p-6 space-y-8 pb-32">
      <div className="space-y-4">
        <h1 className="text-4xl font-black italic uppercase tracking-tighter">Tu Progreso</h1>
        
        {/* Info Banner explaining what this is about */}
        <div className="bg-zinc-900/40 border border-white/5 p-5 rounded-3xl flex gap-4 items-start relative overflow-hidden">
          <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
            <Info className="w-5 h-5 text-zinc-400" />
          </div>
          <div className="space-y-1">
            <h4 className="text-xs font-black uppercase tracking-wider text-zinc-300">¿De qué se trata?</h4>
            <p className="text-[11px] font-semibold text-zinc-400 leading-relaxed">
              Monitorea tu evolución física real. Los entrenamientos completados otorgan <span className="font-extrabold text-white">100 XP</span> y cada registro métrico corporal te suma <span className="font-extrabold text-white">50 XP</span>. Toda la información se guarda de forma segura en la tabla <span className="font-mono text-zinc-300">body_metrics</span>. Si no sabes tus perímetros en centímetros (como pecho o cintura), puedes registrar <span className="font-extrabold text-white">únicamente tu Peso</span> y el sistema lo registrará limpiamente sin requerir centímetros. Subir de nivel ahora sigue una curva progresiva realista.
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex bg-zinc-900 shadow-xl p-1 rounded-2xl border border-zinc-800">
          <button
            onClick={() => setActiveTab('logros')}
            className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer ${
              activeTab === 'logros' ? 'bg-zinc-800' : 'text-zinc-500'
            }`}
            style={activeTab === 'logros' ? { color: settings?.primary_color || '#6366f1' } : {}}
          >
            Logros
          </button>
          <button
            onClick={() => setActiveTab('metricas')}
            className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer ${
              activeTab === 'metricas' ? 'bg-zinc-800' : 'text-zinc-500'
            }`}
            style={activeTab === 'metricas' ? { color: settings?.primary_color || '#6366f1' } : {}}
          >
            Métricas
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'logros' ? (
          <motion.div
            key="logros"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-8"
          >
            {/* Level Card */}
            <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[2.5rem] space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Nivel Actual</span>
                  <p className="text-2xl font-black italic text-white uppercase">{levelTitle}</p>
                </div>
                <div className="w-16 h-16 bg-zinc-800 border border-zinc-700 rounded-3xl flex items-center justify-center">
                  <Award className="w-8 h-8" style={{ color: settings?.primary_color || '#6366f1' }} />
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                  <span className="text-zinc-500">Exp: {currentLevelXp} / {xpNeededForNextLevel}</span>
                  <span style={{ color: settings?.primary_color || '#6366f1' }}>Nivel {level}</span>
                </div>
                <div className="h-4 bg-zinc-800 rounded-full overflow-hidden p-1">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPercentage}%` }}
                    className="h-full rounded-full"
                    style={{ 
                      backgroundColor: settings?.primary_color || '#6366f1',
                      boxShadow: `0 0 15px ${(settings?.primary_color || '#6366f1')}80`
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Achievements Grid */}
            <div className="grid grid-cols-2 gap-4">
              {achievements.map((ach) => (
                <div
                  key={ach.id}
                  className={`p-6 rounded-[2rem] border transition-all ${
                    ach.unlocked 
                      ? 'bg-zinc-900 border-zinc-800 shadow-lg' 
                      : 'bg-zinc-900/30 border-zinc-800/50 grayscale opacity-50'
                  }`}
                >
                  <div className={`w-12 h-12 ${ach.bg} rounded-2xl flex items-center justify-center mb-4`}>
                    <ach.icon className={`w-6 h-6 ${ach.color}`} />
                  </div>
                  <h4 className="text-sm font-bold text-white uppercase tracking-tight leading-tight">{ach.name}</h4>
                  <p className="text-[9px] font-bold uppercase tracking-widest mt-2"
                     style={{ color: ach.unlocked ? (settings?.primary_color || '#6366f1') : '#52525b' }}>
                    {ach.unlocked ? 'Desbloqueado' : 'Bloqueado'}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="metricas"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            {/* New Metric Button */}
            <button 
              onClick={() => setIsModalOpen(true)}
              className="w-full text-black py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 shadow-xl active:scale-95 transition-all cursor-pointer"
              style={{ 
                backgroundColor: settings?.primary_color || '#6366f1',
                boxShadow: `0 10px 20px ${(settings?.primary_color || '#6366f1')}4D`
              }}
            >
              <Plus className="w-4 h-4" />
              Nueva Medición
            </button>

            {/* Stats Summary from Latest Registry */}
            <div className="grid grid-cols-2 gap-4">
               <div className="bg-zinc-900 p-5 rounded-3xl border border-zinc-800 space-y-1">
                  <span className="text-[8px] font-black uppercase text-zinc-500 tracking-widest">Peso Actual</span>
                  <p className="text-xl font-bold italic">{currentWeight}</p>
               </div>
               <div className="bg-zinc-900 p-5 rounded-3xl border border-zinc-800 space-y-1">
                  <span className="text-[8px] font-black uppercase text-zinc-500 tracking-widest">Body Fat</span>
                  <p className="text-xl font-bold italic">{currentBodyFat}</p>
               </div>
            </div>

            {/* History List */}
            <div className="space-y-4 pt-4">
               <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-600 ml-2">Historial Reciente</h3>
               {metrics.length === 0 ? (
                 <div className="bg-zinc-900/50 border border-zinc-800 border-dashed rounded-3xl p-12 text-center space-y-4">
                   <Ruler className="w-10 h-10 text-zinc-800 mx-auto" />
                   <p className="text-zinc-600 font-bold uppercase text-[10px] tracking-widest leading-relaxed">No hay mediciones registradas aún.</p>
                 </div>
               ) : (
                 metrics.map((m) => (
                   <div 
                     key={m.id} 
                     onClick={() => {
                       setSelectedMetric(m);
                       setShowDeleteConfirm(false);
                     }}
                     className="bg-zinc-900 border border-zinc-800 p-6 rounded-[2rem] flex items-center justify-between group active:scale-98 transition-all cursor-pointer hover:border-zinc-700"
                   >
                      <div className="flex items-center gap-4">
                         <div className="w-12 h-12 bg-zinc-950 rounded-xl flex items-center justify-center border border-zinc-800"
                              style={{ color: settings?.primary_color || '#6366f1' }}>
                            <Scale className="w-5 h-5" />
                         </div>
                         <div>
                            <p className="text-white font-bold">{m.weight_kg} kg</p>
                            <p className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mt-1">
                               {new Date(m.recorded_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                            </p>
                         </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-zinc-700 group-hover:text-white transition-colors" />
                   </div>
                 ))
               )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Metric Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-black/95 backdrop-blur-xl overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-[#151520] border border-white/5 rounded-[2.5rem] p-6 relative overflow-hidden shadow-2xl space-y-6 text-left"
            >
              {/* Close button */}
              <button 
                onClick={() => setIsModalOpen(false)}
                className="absolute top-5 right-5 w-10 h-10 bg-zinc-900 border border-white/5 rounded-full flex items-center justify-center text-zinc-500 hover:text-white cursor-pointer active:scale-95 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-2">
                <span className="text-[9px] font-black uppercase tracking-[0.2em]" style={{ color: settings?.primary_color || '#6366f1' }}>Registrar Progreso</span>
                <h3 className="text-2xl font-black uppercase italic tracking-tight text-white leading-none font-sans">Nueva Medición</h3>
                <p className="text-[10px] text-zinc-400 font-semibold leading-relaxed pt-1">
                  💡 <span className="font-extrabold text-zinc-300">¿No tienes tus medidas en centímetros?</span> ¡No te preocupes! Solo ingresa tu <span className="font-extrabold text-white">Peso</span>. Los centímetros son opcionales y el sistema registrará de forma limpia únicamente los campos ingresados.
                </p>
              </div>

              <form onSubmit={handleAddMetric} className="space-y-4">
                <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                  {/* Weight */}
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 block mb-1">Peso (kg) <span className="text-red-500 font-extrabold">* Obligatorio</span></label>
                    <input 
                      type="number" 
                      step="0.1" 
                      required
                      placeholder="e.g. 78.5"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm text-white font-semibold focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                  </div>

                  {/* Body Fat */}
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500 block mb-1">Grasa Corporal (%) <span className="text-zinc-600 font-extrabold">(Opcional)</span></label>
                    <input 
                      type="number" 
                      step="0.1"
                      placeholder="e.g. 14.5"
                      value={bodyFat}
                      onChange={(e) => setBodyFat(e.target.value)}
                      className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm text-white font-semibold focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                  </div>

                  {/* Chest */}
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500 block mb-1">Pecho (cm) <span className="text-zinc-600 font-extrabold">(Opcional)</span></label>
                    <input 
                      type="number" 
                      step="0.1"
                      placeholder="e.g. 102"
                      value={chest}
                      onChange={(e) => setChest(e.target.value)}
                      className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm text-white font-semibold focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                  </div>

                  {/* Waist */}
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500 block mb-1 font-semibold">Cintura (cm) <span className="text-zinc-600 font-extrabold">(Opcional)</span></label>
                    <input 
                      type="number" 
                      step="0.1"
                      placeholder="e.g. 84"
                      value={waist}
                      onChange={(e) => setWaist(e.target.value)}
                      className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm text-white font-semibold focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                  </div>

                  {/* Hips */}
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500 block mb-1">Cadera (cm) <span className="text-zinc-600 font-extrabold">(Opcional)</span></label>
                    <input 
                      type="number" 
                      step="0.1"
                      placeholder="e.g. 96"
                      value={hips}
                      onChange={(e) => setHips(e.target.value)}
                      className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm text-white font-semibold focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                  </div>

                  {/* Biceps */}
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500 block mb-1">Bíceps (cm) <span className="text-zinc-600 font-extrabold">(Opcional)</span></label>
                    <input 
                      type="number" 
                      step="0.1"
                      placeholder="e.g. 38"
                      value={biceps}
                      onChange={(e) => setBiceps(e.target.value)}
                      className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm text-white font-semibold focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                  </div>

                  {/* Thighs */}
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-500 block mb-1 font-semibold">Muslos (cm) <span className="text-zinc-600 font-extrabold">(Opcional)</span></label>
                    <input 
                      type="number" 
                      step="0.1"
                      placeholder="e.g. 58"
                      value={thighs}
                      onChange={(e) => setThighs(e.target.value)}
                      className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-4 py-3 text-sm text-white font-semibold focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="pt-4 flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 bg-zinc-900 border border-white/5 text-zinc-400 hover:text-white font-black py-4 rounded-3xl text-[10px] uppercase tracking-widest transition-colors cursor-pointer"
                  >
                    Salir
                  </button>
                  <button 
                    type="submit"
                    disabled={isSaving}
                    className="flex-1 text-black font-black py-4 rounded-3xl text-[10px] uppercase tracking-widest transition-all cursor-pointer disabled:opacity-50"
                    style={{ backgroundColor: settings?.primary_color || '#6366f1' }}
                  >
                    {isSaving ? 'Guardando...' : 'Completar'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Metric Detail & Action Modal */}
      <AnimatePresence>
        {selectedMetric && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-black/95 backdrop-blur-xl">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-[#151520] border border-white/5 rounded-[2.5rem] p-6 relative overflow-hidden shadow-2xl space-y-6 text-left"
            >
              {/* Close Button */}
              <button 
                onClick={() => setSelectedMetric(null)}
                className="absolute top-5 right-5 w-10 h-10 bg-zinc-900 border border-white/5 rounded-full flex items-center justify-center text-zinc-500 hover:text-white cursor-pointer active:scale-95 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-4">
                {/* Header info */}
                <div className="space-y-1">
                  <span className="text-[9px] font-black uppercase tracking-[0.25em]" style={{ color: settings?.primary_color || '#6366f1' }}>
                    {new Date(selectedMetric.recorded_at).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </span>
                  <h3 className="text-2xl font-black uppercase tracking-tight text-white italic">
                    {selectedMetric.weight_kg} <span className="text-lg">kg</span>
                  </h3>
                </div>

                {/* Sub specifications from selected metric */}
                <div className="bg-zinc-950/45 border border-white/5 rounded-2xl p-5 space-y-4">
                  <p className="text-zinc-500 text-[9px] font-black uppercase tracking-widest">Dimensiones Corporales</p>
                  <div className="grid grid-cols-2 gap-4 text-xs font-semibold">
                    <div>
                      <p className="text-zinc-500 text-[8px] uppercase tracking-wider">Masa Grasa</p>
                      <p className="text-white font-black uppercase mt-0.5">{selectedMetric.body_fat_percentage ? `${selectedMetric.body_fat_percentage}%` : 'No medido'}</p>
                    </div>
                    <div>
                      <p className="text-zinc-500 text-[8px] uppercase tracking-wider">Pecho</p>
                      <p className="text-white font-black uppercase mt-0.5">{selectedMetric.chest_cm ? `${selectedMetric.chest_cm} cm` : 'No medido'}</p>
                    </div>
                    <div>
                      <p className="text-zinc-500 text-[8px] uppercase tracking-wider">Cintura</p>
                      <p className="text-white font-black uppercase mt-0.5">{selectedMetric.waist_cm ? `${selectedMetric.waist_cm} cm` : 'No medido'}</p>
                    </div>
                    <div>
                      <p className="text-zinc-500 text-[8px] uppercase tracking-wider">Cadera</p>
                      <p className="text-white font-black uppercase mt-0.5">{selectedMetric.hips_cm ? `${selectedMetric.hips_cm} cm` : 'No medido'}</p>
                    </div>
                    <div>
                      <p className="text-zinc-500 text-[8px] uppercase tracking-wider">Bíceps</p>
                      <p className="text-white font-black uppercase mt-0.5">{selectedMetric.biceps_cm ? `${selectedMetric.biceps_cm} cm` : 'No medido'}</p>
                    </div>
                    <div>
                      <p className="text-zinc-500 text-[8px] uppercase tracking-wider">Muslos</p>
                      <p className="text-white font-black uppercase mt-0.5">{selectedMetric.thighs_cm ? `${selectedMetric.thighs_cm} cm` : 'No medido'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons with Sandbox-Safe Custom Toggle Confirm */}
              {showDeleteConfirm ? (
                <div className="bg-red-500/5 border border-red-500/10 p-5 rounded-2xl space-y-4">
                  <div className="text-center space-y-1">
                    <p className="text-red-400 text-xs font-black uppercase italic tracking-wider">¿Estás completamente seguro?</p>
                    <p className="text-[10px] uppercase font-bold tracking-widest text-zinc-500">Esta acción no se puede deshacer.</p>
                  </div>
                  <div className="flex gap-3">
                    <button 
                      type="button"
                      onClick={() => handleDeleteMetric(selectedMetric.id)}
                      className="flex-1 bg-red-600 hover:bg-red-700 font-black py-3.5 rounded-2xl text-[9px] uppercase tracking-widest text-white transition-all cursor-pointer text-center"
                    >
                      Sí, Eliminar
                    </button>
                    <button 
                      type="button"
                      onClick={() => setShowDeleteConfirm(false)}
                      className="flex-1 bg-zinc-900 border border-white/5 text-zinc-400 hover:text-white font-black py-3.5 rounded-2xl text-[9px] uppercase tracking-widest transition-all cursor-pointer text-center"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-4 pt-2">
                  <button 
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="flex-1 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 font-black py-4 rounded-3xl text-[10px] uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Eliminar
                  </button>
                  <button 
                    type="button"
                    onClick={() => setSelectedMetric(null)}
                    className="flex-1 bg-zinc-900 border border-white/5 text-zinc-400 hover:text-white font-black py-4 rounded-3xl text-[10px] uppercase tracking-widest transition-colors cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
