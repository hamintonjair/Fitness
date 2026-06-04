import React, { useState, useEffect } from 'react';
import { nutritionService, Supplement, NutritionTip, HealthyFood, MealLog } from '../../services/nutritionService';
import { useAuthStore } from '../../store/useAuthStore';
import { metricsService } from '../../services/metricsService';
import { settingsService } from '../../services/settingsService';
import { Apple, Info, Check, X, Shield, Plus, ChevronRight, Zap, Droplets, PieChart, Sparkles, Heart, Trash2, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const ICON_MAP: Record<string, any> = {
  PieChart,
  Droplets,
  Zap
};

export function Nutrition() {
  const { profile } = useAuthStore();
  const [supplements, setSupplements] = useState<Supplement[]>([]);
  const [foods, setFoods] = useState<HealthyFood[]>([]);
  const [tips, setTips] = useState<NutritionTip[]>([]);
  const [dailyLogs, setDailyLogs] = useState<MealLog[]>([]);
  const [selectedSupplement, setSelectedSupplement] = useState<Supplement | null>(null);
  const [selectedFood, setSelectedFood] = useState<HealthyFood | null>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>(settingsService.getLocalSettings());
  const [lastWeight, setLastWeight] = useState(70);

  useEffect(() => {
    const isAnyModalOpen = !!selectedFood || !!selectedSupplement;
    const event = new CustomEvent('mobile-modal-state', {
      detail: { open: isAnyModalOpen }
    });
    window.dispatchEvent(event);
  }, [selectedFood, selectedSupplement]);

  useEffect(() => {
    const data = nutritionService.getSupplements();
    const foodData = nutritionService.getHealthyFoods();
    const healthyTips = nutritionService.getHealthyTips();
    const logs = nutritionService.getDailyLogs();
    
    setSupplements(data);
    setFoods(foodData);
    setTips(healthyTips);
    setDailyLogs(logs);

    metricsService.getMetrics().then(m => {
      if (m.length > 0 && m[0].weight_kg) setLastWeight(m[0].weight_kg);
    });

    setLoading(false);
  }, []);

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    e.currentTarget.src = "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&q=80";
  };

  const handleAddMeal = (food: HealthyFood) => {
    const newLog = nutritionService.addMeal({
      name: food.name,
      ...food.macros
    });
    setDailyLogs([...dailyLogs, newLog]);
    setSelectedFood(null);
  };

  const handleRemoveMeal = (id: string) => {
    nutritionService.deleteMeal(id);
    setDailyLogs(dailyLogs.filter(m => m.id !== id));
  };

  const totals = dailyLogs.reduce((acc, curr) => ({
    calories: acc.calories + curr.calories,
    protein: acc.protein + curr.protein,
    carbs: acc.carbs + curr.carbs,
    fats: acc.fats + curr.fats
  }), { calories: 0, protein: 0, carbs: 0, fats: 0 });

  const goals = nutritionService.calculateMacros(
    lastWeight,
    profile?.height_cm || 170,
    profile?.age || 25,
    profile?.gender || 'male',
    profile?.activity_level || 'moderate'
  );

  return (
    <div className="min-h-screen bg-black pb-32">
      {/* Header */}
      <div className="p-8 pt-12 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-lime-400 rounded-2xl flex items-center justify-center rotate-3 shadow-[0_0_30px_rgba(163,230,53,0.3)]">
            <Apple className="w-6 h-6 text-black" />
          </div>
          <div>
            <h1 className="text-4xl font-black italic uppercase tracking-tighter text-white">
              {profile?.full_name ? `Hola, ${profile.full_name.split(' ')[0]}` : 'Nutrición'}
            </h1>
            <p className="text-zinc-500 text-[10px] font-black uppercase tracking-[0.2em]">Guía y Registro Diario</p>
          </div>
        </div>

        {/* Daily Stats Summary */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-[2.5rem] p-6 space-y-6">
           <div className="flex justify-between items-end">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Calorías Hoy</p>
                <h3 className="text-3xl font-black text-white italic">{totals.calories} <span className="text-xs text-zinc-600 not-italic">/ {goals.calories} KCAL</span></h3>
              </div>
              <div className="text-right">
                 <p className="text-[10px] font-black uppercase tracking-widest text-lime-400">{Math.round((totals.calories / goals.calories) * 100)}%</p>
                 <div className="w-32 h-1.5 bg-zinc-800 rounded-full mt-2 overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (totals.calories / goals.calories) * 100)}%` }}
                      className="h-full bg-lime-400"
                    />
                 </div>
              </div>
           </div>

           <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Prot', current: totals.protein, target: goals.protein, color: 'bg-emerald-400' },
                { label: 'Carb', current: totals.carbs, target: goals.carbs, color: 'bg-amber-400' },
                { label: 'Gras', current: totals.fats, target: goals.fats, color: 'bg-rose-400' }
              ].map((m, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between items-center px-1">
                    <span className="text-[8px] font-black uppercase text-zinc-500">{m.label}</span>
                    <span className="text-[8px] font-bold text-white">{m.current}g</span>
                  </div>
                  <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (m.current / m.target) * 100)}%` }}
                      className={`h-full ${m.color}`}
                    />
                  </div>
                </div>
              ))}
           </div>
        </div>
      </div>

      <div className="px-6 space-y-12">
        {/* Healthy Foods Section */}
        <section className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-500" />
              <h2 className="text-lg font-black italic uppercase tracking-tight text-white">Alimentos Saludables</h2>
            </div>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar snap-x">
            {foods.map((food, idx) => (
              <motion.button
                key={food.id || `food-${idx}`}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedFood(food)}
                className="flex-shrink-0 w-64 bg-zinc-900 border border-zinc-800 rounded-[2.5rem] overflow-hidden snap-center group"
              >
                <div className="h-40 overflow-hidden relative">
                  <img 
                    src={food.image_url} 
                    alt={food.name} 
                    onError={handleImageError}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-transparent to-transparent" />
                </div>
                <div className="p-6 pt-2 space-y-2 text-left">
                   <span className="text-[8px] font-black uppercase tracking-widest text-emerald-500">{food.category}</span>
                   <h3 className="text-lg font-black italic uppercase text-white truncate">{food.name}</h3>
                   <p className="text-[10px] text-zinc-500 line-clamp-2 leading-relaxed">{food.description}</p>
                </div>
              </motion.button>
            ))}
          </div>
        </section>

        {/* Tips Section */}
        <section className="space-y-6">
          <div className="flex items-center gap-2 px-2">
            <Sparkles className="w-4 h-4 text-lime-400" />
            <h2 className="text-lg font-black italic uppercase tracking-tight text-white">Tips Diarios</h2>
          </div>
          
          <div className="grid grid-cols-1 gap-4">
            {tips.map((tip, idx) => {
              const IconComp = ICON_MAP[tip.icon] || Info;
              return (
                <div 
                  key={tip.id || `tip-${idx}`}
                  className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-[2.5rem] flex gap-5 items-start"
                >
                  <div className="w-12 h-12 rounded-2xl bg-zinc-800 flex items-center justify-center flex-shrink-0">
                    <IconComp className="w-6 h-6 text-lime-400" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-black italic uppercase text-sm text-white">{tip.title}</h3>
                    <p className="text-zinc-500 text-xs leading-relaxed">{tip.content}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Supplements Grid */}
        <section className="space-y-6">
          <div className="flex items-center gap-2 px-2">
            <Shield className="w-4 h-4 text-lime-400" />
            <h2 className="text-lg font-black italic uppercase tracking-tight text-white">Suplementación</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {supplements.map((item, idx) => (
              <motion.button
                key={item.id || `supp-${idx}`}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedSupplement(item)}
                className="group relative bg-zinc-900 border border-zinc-800 rounded-[2.5rem] overflow-hidden flex flex-col items-start aspect-[4/5]"
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent z-10 opacity-60" />
                <img 
                  src={item.image_url} 
                  alt={item.name}
                  onError={handleImageError}
                  className="absolute inset-0 w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 scale-110 group-hover:scale-100"
                />
                <div className="relative z-20 mt-auto p-6 w-full text-left">
                  <span className="text-[8px] font-black uppercase tracking-widest text-lime-400 mb-1 block">{item.category}</span>
                  <h3 className="text-sm font-black italic uppercase tracking-tight text-white leading-tight">{item.name}</h3>
                </div>
              </motion.button>
            ))}
          </div>
        </section>
      </div>

      {/* Food Detail Modal */}
      <AnimatePresence>
        {selectedFood && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/95 backdrop-blur-md" onClick={() => setSelectedFood(null)} />
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} className="relative bg-[#0A0A0F] border-t border-white/10 w-full max-w-lg rounded-t-[3rem] p-8 pb-12 overflow-y-auto max-h-[90vh] custom-scrollbar">
              <div className="space-y-8">
                <div className="h-64 rounded-[2.5rem] overflow-hidden border border-white/5 relative">
                  <img src={selectedFood.image_url} alt={selectedFood.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0F] to-transparent" />
                </div>
                
                <div className="space-y-4">
                  <span className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500">{selectedFood.category}</span>
                  <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white">{selectedFood.name}</h2>
                  <p className="text-zinc-400 text-sm leading-relaxed">{selectedFood.description}</p>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: 'Prot', val: selectedFood.macros.protein, color: 'text-emerald-400' },
                    { label: 'Carb', val: selectedFood.macros.carbs, color: 'text-amber-400' },
                    { label: 'Gras', val: selectedFood.macros.fats, color: 'text-rose-400' },
                    { label: 'Kcal', val: selectedFood.macros.calories, color: 'text-white' }
                  ].map((m, i) => (
                    <div key={i} className="bg-white/5 border border-white/5 p-3 rounded-2xl text-center">
                      <p className="text-[8px] font-black uppercase text-zinc-500 mb-1">{m.label}</p>
                      <p className={`text-xs font-black italic ${m.color}`}>{m.val}</p>
                    </div>
                  ))}
                </div>

                {selectedFood.preparation && (
                  <div className="space-y-3">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 flex items-center gap-2">
                      <Zap className="w-3 h-3 text-amber-500" /> Preparación
                    </h3>
                    <div className="p-5 bg-zinc-950 rounded-[2rem] border border-white/5">
                      <p className="text-xs text-zinc-400 leading-relaxed italic">"{selectedFood.preparation}"</p>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Principales Propiedades</h3>
                  <div className="grid grid-cols-1 gap-2">
                    {selectedFood.benefits.map((b, i) => (
                      <div key={i} className="flex items-center gap-3 p-4 bg-white/5 rounded-2xl border border-white/5">
                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wide">{b}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/5 flex flex-col gap-4">
                  <button 
                    onClick={() => handleAddMeal(selectedFood)}
                    className="w-full bg-lime-400 text-black p-6 rounded-[2.5rem] font-black uppercase tracking-widest text-xs shadow-xl shadow-lime-400/20 active:scale-95 transition-all"
                  >
                    Registrar Consumo
                  </button>
                  <button 
                    onClick={() => setSelectedFood(null)} 
                    className="w-full bg-white/5 text-zinc-500 p-4 rounded-[2rem] font-black uppercase tracking-widest text-[10px]"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* History Modal */}
      <AnimatePresence>
        {dailyLogs.length > 0 && (
          <section className="px-6 mt-8 space-y-4">
             <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-zinc-500" />
                  <h2 className="text-lg font-black italic uppercase tracking-tight text-white">Registro de Hoy</h2>
                </div>
                <span className="text-[10px] font-black text-zinc-500 uppercase">{dailyLogs.length} Comidas</span>
             </div>

             <div className="space-y-2">
                {dailyLogs.map((log, idx) => (
                  <div key={log.id || `log-${idx}`} className="bg-zinc-900/30 border border-zinc-800 p-4 rounded-2xl flex items-center justify-between group">
                    <div>
                      <h4 className="text-sm font-bold text-white uppercase italic">{log.name}</h4>
                      <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">
                        {log.calories} KCAL • {log.protein}g PROT • {new Date(log.timestamp).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <button 
                      onClick={() => handleRemoveMeal(log.id)}
                      className="p-2 text-zinc-700 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
             </div>
          </section>
        )}
      </AnimatePresence>

      {/* Supplement Detail Modal */}
      <AnimatePresence>
        {selectedSupplement && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/95 backdrop-blur-md"
              onClick={() => setSelectedSupplement(null)}
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="relative bg-[#0A0A0F] border-t border-white/10 w-full max-w-lg rounded-t-[3rem] p-8 pb-12 max-h-[85vh] overflow-y-auto custom-scrollbar"
            >
              <div className="space-y-8">
                <div className="w-40 h-40 rounded-[2.5rem] overflow-hidden border border-white/10 mx-auto">
                  <img src={selectedSupplement.image_url} alt={selectedSupplement.name} className="w-full h-full object-cover" />
                </div>
                
                <div className="text-center space-y-2">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-lime-400">{selectedSupplement.category}</span>
                  <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white">{selectedSupplement.name}</h2>
                </div>

                <p className="text-center text-zinc-400 text-sm leading-relaxed px-4">{selectedSupplement.description}</p>

                <div className="space-y-8">
                  <div className="space-y-4">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 text-center">Beneficios Clave</h3>
                    <div className="grid grid-cols-1 gap-2">
                       {selectedSupplement.benefits.map((b, i) => (
                         <div key={i} className="flex items-center gap-3 p-4 bg-lime-400/5 border border-lime-400/10 rounded-2xl">
                           <Check className="w-4 h-4 text-lime-400" />
                           <span className="text-xs font-bold text-zinc-300 uppercase tracking-tight">{b}</span>
                         </div>
                       ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 flex items-center gap-2">
                      <Zap className="w-3 h-3 text-lime-400" /> Modo de Consumo
                    </h3>
                    <div className="p-5 bg-zinc-950 rounded-[2rem] border border-white/5">
                      <p className="text-xs text-lime-400 leading-relaxed italic font-bold">"{selectedSupplement.usage}"</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500/50 flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Ventajas
                      </h3>
                      <div className="space-y-2 pl-3">
                        {selectedSupplement.advantages.map((a, i) => (
                          <p key={i} className="text-[9px] text-zinc-500 font-bold uppercase leading-tight">• {a}</p>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-red-500/50 flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500" /> Desventajas
                      </h3>
                      <div className="space-y-2 pl-3">
                        {selectedSupplement.disadvantages.map((d, i) => (
                          <p key={i} className="text-[9px] text-zinc-500 font-bold uppercase leading-tight">• {d}</p>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => setSelectedSupplement(null)}
                  className="w-full bg-white text-black p-6 rounded-[2.5rem] font-black uppercase tracking-widest text-[10px]"
                >
                  Entendido
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

