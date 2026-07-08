import React, { useEffect, useState } from 'react';
import { ShoppingBag, Search, Tag, ChevronRight, Package, Coffee, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { adminService } from '../../services/adminService';
import { settingsService } from '../../services/settingsService';
import { useAuthStore } from '../../store/useAuthStore';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  unit_name?: string;
  weight_lb?: number;
  scoops_per_lb?: number;
  supplement_type?: string;
  presentation_preset?: string;
}

interface CartItem extends Product {
  quantity: number;
}

export function MobileStore() {
  const { profile } = useAuthStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<any>(settingsService.getLocalSettings());
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    loadData();
    
    const onSettingsChanged = (e: any) => setSettings(e.detail);
    window.addEventListener('app-settings-changed', onSettingsChanged);
    return () => window.removeEventListener('app-settings-changed', onSettingsChanged);
  }, []);

  async function loadData() {
    try {
      const [prodData, settData] = await Promise.all([
        adminService.getProducts(),
        settingsService.getSettings()
      ]);
      setProducts(prodData || []);
      setSettings(settData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }

  const categories = ['Todos', ...Array.from(new Set(products.map(p => p.category)))];

  const filteredProducts = products.filter(p => {
    const matchesCategory = selectedCategory === 'Todos' || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         p.description?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  if (settings && settings.show_store_to_athletes === false) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-8 text-center text-zinc-500 font-bold uppercase text-[10px] tracking-widest leading-relaxed">
        La tienda no está disponible en este momento.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white p-6 pb-24">
      {/* Header */}
      <div className="space-y-6 pt-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black italic uppercase tracking-tighter" style={{ color: settings?.primary_color || '#6366f1' }}>Catálogo Flex</h1>
            <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mt-1">Bebidas y Suplementación</p>
          </div>
          <div className="w-12 h-12 bg-zinc-900 border border-white/5 rounded-2xl flex items-center justify-center">
             <ShoppingBag className="w-5 h-5 text-zinc-500" />
          </div>
        </div>

        {/* Search */}
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 transition-colors" 
                  style={{ color: searchTerm ? settings?.primary_color || '#6366f1' : undefined }} />
          <input 
            type="text"
            placeholder="Buscar suplementos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-zinc-900/50 border border-zinc-800 rounded-2xl pl-12 pr-6 py-4 text-sm focus:outline-none transition-all font-bold"
            style={{ 
              borderColor: searchTerm ? settings?.primary_color || '#6366f1' : undefined,
              boxShadow: searchTerm ? `0 0 20px ${settings?.primary_color || '#6366f1'}1A` : undefined
            }}
          />
        </div>

        {/* Categories */}
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar px-1">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap border ${
                selectedCategory === cat 
                  ? 'text-white' 
                  : 'bg-zinc-900 text-zinc-500 border-zinc-800'
              }`}
              style={selectedCategory === cat ? {
                backgroundColor: settings?.primary_color || '#6366f1',
                borderColor: settings?.primary_color || '#6366f1',
                boxShadow: `0 10px 20px ${settings?.primary_color || '#6366f1'}4D`
              } : {}}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      <div className="mt-8 space-y-4">
        {loading ? (
          <div className="grid grid-cols-2 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="bg-zinc-900 h-48 rounded-[2rem] animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
            <Package className="w-12 h-12 text-zinc-800" />
            <p className="text-zinc-600 font-black uppercase text-[10px] tracking-widest">No hay stock disponible</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filteredProducts.map((p, idx) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                onClick={() => setSelectedProduct(p)}
                className={`bg-[#151520] border rounded-[2.5rem] p-5 flex flex-col justify-between space-y-4 relative overflow-hidden group transition-all shadow-xl cursor-pointer ${
                  p.stock === 0 ? 'border-zinc-800 opacity-50 grayscale hover:border-zinc-700/50' : 'border-white/5 hover:border-white/10 active:scale-[0.98]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[7px] font-black uppercase tracking-widest bg-zinc-950 px-2 py-1 rounded-full border"
                          style={{ color: settings?.primary_color || '#6366f1', borderColor: `${settings?.primary_color || '#6366f1'}1A` }}>
                      {p.category}
                    </span>
                    <span className={`text-[7px] font-black uppercase px-2 py-1 rounded-full ${
                      p.stock === 0 ? 'bg-zinc-800 text-zinc-600' : 'bg-green-500/10 text-green-400 border border-green-500/10'
                    }`}>
                      {p.stock === 0 ? 'Agotado' : 'Disponible'}
                    </span>
                  </div>

                  <div className="space-y-1 px-1">
                    <h3 className="text-[13px] font-black uppercase tracking-tight text-white leading-tight line-clamp-2 italic">{p.name}</h3>
                    <p className="text-zinc-500 text-[9px] font-bold uppercase tracking-widest leading-relaxed line-clamp-2">{p.description}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-white/5">
                  <span className="text-sm font-mono font-black" style={{ color: settings?.primary_color || '#6366f1' }}>${p.price.toLocaleString()}</span>
                  <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500 group-hover:text-white transition-colors">
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Featured Banner */}
      {!loading && products.length > 0 && (
        <div className="mt-12 border rounded-[2.5rem] p-8 space-y-4 relative overflow-hidden"
             style={{ backgroundColor: `${settings?.primary_color || '#6366f1'}1A`, borderColor: `${settings?.primary_color || '#6366f1'}33` }}>
           <div className="flex items-center gap-2">
             <Sparkles className="w-5 h-5" style={{ color: settings?.primary_color || '#6366f1' }} />
             <span className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: `${settings?.primary_color || '#6366f1'}99` }}>Info importante</span>
           </div>
           <h2 className="text-2xl font-black italic uppercase text-white leading-none">Pedir en<br />recepción</h2>
           <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest leading-relaxed">Para adquirir estos productos consulta con nuestro personal técnico.</p>
           <div className="absolute -right-8 -bottom-8 w-32 h-32 opacity-10">
              <Package className="w-full h-full rotate-12" />
           </div>
        </div>
      )}

      {/* Product Details Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/95 backdrop-blur-xl">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-[#151520] border border-white/5 rounded-[2.5rem] p-6 relative overflow-hidden shadow-2xl space-y-6 text-left"
            >
              {/* Close Button */}
              <button 
                onClick={() => setSelectedProduct(null)}
                className="absolute top-5 right-5 w-10 h-10 bg-zinc-900 border border-white/5 rounded-full flex items-center justify-center text-zinc-500 hover:text-white cursor-pointer active:scale-95 transition-all"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-4">
                {/* Category Pill & Stock */}
                <div className="flex items-center gap-3 pt-2">
                  <span 
                    className="text-[9px] font-black uppercase tracking-widest bg-zinc-950 px-3 py-1.5 rounded-full border"
                    style={{ color: settings?.primary_color || '#6366f1', borderColor: `${settings?.primary_color || '#6366f1'}1A` }}
                  >
                    {selectedProduct.category}
                  </span>
                  <span className={`text-[9px] font-black uppercase px-3 py-1.5 rounded-full ${
                    selectedProduct.stock === 0 ? 'bg-zinc-800 text-zinc-600' : 'bg-green-500/10 text-green-400 border border-green-500/10'
                  }`}>
                    {selectedProduct.stock === 0 ? 'Agotado' : `${selectedProduct.stock} Disponibles`}
                  </span>
                </div>

                {/* Price & Name */}
                <div className="space-y-2">
                  <span className="text-3xl font-mono font-black" style={{ color: settings?.primary_color || '#6366f1' }}>
                    ${selectedProduct.price.toLocaleString()}
                  </span>
                  <h3 className="text-2xl font-black uppercase tracking-tight text-white italic leading-tight">
                    {selectedProduct.name}
                  </h3>
                </div>

                {/* Detailed Description */}
                <div className="bg-zinc-950/45 border border-white/5 rounded-2xl p-4">
                  <p className="text-zinc-500 text-[9px] font-black uppercase tracking-widest leading-normal mb-1">
                    Descripción
                  </p>
                  <p className="text-zinc-200 text-xs font-semibold leading-relaxed">
                    {selectedProduct.description || 'Sin descripción disponible.'}
                  </p>
                </div>

                {/* Specific Supplement Specs */}
                {(selectedProduct.supplement_type || selectedProduct.weight_lb || selectedProduct.scoops_per_lb || selectedProduct.unit_name || selectedProduct.presentation_preset) && (
                  <div className="bg-zinc-950/20 border border-white/5 rounded-2xl p-4 space-y-3">
                    <p className="text-zinc-500 text-[9px] font-black uppercase tracking-[0.2em]">Especificaciones</p>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      {selectedProduct.supplement_type && (
                        <div>
                          <p className="text-zinc-500 font-bold uppercase text-[8px] tracking-wider">Tipo</p>
                          <p className="text-zinc-200 font-black uppercase italic mt-0.5">{selectedProduct.supplement_type}</p>
                        </div>
                      )}
                      {selectedProduct.presentation_preset && (
                        <div>
                          <p className="text-zinc-500 font-bold uppercase text-[8px] tracking-wider">Presentación</p>
                          <p className="text-zinc-200 font-black uppercase italic mt-0.5">
                            {selectedProduct.presentation_preset === 'custom_g' ? 'Manual (Gramos)' :
                             selectedProduct.presentation_preset === 'custom_lb' ? 'Manual (Libras)' :
                             selectedProduct.presentation_preset === 'custom' ? 'Manual' :
                             selectedProduct.presentation_preset}
                          </p>
                        </div>
                      )}
                      {selectedProduct.weight_lb && (
                        <div>
                          <p className="text-zinc-500 font-bold uppercase text-[8px] tracking-wider">Peso</p>
                          <p className="text-zinc-200 font-black uppercase italic mt-0.5">
                            {selectedProduct.weight_lb} {selectedProduct.presentation_preset === 'custom_g' ? 'g' : 'lb'}
                          </p>
                        </div>
                      )}
                      {selectedProduct.scoops_per_lb && (
                        <div>
                          <p className="text-zinc-500 font-bold uppercase text-[8px] tracking-wider">Servicios/Lb</p>
                          <p className="text-zinc-200 font-black uppercase italic mt-0.5">{selectedProduct.scoops_per_lb} scoops</p>
                        </div>
                      )}
                      {selectedProduct.unit_name && (
                        <div>
                          <p className="text-zinc-500 font-bold uppercase text-[8px] tracking-wider">Unidad</p>
                          <p className="text-zinc-200 font-black uppercase italic mt-0.5">{selectedProduct.unit_name}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Purchase Prompt */}
              <div className="pt-2">
                <button 
                  onClick={() => setSelectedProduct(null)}
                  className="w-full bg-zinc-900 border border-white/5 text-zinc-400 hover:text-white font-black py-4 rounded-3xl text-[10px] uppercase tracking-widest transition-all cursor-pointer text-center"
                >
                  Cerrar Detalles
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
