import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Bell, 
  Shield, 
  Palette, 
  Database, 
  Save, 
  Globe, 
  Smartphone, 
  RefreshCcw, 
  AlertTriangle, 
  ShieldAlert,
  Download, 
  Check, 
  Trash2, 
  FileText, 
  Eye, 
  Sliders, 
  Users,
  Building,
  Key,
  MessageSquare,
  Lock,
  Moon,
  Volume2,
  Upload,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { settingsService, SystemSettings, DEFAULT_SETTINGS } from '../../services/settingsService';
import { routineService } from '../../services/routineService';
import { metricsService } from '../../services/metricsService';
import { adminService } from '../../services/adminService';
import { supabase } from '../../lib/supabase';
import { useToastStore } from '../../store/useToastStore';

type SettingsTab = 'general' | 'appearance' | 'notifications' | 'security' | 'mobile' | 'advanced';

export function Settings() {
  const toast = useToastStore((s) => s.show);
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [config, setConfig] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [showConfirmReset, setShowConfirmReset] = useState<boolean>(false);
  const [resettingStats, setResettingStats] = useState<boolean>(false);

  // Drag and drop states for file uploads
  const [dragActiveLogo, setDragActiveLogo] = useState(false);
  const [dragActiveBanner, setDragActiveBanner] = useState(false);

  const handleDrag = (e: React.DragEvent, type: 'logo' | 'banner') => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      if (type === 'logo') setDragActiveLogo(true);
      else setDragActiveBanner(true);
    } else if (e.type === 'dragleave') {
      if (type === 'logo') setDragActiveLogo(false);
      else setDragActiveBanner(false);
    }
  };

  const handleDrop = (e: React.DragEvent, type: 'logo' | 'banner') => {
    e.preventDefault();
    e.stopPropagation();
    if (type === 'logo') setDragActiveLogo(false);
    else setDragActiveBanner(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      processImageFile(file, type);
    }
  };

  const resizeAndCompressImage = (
    base64Str: string,
    type: 'logo' | 'banner',
    callback: (resizedBase64: string) => void
  ) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      let width = img.width;
      let height = img.height;
      
      const maxWidth = type === 'logo' ? 400 : 1600;
      const maxHeight = type === 'logo' ? 400 : 900;
      
      if (width > maxWidth || height > maxHeight) {
        if (width / height > maxWidth / maxHeight) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        // Convert to highly optimized, lightweight JPEG
        const outputBase64 = canvas.toDataURL('image/jpeg', 0.82);
        callback(outputBase64);
      } else {
        callback(base64Str);
      }
    };
    img.onerror = () => {
      callback(base64Str);
    };
  };

  const processImageFile = (file: File, type: 'logo' | 'banner') => {
    if (!file.type.startsWith('image/')) {
      triggerToast('Por favor sube únicamente archivos de tipo imagen (.png, .jpg, .jpeg, .webp)', 'error');
      return;
    }
    
    const limit = type === 'logo' ? 1.5 * 1024 * 1024 : 3 * 1024 * 1024; // 1.5MB logo, 3MB banner
    if (file.size > limit) {
      triggerToast(`La imagen supera el límite recomendado de ${type === 'logo' ? '1.5MB' : '3MB'}. Se comprimirá automáticamente para el dispositivo.`, 'warning');
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const rawBase64 = reader.result as string;
      resizeAndCompressImage(rawBase64, type, (optimizedBase64) => {
        setConfig(prev => ({
          ...prev,
          [type === 'logo' ? 'logo_url' : 'banner_url']: optimizedBase64
        }));
        triggerToast(`¡${type === 'logo' ? 'Logotipo' : 'Banner'} cargado y optimizado con éxito! Guarda para confirmar.`, 'success');
      });
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'banner') => {
    const file = e.target.files?.[0];
    if (file) {
      processImageFile(file, type);
    }
  };

  // Load configuration on mount
  useEffect(() => {
    async function loadConfig() {
      setLoading(true);
      try {
        const data = await settingsService.getSettings();
        setConfig(data);
      } catch (error) {
        triggerToast('Error al cargar la configuración. Usando valores predeterminados', 'error');
      } finally {
        setLoading(false);
      }
    }
    loadConfig();
  }, []);

  const triggerToast = (message: string, type: 'success' | 'error' | 'warning' = 'success') => {
    toast(message, type);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await settingsService.saveSettings(config);
      setConfig(saved);
      triggerToast('¡Configuración guardada y sincronizada exitosamente!', 'success');
    } catch (e) {
      triggerToast('Error al registrar cambios en base de datos', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetStats = async () => {
    setResettingStats(true);
    try {
      const ok = await settingsService.resetStatistics();
      if (ok) {
        triggerToast('Historial y estadísticas de entrenamientos vaciados con éxito', 'success');
      } else {
        triggerToast('No se pudieron eliminar todos los registros. Verifique permisos.', 'warning');
      }
    } catch (e: any) {
      triggerToast(e.message || 'Error de ejecución en base de datos', 'error');
    } finally {
      setResettingStats(false);
      setShowConfirmReset(false);
    }
  };

  const [exportingSystem, setExportingSystem] = useState(false);
  const handleExportSystem = async () => {
    setExportingSystem(true);
    try {
      // Fetch all core data in parallel for a truly comprehensive snapshot
      const [
        profiles, 
        subs, 
        payments, 
        products, 
        sales, 
        settings,
        routines,
        exercises,
        workouts,
        metrics
      ] = await Promise.all([
        adminService.getAllProfiles(),
        adminService.getSubscriptions(),
        adminService.getPayments(),
        adminService.getProducts(),
        adminService.getSales(),
        settingsService.getSettings(),
        routineService.getRoutines(),
        routineService.getExercises(),
        supabase.from('workouts').select('*'), // Directly fetch history
        metricsService.getMetrics()
      ]);

      const snapshot = {
        timestamp: new Date().toISOString(),
        version: '1.3.0',
        gym_name: settings.gym_name || 'GYM',
        data: {
          profiles,
          subscriptions: subs,
          payments,
          products,
          sales,
          system_config: settings,
          routines,
          exercises,
          workouts_history: (workouts as any).data || [],
          body_metrics: metrics
        }
      };

      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `SISTEMA_INTEGRAL_BACKUP_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      triggerToast('Respaldo integral (Snapshot Total) generado correctamente', 'success');

      // Update the last backup timestamp in the system configuration
      const updatedConfig = { ...config, last_backup_at: new Date().toISOString() };
      setConfig(updatedConfig);
      await settingsService.saveSettings(updatedConfig);
    } catch (error) {
      console.error(error);
      triggerToast('Error al compilar snapshot del sistema', 'error');
    } finally {
      setExportingSystem(false);
    }
  };

  const handleExportAthletes = async () => {
    try {
      const clients = await adminService.getAllProfiles();
      const exportData = clients.filter(c => c.role === 'user');
      
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `atletas_export_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      triggerToast('Base de datos de atletas exportada en JSON', 'success');
    } catch (error) {
      triggerToast('Error al exportar registros de clientes', 'error');
    }
  };

  const toggleHomeWidget = (widget: string) => {
    const list = [...config.enabled_home_widgets];
    if (list.includes(widget)) {
      setConfig({
        ...config,
        enabled_home_widgets: list.filter(w => w !== widget)
      });
    } else {
      setConfig({
        ...config,
        enabled_home_widgets: [...list, widget]
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center gap-4">
        <RefreshCcw className="w-8 h-8 text-lime-400 animate-spin" />
        <p className="text-zinc-500 text-xs italic font-bold tracking-widest uppercase">Cargando configuración...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24">
      {/* Header with Save Button to ensure visibility in all views / screen sizes */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-zinc-950/40 pb-6 border-b border-zinc-850/60">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black text-white italic uppercase tracking-tighter">Configuración del Sistema</h1>
          <p className="text-zinc-500 font-medium italic text-xs sm:text-sm">Personaliza el comportamiento, seguridad, marca e integraciones del gimnasio</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={saving}
          className="bg-lime-400 text-black font-black uppercase text-[10px] sm:text-[11px] tracking-wider px-6 sm:px-8 py-3.5 rounded-xl flex items-center justify-center gap-2.5 hover:bg-lime-500 transition-all shadow-xl shadow-lime-400/10 active:scale-95 disabled:opacity-50 shrink-0 self-start sm:self-auto"
        >
          {saving ? (
            <RefreshCcw key="settings-save-icon-loading" className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Save key="settings-save-icon-idle" className="w-3.5 h-3.5" />
          )}
          <span key={saving ? "settings-save-txt-loading" : "settings-save-txt-idle"} translate="no" className="notranslate">
            {saving ? 'Guardando...' : 'Guardar Cambios'}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Navigation Sidebar for Settings - High Contrast Layout */}
        <div className="space-y-2 lg:col-span-1">
          {[
            { id: 'general', icon: Globe, label: 'General', desc: 'Gimnasio & Moneda' },
            { id: 'appearance', icon: Palette, label: 'Apariencia', desc: 'Branding & Diseño' },
            { id: 'notifications', icon: Bell, label: 'Notificaciones', desc: 'Alertas Internas' },
            { id: 'security', icon: Shield, label: 'Seguridad', desc: 'Accesos & Registro' },
            { id: 'mobile', icon: Smartphone, label: 'App Móvil', desc: 'Módulos Atletas' },
            { id: 'advanced', icon: Database, label: 'Avanzado', desc: 'Limpieza & DB' },
          ].map((item) => {
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as SettingsTab)}
                className={`w-full flex items-center justify-between p-5 rounded-2xl border text-left transition-all group ${
                  isSelected 
                    ? 'bg-lime-400 border-lime-400 text-black shadow-lg shadow-lime-400/10' 
                    : 'bg-zinc-900/40 border-zinc-850 hover:border-zinc-700 text-zinc-400 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-4">
                  <item.icon className={`w-5 h-5 ${isSelected ? 'text-black' : 'text-zinc-500 group-hover:text-lime-400'}`} />
                  <div>
                    <p className={`font-black uppercase text-[10px] tracking-wider ${isSelected ? 'text-black' : 'text-zinc-200'}`}>
                      {item.label}
                    </p>
                    <p className={`text-[9px] font-semibold italic mt-0.5 ${isSelected ? 'text-zinc-900/75' : 'text-zinc-500'}`}>
                      {item.desc}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Content Area - 3 Column Layout */}
        <div className="lg:col-span-3 space-y-6">
          <AnimatePresence mode="wait">
            <motion.div 
              key={activeTab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="bg-zinc-900 border border-zinc-800 rounded-[2.5rem] p-8 md:p-10 space-y-8 relative overflow-hidden"
            >
              {/* Decorative Subtle Icon in Background */}
              <div className="absolute right-[-20px] bottom-[-20px] text-zinc-800/10 pointer-events-none">
                {activeTab === 'general' && <Globe className="w-48 h-48" />}
                {activeTab === 'appearance' && <Palette className="w-48 h-48" />}
                {activeTab === 'notifications' && <Bell className="w-48 h-48" />}
                {activeTab === 'security' && <Shield className="w-48 h-48" />}
                {activeTab === 'mobile' && <Smartphone className="w-48 h-48" />}
                {activeTab === 'advanced' && <Database className="w-48 h-48" />}
              </div>

              {/* 1. GENERAL TAB */}
              {activeTab === 'general' && (
                <div className="space-y-8 relative z-10">
                  <div className="border-b border-zinc-800 pb-5">
                    <h3 className="text-xl font-black text-white italic uppercase tracking-tight flex items-center gap-3">
                      <Globe className="w-5 h-5 text-lime-400" />
                      Ajustes Generales del Centro
                    </h3>
                    <p className="text-zinc-500 text-xs mt-1 italic">Establece el nombre oficial de tu gimnasio, información fiscal, de contacto y finanzas.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Nombre Comercial de Gimnasio</label>
                      <input 
                        type="text" 
                        value={config.gym_name}
                        onChange={(e) => setConfig({...config, gym_name: e.target.value.toUpperCase()})}
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-5 py-4 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-sm"
                        placeholder="E.G. MONSTER GYM"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Documento Identidad / RUT / NIT</label>
                      <input 
                        type="text" 
                        value={config.tax_id}
                        onChange={(e) => setConfig({...config, tax_id: e.target.value})}
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-5 py-4 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-sm"
                        placeholder="E.G. NIT 901.123.456-1"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Dirección Física</label>
                      <input 
                        type="text" 
                        value={config.address}
                        onChange={(e) => setConfig({...config, address: e.target.value})}
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-5 py-4 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-sm"
                        placeholder="Calle 100 #20-30"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Moneda Local del Sistema</label>
                      <select 
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-5 py-4 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-sm appearance-none"
                        value={config.currency}
                        onChange={(e) => setConfig({...config, currency: e.target.value})}
                      >
                        <option value="COP">Peso Colombiano (COP)</option>
                        <option value="USD">Dólar Estadounidense (USD)</option>
                        <option value="EUR">Euro (EUR)</option>
                        <option value="MXN">Peso Mexicano (MXN)</option>
                        <option value="CLP">Peso Chileno (CLP)</option>
                        <option value="PEN">Sol Peruano (PEN)</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Teléfono de Soporte</label>
                      <input 
                        type="text" 
                        value={config.contact_phone}
                        onChange={(e) => setConfig({...config, contact_phone: e.target.value})}
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-5 py-4 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-sm"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Correo Electrónico de Consultas</label>
                      <input 
                        type="email" 
                        value={config.contact_email}
                        onChange={(e) => setConfig({...config, contact_email: e.target.value})}
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-5 py-4 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-sm"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Período de Prueba Atletas (Días)</label>
                      <input 
                        type="number" 
                        value={config.trial_days}
                        onChange={(e) => setConfig({...config, trial_days: Math.max(0, parseInt(e.target.value) || 0)})}
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-5 py-4 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 2. APPEARANCE TAB */}
              {activeTab === 'appearance' && (
                <div className="space-y-8 relative z-10">
                  <div className="border-b border-zinc-800 pb-5">
                    <h3 className="text-xl font-black text-white italic uppercase tracking-tight flex items-center gap-3">
                      <Palette className="w-5 h-5 text-lime-400" />
                      Apariencia y Marca de la Aplicación
                    </h3>
                    <p className="text-zinc-500 text-xs mt-1 italic">Establece logotipos, slogans de bienvenida y los colores del portal del cliente.</p>
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Mensaje de Motivación de Bienvenida</label>
                      <input 
                        type="text" 
                        value={config.welcome_message}
                        onChange={(e) => setConfig({...config, welcome_message: e.target.value})}
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-5 py-4 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-sm"
                        placeholder="Slogan que aparece arriba en el móvil"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Logotipo Principal - Arrastrar y Soltar / Click para subir */}
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Logotipo Principal de la Empresa (PNG / JPG)</label>
                        <div 
                          onDragEnter={(e) => handleDrag(e, 'logo')}
                          onDragOver={(e) => handleDrag(e, 'logo')}
                          onDragLeave={(e) => handleDrag(e, 'logo')}
                          onDrop={(e) => handleDrop(e, 'logo')}
                          className={`relative border-2 border-dashed rounded-2xl p-6 transition-all flex flex-col items-center justify-center select-none cursor-pointer group ${
                            dragActiveLogo 
                              ? 'border-lime-400 bg-lime-400/5' 
                              : config.logo_url 
                              ? 'border-zinc-800 bg-zinc-950' 
                              : 'border-zinc-800 hover:border-zinc-700 bg-zinc-950'
                          }`}
                        >
                          <input 
                            type="file" 
                            id="logo-upload-input"
                            accept="image/*"
                            onChange={(e) => handleFileChange(e, 'logo')}
                            className="hidden" 
                          />
                          
                          {config.logo_url ? (
                            <div className="flex flex-col items-center gap-4 w-full">
                              <div className="p-3 bg-black/60 rounded-xl max-h-24 flex items-center justify-center max-w-full relative">
                                <img 
                                  src={config.logo_url} 
                                  alt="Preview Logo" 
                                  className="h-14 max-w-full object-contain filter drop-shadow" 
                                  onError={(e) => (e.currentTarget.style.display = 'none')}
                                  referrerPolicy="no-referrer"
                                />
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setConfig({...config, logo_url: ''});
                                    triggerToast('Logotipo removido temporalmente.', 'warning');
                                  }}
                                  className="absolute -top-2 -right-2 bg-red-600 hover:bg-red-700 text-white p-1.5 rounded-full shadow-lg transition-transform hover:scale-110"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <label 
                                htmlFor="logo-upload-input"
                                className="text-[9px] font-black uppercase tracking-widest text-zinc-400 hover:text-white underline cursor-pointer"
                              >
                                Reemplazar Imagen de Logo
                              </label>
                            </div>
                          ) : (
                            <label htmlFor="logo-upload-input" className="flex flex-col items-center gap-2 cursor-pointer w-full text-center py-4">
                              <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-zinc-500 group-hover:text-lime-400 group-hover:bg-zinc-850 transition-colors">
                                <Upload className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="text-xs text-zinc-200 font-bold">Arrastra o haz clic para importar logo</p>
                                <p className="text-[9px] text-zinc-550 mt-1">Formato ideal cuadrado o apaisado plano (Máx 1.5MB)</p>
                              </div>
                            </label>
                          )}
                        </div>
                      </div>

                      {/* Imagen de Banner / Fondo de Pantalla */}
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Banner Principal / Fondo en Portal (Widescreen)</label>
                        <div 
                          onDragEnter={(e) => handleDrag(e, 'banner')}
                          onDragOver={(e) => handleDrag(e, 'banner')}
                          onDragLeave={(e) => handleDrag(e, 'banner')}
                          onDrop={(e) => handleDrop(e, 'banner')}
                          className={`relative border-2 border-dashed rounded-2xl p-6 transition-all flex flex-col items-center justify-center select-none cursor-pointer group ${
                            dragActiveBanner 
                              ? 'border-lime-400 bg-lime-400/5' 
                              : config.banner_url 
                              ? 'border-zinc-800 bg-zinc-950' 
                              : 'border-zinc-800 hover:border-zinc-700 bg-zinc-950'
                          }`}
                        >
                          <input 
                            type="file" 
                            id="banner-upload-input"
                            accept="image/*"
                            onChange={(e) => handleFileChange(e, 'banner')}
                            className="hidden" 
                          />
                          
                          {config.banner_url ? (
                            <div className="flex flex-col items-center gap-4 w-full">
                              <div className="w-full bg-black/60 rounded-xl p-1 max-h-24 overflow-hidden relative border border-zinc-800">
                                <img 
                                  src={config.banner_url} 
                                  alt="Preview Banner" 
                                  className="h-20 w-full object-cover rounded-lg filter brightness-90 shadow-inner" 
                                  onError={(e) => (e.currentTarget.style.display = 'none')}
                                  referrerPolicy="no-referrer"
                                />
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setConfig({...config, banner_url: ''});
                                    triggerToast('Imagen de fondo removida', 'warning');
                                  }}
                                  className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white p-1.5 rounded-full shadow-lg transition-transform hover:scale-110"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <label 
                                htmlFor="banner-upload-input"
                                className="text-[9px] font-black uppercase tracking-widest text-zinc-400 hover:text-white underline cursor-pointer"
                              >
                                Reemplazar Imagen de Banner
                              </label>
                            </div>
                          ) : (
                            <label htmlFor="banner-upload-input" className="flex flex-col items-center gap-2 cursor-pointer w-full text-center py-4">
                              <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-zinc-500 group-hover:text-lime-400 group-hover:bg-zinc-850 transition-colors">
                                <Upload className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="text-xs text-zinc-200 font-bold">Arrastra o haz clic para importar banner</p>
                                <p className="text-[9px] text-zinc-550 mt-1">Formato apaisado panorámico de alta resolución (Máx 3MB)</p>
                              </div>
                            </label>
                          )}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Color de Marca Institucional (Accent)</label>
                        <div className="grid grid-cols-5 gap-2 pt-1">
                          {[
                            { value: 'lime', name: 'Lima', hex: 'bg-lime-400 text-black', hexVal: '#A3E635' },
                            { value: 'emerald', name: 'Esmeralda', hex: 'bg-emerald-500 text-white', hexVal: '#10B981' },
                            { value: 'gold', name: 'Oro', hex: 'bg-amber-400 text-black', hexVal: '#FBBF24' },
                            { value: 'cyan', name: 'Cian', hex: 'bg-sky-400 text-black', hexVal: '#22D3EE' },
                            { value: 'slate', name: 'Gris Plata', hex: 'bg-zinc-400 text-black', hexVal: '#94A3B8' },
                          ].map((c) => (
                            <button
                              key={c.value}
                              type="button"
                              onClick={() => setConfig({...config, accent_color: c.value, primary_color: c.hexVal})}
                              className={`py-3.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all duration-200 ${c.hex} ${
                                config.accent_color === c.value 
                                  ? 'ring-4 ring-offset-4 ring-offset-zinc-900 ring-white/20 scale-105' 
                                  : 'opacity-50 hover:opacity-90'
                              }`}
                            >
                              {c.name}
                            </button>
                          ))}
                        </div>
                        
                        <div className="flex items-center gap-4 bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                          <div className="w-10 h-10 rounded-lg overflow-hidden border border-white/10 shrink-0">
                            <input 
                              type="color" 
                              value={config.primary_color || '#A3E635'}
                              onChange={(e) => setConfig({...config, primary_color: e.target.value.toUpperCase(), accent_color: 'custom'})}
                              className="w-[150%] h-[150%] -translate-x-[15%] -translate-y-[15%] cursor-pointer"
                            />
                          </div>
                          <div className="flex-1">
                            <p className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Color Hexadecimal Personalizado</p>
                            <input 
                              type="text"
                              value={config.primary_color}
                              onChange={(e) => setConfig({...config, primary_color: e.target.value.toUpperCase(), accent_color: 'custom'})}
                              className="bg-transparent text-white font-bold text-xs uppercase outline-none w-full"
                              placeholder="#000000"
                            />
                          </div>
                        </div>
                      </div>

                      {/* ESTILO DE FONDO DE PANTALLA */}
                      <div className="space-y-4 pt-4 border-t border-zinc-800/60 mt-4">
                        <div>
                          <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Efecto / Estilo de Fondo (Portal & App)</label>
                          <p className="text-[11px] text-zinc-400 mt-0.5 ml-1">Selecciona la atmósfera visual que tendrá toda la interfaz del sistema.</p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          {[
                            { value: 'pure_black', name: 'Negro Profundo', desc: 'Negro OLED sobrio', preview: 'bg-black border-zinc-800' },
                            { value: 'coal_vignette', name: 'Carbono Atenuado', desc: 'Grafito con viñeta', preview: 'bg-gradient-to-r from-zinc-800 to-black border-zinc-700' },
                            { value: 'brand_glow', name: 'Resplandor Marca', desc: 'Aura con color primario', preview: 'bg-gradient-to-br from-lime-900/50 to-black border-lime-500/40' },
                            { value: 'brand_aurora', name: 'Aurora Vibrante', desc: 'Brillos cruzados', preview: 'bg-gradient-to-r from-lime-900/40 via-emerald-950 to-black border-lime-400/40' },
                            { value: 'ocean_deep', name: 'Océano Nocturno', desc: 'Azul marino & cian', preview: 'bg-gradient-to-br from-blue-900/60 via-slate-950 to-cyan-950 border-cyan-500/40' },
                            { value: 'cyber_violet', name: 'Neón Cyberpunk', desc: 'Violeta neón & púrpura', preview: 'bg-gradient-to-br from-purple-900/60 via-zinc-950 to-fuchsia-950 border-purple-500/40' },
                            { value: 'amber_sunset', name: 'Puesta de Sol', desc: 'Cálido ámbar & bronce', preview: 'bg-gradient-to-br from-amber-900/60 via-zinc-950 to-orange-950 border-amber-500/40' },
                            { value: 'bio_emerald', name: 'Esmeralda Bio', desc: 'Verde fresco & menta', preview: 'bg-gradient-to-br from-emerald-900/60 via-zinc-950 to-teal-950 border-emerald-500/40' },
                            { value: 'slate_clean', name: 'Gris Grafito Clean', desc: 'Gris moderno elegante', preview: 'bg-gradient-to-br from-slate-800 to-slate-950 border-slate-600' },
                          ].map((themeOpt) => (
                            <button
                              key={themeOpt.value}
                              type="button"
                              onClick={() => setConfig({...config, background_style: themeOpt.value})}
                              className={`p-3.5 rounded-2xl text-left border transition-all flex flex-col justify-between h-24 relative overflow-hidden group cursor-pointer ${
                                config.background_style === themeOpt.value
                                  ? 'bg-zinc-800/90 border-lime-400 ring-2 ring-lime-400/30'
                                  : 'bg-zinc-950/60 border-zinc-800 hover:bg-zinc-900/80 hover:border-zinc-700'
                              }`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span className="text-[11px] font-black uppercase tracking-wider text-white">
                                  {themeOpt.name}
                                </span>
                                <div className={`w-4 h-4 rounded-full border ${themeOpt.preview} shadow-sm shrink-0`} />
                              </div>
                              <span className="text-[9px] text-zinc-400 mt-1 leading-snug">
                                {themeOpt.desc}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3 pt-6">
                        <div className="flex items-center justify-between p-4 bg-zinc-950 rounded-xl border border-zinc-850">
                          <div>
                            <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2">
                              <Eye className="w-3.5 h-3.5 text-lime-400" />
                              Estadísticas Públicas
                            </span>
                            <p className="text-[10px] text-zinc-500 mt-0.5">Atletas pueden ver el resumen/gráfico general en la app móvil.</p>
                          </div>
                          <button 
                            type="button"
                            onClick={() => setConfig({...config, show_statistics_public: !config.show_statistics_public})}
                            className={`w-12 h-6.5 rounded-full transition-all relative ${config.show_statistics_public ? 'bg-lime-400' : 'bg-zinc-800'}`}
                          >
                            <div className={`absolute top-0.5 left-0.5 w-5.5 h-5.5 bg-black rounded-full transition-transform ${config.show_statistics_public ? 'translate-x-5.5' : 'translate-x-0'}`} />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-3 pt-2">
                        <div className="flex items-center justify-between p-4 bg-zinc-950 rounded-xl border border-zinc-850">
                          <div>
                            <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2">
                              <Sliders className="w-3.5 h-3.5 text-lime-400" />
                              Modo de Visualización Compacto
                            </span>
                            <p className="text-[10px] text-zinc-500 mt-0.5">Usa márgenes reducidos para ver más clientes y datos en pantalla.</p>
                          </div>
                          <button 
                            type="button"
                            onClick={() => setConfig({...config, compact_mode: !config.compact_mode})}
                            className={`w-12 h-6.5 rounded-full transition-all relative ${config.compact_mode ? 'bg-lime-400' : 'bg-zinc-800'}`}
                          >
                            <div className={`absolute top-0.5 left-0.5 w-5.5 h-5.5 bg-black rounded-full transition-transform ${config.compact_mode ? 'translate-x-5.5' : 'translate-x-0'}`} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. NOTIFICATIONS TAB */}
              {activeTab === 'notifications' && (
                <div className="space-y-8 relative z-10">
                  <div className="border-b border-zinc-800 pb-5">
                    <h3 className="text-xl font-black text-white italic uppercase tracking-tight flex items-center gap-3">
                      <Bell className="w-5 h-5 text-lime-400" />
                      Alertas y Notificaciones Internas
                    </h3>
                    <p className="text-zinc-500 text-xs mt-1 italic">Configura los avisos automáticos que verán los atletas dentro de la aplicación móvil.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3 p-4 bg-zinc-950 rounded-xl border border-zinc-850 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-black uppercase tracking-wider text-white">Alertas Visuales en App</span>
                        <p className="text-[10px] text-zinc-500">Mostrar banners de vencimiento y avisos en el celular.</p>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setConfig({...config, enable_in_app_notifications: !config.enable_in_app_notifications})}
                        className={`w-12 h-6.5 rounded-full transition-all relative ${config.enable_in_app_notifications ? 'bg-lime-400' : 'bg-zinc-800'}`}
                      >
                        <div className={`absolute top-0.5 left-0.5 w-5.5 h-5.5 bg-black rounded-full transition-transform ${config.enable_in_app_notifications ? 'translate-x-5.5' : 'translate-x-0'}`} />
                      </button>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Antelación de Alerta de Vencimiento</label>
                      <div className="flex gap-2">
                        <input 
                          type="number" 
                          value={config.alert_before_expiration_days}
                          onChange={(e) => setConfig({...config, alert_before_expiration_days: Math.max(1, parseInt(e.target.value) || 1)})}
                          className="w-full bg-zinc-950 border border-zinc-800 text-white px-5 py-4 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-sm"
                        />
                        <span className="bg-zinc-950 border border-zinc-800 text-zinc-400 text-[10px] font-black uppercase px-4 flex items-center rounded-xl shrink-0">Días Antes</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-zinc-800">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Mensaje de Recordatorio (Interno)</label>
                        <span className="text-[8px] font-black tracking-widest bg-zinc-800 px-2 py-0.5 rounded text-zinc-400 font-mono">VARS: {"{{nombre}}"}, {"{{dias}}"}</span>
                      </div>
                      <textarea 
                        rows={3}
                        value={config.expiration_template}
                        onChange={(e) => setConfig({...config, expiration_template: e.target.value})}
                        className="w-full bg-zinc-950 border border-zinc-800 text-zinc-300 p-5 rounded-xl outline-none focus:border-lime-400 transition-all text-xs font-medium leading-relaxed"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 4. SECURITY TAB */}
              {activeTab === 'security' && (
                <div className="space-y-8 relative z-10">
                  <div className="border-b border-zinc-800 pb-5">
                    <h3 className="text-xl font-black text-white italic uppercase tracking-tight flex items-center gap-3">
                      <Shield className="w-5 h-5 text-lime-400" />
                      Políticas de Control de Acceso y Seguridad
                    </h3>
                    <p className="text-zinc-500 text-xs mt-1 italic">Determina las directrices de contraseñas, restricciones de registros de atletas y sesiones activas.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3 p-4 bg-zinc-950 rounded-xl border border-zinc-850 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-black uppercase tracking-wider text-white">Auto-Registro Libre (Atletas)</span>
                        <p className="text-[10px] text-zinc-500">Permitir registro de nuevos atletas directo de la app móvil.</p>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setConfig({...config, allow_self_registration: !config.allow_self_registration})}
                        className={`w-12 h-6.5 rounded-full transition-all relative ${config.allow_self_registration ? 'bg-lime-400' : 'bg-zinc-800'}`}
                      >
                        <div className={`absolute top-0.5 left-0.5 w-5.5 h-5.5 bg-black rounded-full transition-transform ${config.allow_self_registration ? 'translate-x-5.5' : 'translate-x-0'}`} />
                      </button>
                    </div>

                    <div className="space-y-3 p-4 bg-zinc-950 rounded-xl border border-zinc-850 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-black uppercase tracking-wider text-white">Modificación Libre de Datos</span>
                        <p className="text-[10px] text-zinc-500">Atletas pueden cambiar dirección/correo en la app móvil.</p>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setConfig({...config, allow_profile_edit: !config.allow_profile_edit})}
                        className={`w-12 h-6.5 rounded-full transition-all relative ${config.allow_profile_edit ? 'bg-lime-400' : 'bg-zinc-800'}`}
                      >
                        <div className={`absolute top-0.5 left-0.5 w-5.5 h-5.5 bg-black rounded-full transition-transform ${config.allow_profile_edit ? 'translate-x-5.5' : 'translate-x-0'}`} />
                      </button>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Largo Mínimo Contraseña</label>
                      <input 
                        type="number" 
                        value={config.min_password_length}
                        onChange={(e) => setConfig({...config, min_password_length: Math.max(4, parseInt(e.target.value) || 6)})}
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-5 py-4 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-sm"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Cierre Automático Inactividad (Minutos)</label>
                      <input 
                        type="number" 
                        value={config.session_timeout_minutes}
                        onChange={(e) => setConfig({...config, session_timeout_minutes: Math.max(1, parseInt(e.target.value) || 30)})}
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-5 py-4 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-sm"
                      />
                    </div>

                    <div className="space-y-3 p-4 bg-zinc-950 rounded-xl border border-zinc-850 flex items-center justify-between md:col-span-2">
                      <div>
                        <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2">
                          <Lock className="w-4 h-4 text-lime-400" />
                          Requerir Validación Doble Factor (MFA) - Administradores
                        </span>
                        <p className="text-[10px] text-zinc-500">Agrega validación adicional por token a administradores.</p>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setConfig({...config, require_mfa: !config.require_mfa})}
                        className={`w-12 h-6.5 rounded-full transition-all relative ${config.require_mfa ? 'bg-lime-400' : 'bg-zinc-800'}`}
                      >
                        <div className={`absolute top-0.5 left-0.5 w-5.5 h-5.5 bg-black rounded-full transition-transform ${config.require_mfa ? 'translate-x-5.5' : 'translate-x-0'}`} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 5. MOBILE APP TAB */}
              {activeTab === 'mobile' && (
                <div className="space-y-8 relative z-10">
                  <div className="border-b border-zinc-800 pb-5">
                    <h3 className="text-xl font-black text-white italic uppercase tracking-tight flex items-center gap-3">
                      <Smartphone className="w-5 h-5 text-lime-400" />
                      Configuración de la Aplicación Móvil de Socios
                    </h3>
                    <p className="text-zinc-500 text-xs mt-1 italic">Determina qué módulos estarán visibles para los atletas y cómo interactúa el móvil offline.</p>
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Módulos que Aparecerán en Pantalla de Socios</label>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {[
                          { id: 'workout', label: 'Playbook Diario / Entrenos', desc: 'Monitoreador de rutinas activa' },
                          { id: 'routines', label: 'Biblioteca de Rutinas', desc: 'Mis rutinas y públicas' },
                          { id: 'progress', label: 'Métricas Antropométricas', desc: 'Registro de medidas corporales' },
                          { id: 'store', label: 'Cafetería y Snacks', desc: 'Ver productos y saldos en tab' },
                          { id: 'metrics', label: 'Estadísticas de Esfuerzo', desc: 'Kcal y tiempo acumulado' },
                        ].map((module) => {
                          const isEnabled = config.enabled_home_widgets.includes(module.id);
                          return (
                            <button
                              key={module.id}
                              type="button"
                              onClick={() => toggleHomeWidget(module.id)}
                              className={`p-4 rounded-xl border text-left transition-all ${
                                isEnabled 
                                  ? 'bg-lime-400/5 border-lime-400/50 text-lime-400' 
                                  : 'bg-zinc-950 border-zinc-850 text-zinc-400'
                              }`}
                            >
                              <div className="flex justify-between items-start">
                                <span className="text-xs font-black uppercase tracking-wider">{module.label}</span>
                                <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${isEnabled ? 'bg-lime-400 border-lime-400 text-black' : 'border-zinc-700 bg-zinc-900'}`}>
                                  {isEnabled && <Check className="w-2.5 h-2.5 pointer-events-none" />}
                                </div>
                              </div>
                              <p className="text-[9px] text-zinc-500 mt-1 font-semibold italic">{module.desc}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-zinc-800">
                      <div className="space-y-3 p-4 bg-zinc-950 rounded-xl border border-zinc-850 flex items-center justify-between">
                        <div>
                          <span className="text-xs font-black uppercase tracking-wider text-white">Soporte Caché Offline</span>
                          <p className="text-[10px] text-zinc-500">Guardar rutinas de forma local si falla el internet celular.</p>
                        </div>
                        <button 
                          type="button"
                          onClick={() => setConfig({...config, allow_offline_sync: !config.allow_offline_sync})}
                          className={`w-12 h-6.5 rounded-full transition-all relative ${config.allow_offline_sync ? 'bg-lime-400' : 'bg-zinc-800'}`}
                        >
                          <div className={`absolute top-0.5 left-0.5 w-5.5 h-5.5 bg-black rounded-full transition-transform ${config.allow_offline_sync ? 'translate-x-5.5' : 'translate-x-0'}`} />
                        </button>
                      </div>

                      <div className="space-y-3 p-4 bg-zinc-950 rounded-xl border border-zinc-850 flex items-center justify-between md:col-span-2">
                        <div>
                          <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2">
                            <ShieldAlert className="w-4 h-4 text-lime-400" />
                            Bloquear Acceso si no tiene Membresía Activa
                          </span>
                          <p className="text-[10px] text-zinc-500">Impide el uso de la app móvil a usuarios sin pago vigente (Excepto Admins).</p>
                        </div>
                        <button 
                          type="button"
                          onClick={() => setConfig({...config, require_active_subscription: !config.require_active_subscription})}
                          className={`w-12 h-6.5 rounded-full transition-all relative ${config.require_active_subscription ? 'bg-lime-400' : 'bg-zinc-800'}`}
                        >
                          <div className={`absolute top-0.5 left-0.5 w-5.5 h-5.5 bg-black rounded-full transition-transform ${config.require_active_subscription ? 'translate-x-5.5' : 'translate-x-0'}`} />
                        </button>
                      </div>

                      <div className="space-y-3 p-4 bg-zinc-950 rounded-xl border border-zinc-850 flex items-center justify-between">
                        <div>
                          <span className="text-xs font-black uppercase tracking-wider text-white">Habilitar Previsualizar Tienda</span>
                          <p className="text-[10px] text-zinc-500">Atletas pueden ver catálogo e inventario físico digital.</p>
                        </div>
                        <button 
                          type="button"
                          onClick={() => setConfig({...config, show_store_to_athletes: !config.show_store_to_athletes})}
                          className={`w-12 h-6.5 rounded-full transition-all relative ${config.show_store_to_athletes ? 'bg-lime-400' : 'bg-zinc-800'}`}
                        >
                          <div className={`absolute top-0.5 left-0.5 w-5.5 h-5.5 bg-black rounded-full transition-transform ${config.show_store_to_athletes ? 'translate-x-5.5' : 'translate-x-0'}`} />
                        </button>
                      </div>

                      <div className="space-y-3 p-4 bg-zinc-950 rounded-xl border border-zinc-850 flex items-center justify-between">
                        <div>
                          <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                            <Volume2 className="w-3.5 h-3.5 text-zinc-400" />
                            Audio de Metrónomo / Fin de Serie
                          </span>
                          <p className="text-[10px] text-zinc-500">Emitir sonidos en la cuenta regresiva de descansos.</p>
                        </div>
                        <button 
                          type="button"
                          onClick={() => setConfig({...config, sound_effects_enabled: !config.sound_effects_enabled})}
                          className={`w-12 h-6.5 rounded-full transition-all relative ${config.sound_effects_enabled ? 'bg-lime-400' : 'bg-zinc-800'}`}
                        >
                          <div className={`absolute top-0.5 left-0.5 w-5.5 h-5.5 bg-black rounded-full transition-transform ${config.sound_effects_enabled ? 'translate-x-5.5' : 'translate-x-0'}`} />
                        </button>
                      </div>

                      <div className="space-y-3 p-4 bg-zinc-950 rounded-xl border border-zinc-850 flex items-center justify-between">
                        <div>
                          <span className="text-xs font-black uppercase tracking-wider text-white">Vibrador Táctil Háptico</span>
                          <p className="text-[10px] text-zinc-500">Vibrar dispositivo móvil al finalizar temporizador.</p>
                        </div>
                        <button 
                          type="button"
                          onClick={() => setConfig({...config, vibration_enabled: !config.vibration_enabled})}
                          className={`w-12 h-6.5 rounded-full transition-all relative ${config.vibration_enabled ? 'bg-lime-400' : 'bg-zinc-800'}`}
                        >
                          <div className={`absolute top-0.5 left-0.5 w-5.5 h-5.5 bg-black rounded-full transition-transform ${config.vibration_enabled ? 'translate-x-5.5' : 'translate-x-0'}`} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 6. ADVANCED TAB */}
              {activeTab === 'advanced' && (
                <div className="space-y-8 relative z-10">
                  <div className="border-b border-zinc-800 pb-5">
                    <h3 className="text-xl font-black text-white italic uppercase tracking-tight flex items-center gap-3">
                      <Database className="w-5 h-5 text-lime-400" />
                      Mantenimiento General y Base de Datos
                    </h3>
                    <p className="text-zinc-500 text-xs mt-1 italic">Operaciones destructivas de base de datos, purgas de entrenamiento y utilidades de respaldos.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4 md:col-span-2">
                       <div className="p-6 bg-zinc-950 rounded-2xl border border-zinc-850 space-y-4">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-black uppercase text-zinc-300 flex items-center gap-2">
                              <Check className="w-4 h-4 text-lime-400" />
                              Estado de Servicios Core
                            </h4>
                            <span className="text-[9px] font-black bg-lime-400/10 text-lime-400 px-3 py-1 rounded-full uppercase tracking-tighter">Sistemas Operativos</span>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="p-3 bg-zinc-900/50 rounded-xl border border-zinc-800 text-center space-y-1">
                               <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest leading-none">Supabase DB</p>
                               <p className="text-[10px] font-bold text-lime-400">Verificado</p>
                            </div>
                            <div className="p-3 bg-zinc-900/50 rounded-xl border border-zinc-800 text-center space-y-1">
                               <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest leading-none">Auth Service</p>
                               <p className="text-[10px] font-bold text-lime-400">Activo</p>
                            </div>
                            <div className="p-3 bg-zinc-900/50 rounded-xl border border-zinc-800 text-center space-y-1">
                               <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest leading-none">Storage/CDN</p>
                               <p className="text-[10px] font-bold text-lime-400">Operativo</p>
                            </div>
                            <div className="p-3 bg-zinc-900/50 rounded-xl border border-zinc-800 text-center space-y-1">
                               <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest leading-none">Edge Runtime</p>
                               <p className="text-[10px] font-bold text-zinc-500">N/A</p>
                            </div>
                          </div>
                       </div>
                    </div>

                    <div className="space-y-3 p-4 bg-zinc-950 rounded-xl border border-zinc-850 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-black uppercase tracking-wider text-white">Modo Mantenimiento Activo</span>
                        <p className="text-[10px] text-zinc-500">Muestra portal de mantenimiento a todos excepto admins.</p>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setConfig({...config, maintenance_mode: !config.maintenance_mode})}
                        className={`w-12 h-6.5 rounded-full transition-all relative ${config.maintenance_mode ? 'bg-red-500' : 'bg-zinc-800'}`}
                      >
                        <div className={`absolute top-0.5 left-0.5 w-5.5 h-5.5 bg-black rounded-full transition-transform ${config.maintenance_mode ? 'translate-x-5.5' : 'translate-x-0'}`} />
                      </button>
                    </div>

                    <div className="space-y-3 p-4 bg-zinc-950 rounded-xl border border-zinc-850 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-black uppercase tracking-wider text-white">Respaldos Automáticos Supabase</span>
                        <p className="text-[10px] text-zinc-500">Sincronizar snapshots nocturnos en Cloud SQL.</p>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setConfig({...config, auto_backup_enabled: !config.auto_backup_enabled})}
                        className={`w-12 h-6.5 rounded-full transition-all relative ${config.auto_backup_enabled ? 'bg-lime-400' : 'bg-zinc-800'}`}
                      >
                        <div className={`absolute top-0.5 left-0.5 w-5.5 h-5.5 bg-black rounded-full transition-transform ${config.auto_backup_enabled ? 'translate-x-5.5' : 'translate-x-0'}`} />
                      </button>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Retención de Historial Operativo (Días)</label>
                      <input 
                        type="number" 
                        value={config.log_retention_days}
                        onChange={(e) => setConfig({...config, log_retention_days: Math.max(7, parseInt(e.target.value) || 90)})}
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-5 py-4 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-sm"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Última Sincronización Respaldo</label>
                      <div className="bg-zinc-950 border border-zinc-850 px-5 py-4 rounded-xl text-zinc-400 text-xs font-mono select-none">
                        {new Date(config.last_backup_at).toLocaleString('es-ES')}
                      </div>
                    </div>
                  </div>

                  {/* Operational Dangerous Utility Actions */}
                  <div className="pt-8 border-t border-zinc-800 space-y-4">
                    <span className="text-[10px] font-black uppercase tracking-widest text-red-500 block">ZONA DE MANTENIMIENTO DEL SISTEMA (PELIGRO)</span>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Full Snapshot Button */}
                      <div className="bg-zinc-950 p-5 rounded-xl border border-zinc-850 flex flex-col justify-between gap-4">
                        <div>
                          <h4 className="text-xs font-black uppercase text-white flex items-center gap-2">
                            <Check className="w-4 h-4 text-lime-400" />
                            Instancia Completa
                          </h4>
                          <p className="text-[10px] text-zinc-500 mt-1 leading-relaxed">Snapshot total: Perfiles, Ventas, Pagos, Inventario y Toda la Configuración visible e interna.</p>
                        </div>
                        <button
                          type="button"
                          disabled={exportingSystem}
                          onClick={handleExportSystem}
                          className="w-full py-3 bg-lime-400 hover:bg-lime-500 text-black text-[10px] font-black uppercase tracking-wider rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          {exportingSystem ? <RefreshCcw className="w-3 h-3 animate-spin" /> : <Database className="w-3 h-3" />}
                          Generar Snapshot (.json)
                        </button>
                      </div>

                      {/* JSON Export Button */}
                      <div className="bg-zinc-950 p-5 rounded-xl border border-zinc-850 flex flex-col justify-between gap-4">
                        <div>
                          <h4 className="text-xs font-black uppercase text-white flex items-center gap-2">
                            <Download className="w-4 h-4 text-zinc-400" />
                            Catálogo de Atletas
                          </h4>
                          <p className="text-[10px] text-zinc-500 mt-1 leading-relaxed">Descarga solo la base de perfiles, correos y fechas de membresía para mailing o CRM externo.</p>
                        </div>
                        <button
                          type="button"
                          onClick={handleExportAthletes}
                          className="w-full py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-stone-200 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all"
                        >
                          Exportar Clientes (.json)
                        </button>
                      </div>

                      {/* Hard Purge Button */}
                      <div className="bg-zinc-950 p-5 rounded-xl border border-red-950/40 flex flex-col justify-between gap-4">
                        <div>
                          <h4 className="text-xs font-black uppercase text-red-400 flex items-center gap-2">
                            <Trash2 className="w-4 h-4 text-red-400 animate-pulse" />
                            Limpiar Historial
                          </h4>
                          <p className="text-[10px] text-zinc-550 mt-1 leading-relaxed">Borra bitácoras, series y métricas de esfuerzo. Perfiles, planes y productos seguirán intactos.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowConfirmReset(true)}
                          className="w-full py-3 bg-red-950/25 hover:bg-red-950/45 border border-red-900/30 text-red-400 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all"
                        >
                          Vaciar Estadísticas
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Botón Guardar - visible en todas las pestañas */}
              <div className="flex justify-end pt-6 border-t border-zinc-800/60 relative z-10">
                <button 
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-lime-400 text-black font-black uppercase text-[11px] tracking-wider px-10 py-4 rounded-xl flex items-center gap-2.5 hover:bg-lime-500 transition-all shadow-xl shadow-lime-400/10 active:scale-95 disabled:opacity-50"
                >
                  {saving ? (
                    <RefreshCcw key="settings-bottom-save-icon-loading" className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save key="settings-bottom-save-icon-idle" className="w-3.5 h-3.5" />
                  )}
                  <span key={saving ? "settings-bottom-save-txt-loading" : "settings-bottom-save-txt-idle"} translate="no" className="notranslate">
                    {saving ? 'Aplicando Cambios...' : 'Guardar Configuración'}
                  </span>
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Confirmation Modal for Purgar Stats */}
      <AnimatePresence>
        {showConfirmReset && (
          <motion.div
            key="confirm-reset-modal-outer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowConfirmReset(false)}
              className="absolute inset-0 bg-black/85"
            />

            {/* Modal Box */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-zinc-900 border border-zinc-850 p-8 rounded-3xl max-w-md w-full relative z-10 text-center space-y-6"
            >
              <div className="w-14 h-14 bg-red-950/30 text-red-400 flex items-center justify-center rounded-2xl mx-auto border border-red-500/20">
                <AlertTriangle className="w-7 h-7" />
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-black text-white uppercase italic tracking-tight">¿Estás absolutamente seguro?</h3>
                <p className="text-zinc-550 text-xs leading-relaxed">
                  Esta acción eliminará de forma irreversible **todo el historial de sesiones de entrenamiento (`workouts`)** de todos los atletas registrados en el gimnasio. Esta acción no se puede deshacer.
                </p>
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setShowConfirmReset(false)}
                  disabled={resettingStats}
                  className="flex-1 py-3.5 bg-zinc-950 border border-zinc-850 hover:bg-zinc-800 rounded-xl text-zinc-400 font-bold uppercase text-[11px] transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={resettingStats}
                  onClick={handleResetStats}
                  className="flex-1 py-3.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-black uppercase text-[11px] transition-all shadow-lg shadow-red-600/10 flex items-center justify-center gap-2"
                >
                  {resettingStats ? (
                    <RefreshCcw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    'Sí, Confirmar Purga'
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
