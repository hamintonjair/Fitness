import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { settingsService } from '../../services/settingsService';
import { useToastStore } from '../../store/useToastStore';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { User, MoreHorizontal, CheckCircle2, Search, XCircle, ChevronLeft, ChevronRight, Dumbbell, Plus, X, Edit, Trash2, UserPlus, ShieldCheck, CreditCard, DollarSign, Target, UserCheck, Phone, Cake, Eye, Calendar, AlertTriangle, Upload, Camera } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function Clients() {
  const { user, profile: loggedProfile } = useAuthStore();
  const toast = useToastStore((s) => s.show);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [coaches, setCoaches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [appSettings, setAppSettings] = useState<any>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isViewMode, setIsViewMode] = useState(false);
  const [selectedClient, setSelectedClient] = useState<any>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [clientToDelete, setClientToDelete] = useState<any>(null);
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);
  const [clientForDeactivate, setClientForDeactivate] = useState<any>(null);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [selectedClientForSubscription, setSelectedClientForSubscription] = useState<any>(null);
  const [subscriptionPlan, setSubscriptionPlan] = useState<'monthly' | 'biweekly' | 'daily' | 'yearly' | 'hourly'>('monthly');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer'>('cash');
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [dailyDays, setDailyDays] = useState<string>('1');
  const [subscriptionStartDate, setSubscriptionStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [filterIncomplete, setFilterIncomplete] = useState(false);

  const [newClient, setNewClient] = useState({
    email: '',
    full_name: '',
    password: '',
    avatar_url: '',
    birth_date: '',
    phone: '',
    cedula: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [showSqlHelp, setShowSqlHelp] = useState(false);

  const handleSendResetEmail = async () => {
    if (!selectedClient?.email) {
      toast('El cliente no tiene un correo registrado', 'error');
      return;
    }
    setIsSendingReset(true);
    try {
      await adminService.sendPasswordResetEmail(selectedClient.email);
      toast(`Enlace de restablecimiento enviado exitosamente a ${selectedClient.email}`, 'success', 6000);
    } catch (err: any) {
      toast(err.message || 'Error al enviar el enlace de restablecimiento', 'error');
    } finally {
      setIsSendingReset(false);
    }
  };

  useEffect(() => {
    loadClients();
    
    const onSettingsChanged = (e: any) => setAppSettings(e.detail);
    window.addEventListener('app-settings-changed', onSettingsChanged);
    return () => window.removeEventListener('app-settings-changed', onSettingsChanged);
  }, []);

  async function loadClients() {
    setLoading(true);
    try {
      const [data, settings, coachesData] = await Promise.all([
        adminService.getClients(),
        settingsService.getSettings(),
        adminService.getCoaches()
      ]);
      setProfiles(data || []);
      setAppSettings(settings);
      setCoaches(coachesData || []);
    } catch (error: any) {
      console.error('Error loading clients:', error);
      toast(error.message || 'Error al cargar los clientes', 'error');
    } finally {
      setLoading(false);
    }
  }

  const handleAssignCoach = async (athleteId: string, coachId: string) => {
    setUpdatingId(athleteId);
    try {
      await adminService.assignCoach(athleteId, coachId === 'unassigned' ? null : coachId);
      await loadClients();
      toast('Coach asignado correctamente.', 'success');
    } catch (error: any) {
      console.error('Error assigning coach:', error);
      toast(error.message || 'Error al asignar coach', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStatusUpdate = async (userId: string, status: 'active' | 'expired') => {
    if (status === 'active') {
      // Abrir modal para elegir plan y método de pago
      const client = profiles.find(p => p.id === userId);
      setSelectedClientForSubscription(client);
      setSubscriptionPlan('monthly');
      setPaymentMethod('cash');
      setPaymentAmount('15');
      setSubscriptionStartDate(new Date().toISOString().split('T')[0]);
      setIsSubscriptionModalOpen(true);
      return;
    }

    // Suspender directamente
    setUpdatingId(userId);
    try {
      await adminService.updateSubscription(userId, status);
      await loadClients();
      toast('Suscripción suspendida correctamente.', 'success');
    } catch (error: any) {
      console.error('Error updating status:', error);
      toast(error.message || 'Error al actualizar el estado', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleActivateSubscription = async () => {
    if (!selectedClientForSubscription) return;

    setUpdatingId(selectedClientForSubscription.id);
    try {
      // Verificar si la caja registradora está abierta
      const openedByUser = loggedProfile?.full_name || user?.email || 'Administración';
      const openSession = await adminService.getCurrentOpenSession(openedByUser);
      if (!openSession) {
        toast('Por favor, abre la caja registradora en el módulo de Arqueo (Tienda) antes de activar o renovar membresías.', 'error');
        setUpdatingId(null);
        return;
      }

      const durationValue = subscriptionPlan === 'daily' ? Number(dailyDays) :
                           subscriptionPlan === 'biweekly' ? 15 : 
                           subscriptionPlan === 'yearly' ? 12 : 1;
      const durationUnit = subscriptionPlan === 'monthly' || subscriptionPlan === 'yearly' ? 'months' : 'days';
      const amount = Number(paymentAmount) || 0;
      
      // Verificar si ya tiene suscripción para decidir si es activación nueva o renovación
      const hasActiveSubscription = selectedClientForSubscription.subscriptions?.[0]?.status === 'active';
      
      let subscription;
      if (hasActiveSubscription) {
        // Renovación/ampliación - extender desde el vencimiento actual
        const result = await adminService.renewSubscription(selectedClientForSubscription.id, durationValue, true, amount, paymentMethod, durationUnit, subscriptionStartDate);
        subscription = result.subscription;
      } else {
        // Activación nueva
        subscription = await adminService.updateSubscription(selectedClientForSubscription.id, 'active', durationValue, amount, paymentMethod, durationUnit, subscriptionStartDate);
      }
      
      // Crear registro de pago
      await adminService.createPayment(selectedClientForSubscription.id, subscription.id, amount, paymentMethod);
      
      await loadClients();
      const message = hasActiveSubscription 
        ? `Suscripción renovada correctamente. Pago de $${amount} registrado como ${paymentMethod === 'cash' ? 'efectivo' : 'transferencia'}.`
        : `Suscripción activada correctamente. Pago de $${amount} registrado como ${paymentMethod === 'cash' ? 'efectivo' : 'transferencia'}.`;
      toast(message, 'success');
      setIsSubscriptionModalOpen(false);
      setSelectedClientForSubscription(null);
      setSubscriptionPlan('monthly');
      setPaymentMethod('cash');
      setPaymentAmount('15');
      setDailyDays('1');
      setSubscriptionStartDate(new Date().toISOString().split('T')[0]);
    } catch (error: any) {
      console.error('Error activating subscription:', error);
      toast(error.message || 'Error al activar la suscripción', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteClient = async (client: any) => {
    const sub = client.subscriptions?.[0];
    const isActive = sub && sub.status === 'active';
    if (isActive) {
      toast('No se puede eliminar un cliente con membresía activa. Por favor, suspende o cancela la membresía antes de proceder a la eliminación.', 'error');
      return;
    }
    setClientToDelete(client);
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteClient = async () => {
    if (!clientToDelete) return;

    const sub = clientToDelete.subscriptions?.[0];
    const isActive = sub && sub.status === 'active';
    if (isActive) {
      toast('Operación denegada: El cliente tiene una membresía activa y no puede ser eliminado.', 'error');
      setIsDeleteModalOpen(false);
      setClientToDelete(null);
      return;
    }

    setUpdatingId(clientToDelete.id);
    try {
      await adminService.deleteUser(clientToDelete.id);
      await loadClients();
      toast('Cliente eliminado correctamente.', 'success');
      setIsDeleteModalOpen(false);
      setClientToDelete(null);
    } catch (error: any) {
      console.error('Error deleting client:', error);
      toast(error.message || 'Error al eliminar el cliente', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleEditClick = (client: any) => {
    setSelectedClient(client);
    setNewClient({
      email: client.email || '',
      full_name: client.full_name || '',
      password: '',
      avatar_url: client.avatar_url || '',
      birth_date: client.birth_date || '',
      phone: client.phone || '',
      cedula: client.cedula || ''
    });
    setIsEditMode(true);
    setIsModalOpen(true);
  };

  const handleViewClick = (client: any) => {
    setSelectedClient(client);
    setNewClient({
      email: client.email || '',
      full_name: client.full_name || '',
      password: '',
      avatar_url: client.avatar_url || '',
      birth_date: client.birth_date || '',
      phone: client.phone || '',
      cedula: client.cedula || ''
    });
    setIsEditMode(true);
    setIsViewMode(true);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    // Validaciones
    if (!newClient.full_name.trim()) {
      setError('El nombre completo es obligatorio');
      return;
    }

    if (!isEditMode && !newClient.email.trim()) {
      setError('El correo es obligatorio');
      return;
    }

    if (!isEditMode && newClient.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    if (!isEditMode && !newClient.email.includes('@')) {
      setError('El correo debe ser válido');
      return;
    }

    if (isEditMode && newClient.password && newClient.password.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      if (isEditMode && selectedClient) {
        // Actualizar perfil
        await adminService.updateProfile(selectedClient.id, {
          full_name: newClient.full_name,
          avatar_url: newClient.avatar_url,
          birth_date: newClient.birth_date || null,
          phone: newClient.phone || null,
          cedula: newClient.cedula || null
        });

        let passwordChanged = false;
        if (newClient.password && newClient.password.trim()) {
          try {
            const pwdRes = await adminService.updateUserPassword(
              selectedClient.id,
              newClient.password,
              selectedClient.email
            );
            if (pwdRes.method === 'direct') {
              toast('Perfil y contraseña actualizados correctamente.', 'success');
            } else {
              toast(`Perfil guardado. ${pwdRes.message}`, 'info', 7000);
            }
            passwordChanged = true;
          } catch (pwdErr: any) {
            toast(pwdErr.message || 'Error al actualizar contraseña.', 'warning');
          }
        }

        if (!passwordChanged) {
          toast('Perfil actualizado correctamente.', 'success');
        }
      } else {
        const profile = await adminService.createClient(
          newClient.email,
          newClient.full_name,
          newClient.avatar_url,
          newClient.password
        );
        if (profile?.id && (newClient.birth_date || newClient.phone || newClient.cedula)) {
          await adminService.updateProfile(profile.id, {
            birth_date: newClient.birth_date || null,
            phone: newClient.phone || null,
            cedula: newClient.cedula || null
          });
        }
        toast('Cliente registrado correctamente.', 'success');
      }

      await loadClients();
      resetForm();
      setIsModalOpen(false);

    } catch (err: any) {
      console.error('❌ [UI] Error:', err);
      const message = err.message || 'Error desconocido';
      setError(message);
      toast(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast('Por favor, selecciona un archivo de imagen válido', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Máximo 400px de ancho o alto para optimizar el almacenamiento base64
        const MAX_WIDTH = 400;
        const MAX_HEIGHT = 400;

        if (width > MAX_WIDTH || height > MAX_HEIGHT) {
          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          
          // Comprimimos la imagen como JPEG a calidad 0.75 para que sea ultra ligera
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.75);
          
          setNewClient(prev => ({ ...prev, avatar_url: compressedDataUrl }));
          toast('Foto cargada y optimizada correctamente', 'success');
        } else {
          // Fallback si no hay contexto canvas
          setNewClient(prev => ({ ...prev, avatar_url: event.target?.result as string }));
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const resetForm = () => {
    setNewClient({ 
      email: '', 
      full_name: '', 
      password: '',
      avatar_url: '',
      birth_date: '',
      phone: '',
      cedula: ''
    });
    setIsEditMode(false);
    setIsViewMode(false);
    setSelectedClient(null);
    setError(null);
  };

  const incompleteCount = profiles.filter(p => !p.cedula || !p.phone).length;

  const filteredUsersRaw = profiles.filter(profile => {
    const term = searchTerm.toLowerCase().trim();
    const matchesSearch = !term ||
      profile.full_name?.toLowerCase().includes(term) ||
      profile.email?.toLowerCase().includes(term) ||
      (profile.cedula && profile.cedula.toLowerCase().includes(term)) ||
      (profile.phone && profile.phone.toLowerCase().includes(term));

    const isIncomplete = !profile.cedula || !profile.phone;
    const matchesIncomplete = !filterIncomplete || isIncomplete;

    return matchesSearch && matchesIncomplete;
  });

  const filteredUsers = loggedProfile?.role === 'coach' 
    ? filteredUsersRaw.filter(p => p.coach_id === loggedProfile.id)
    : filteredUsersRaw;

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterIncomplete]);

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-white italic uppercase tracking-tighter">
            Gestión de <span className="text-lime-400">Atletas</span>
          </h1>
          <p className="text-zinc-500 font-medium italic mt-1">Control de clientes, membresías y suscripciones</p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
          <div className="relative group w-full sm:w-auto sm:flex-1 sm:min-w-[12rem] sm:max-w-xs">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Search className="w-5 h-5 text-zinc-500 group-focus-within:text-lime-400 transition-colors" />
            </div>
            <input
              type="text"
              placeholder="Buscar por nombre, cédula, tel..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 text-white pl-12 pr-4 py-3 rounded-2xl focus:outline-none focus:border-lime-400 transition-all font-medium placeholder:text-zinc-700"
            />
          </div>
          <button
            onClick={() => {
              resetForm();
              setIsModalOpen(true);
            }}
            className="w-full sm:w-auto shrink-0 bg-lime-400 text-black font-black uppercase text-xs px-8 py-3.5 rounded-2xl flex items-center justify-center gap-2 hover:bg-lime-500 transition-all active:scale-95 shadow-xl shadow-lime-400/20 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Nuevo Cliente
          </button>
        </div>
      </div>

      {/* Filtros rápidos: Todos vs Datos incompletos */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setFilterIncomplete(false)}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
            !filterIncomplete
              ? 'bg-zinc-800 text-white border border-zinc-700'
              : 'text-zinc-500 hover:text-white hover:bg-zinc-900 border border-transparent'
          }`}
        >
          Todos ({profiles.length})
        </button>
        <button
          onClick={() => setFilterIncomplete(true)}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
            filterIncomplete
              ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20 font-black'
              : 'text-amber-400 hover:bg-amber-400/10 border border-amber-400/20'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Datos Incompletos ({incompleteCount})
        </button>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-[2.5rem] overflow-hidden shadow-2xl shadow-black/50">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950/50">
                <th className="px-8 py-6 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Atleta</th>
                <th className="px-8 py-6 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Coach Asignado</th>
                <th className="px-8 py-6 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Estado</th>
                <th className="px-8 py-6 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Membresía</th>
                <th className="px-8 py-6 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Rol</th>
                <th className="px-8 py-6 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em] text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">

                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={5} className="px-8 py-8 h-24 bg-zinc-900/50" />
                    </tr>
                  ))
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-8 py-20 text-center">
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center">
                          <User className="w-8 h-8 text-zinc-600" />
                        </div>
                        <p className="text-zinc-500 font-medium italic">No se encontraron clientes registrados</p>
                      </div>
                    </td>
                  </tr>
                ) : paginatedUsers.map((profile) => {
                  const sub = profile.subscriptions?.[0];
                  const isActive = sub && sub.status === 'active';
                  
                  // Botón habilitado si:
                  // 1. No hay suscripción activa
                  // 2. O la suscripción activa está a 2 días o menos de expirar
                  const diffMs = sub && sub.current_period_end ? new Date(sub.current_period_end).getTime() - new Date().getTime() : 0;
                  const isWithinLastTwoDays = sub && sub.current_period_end && diffMs > 0 && diffMs <= 2 * 24 * 60 * 60 * 1000;
                  const isExpired = sub && sub.current_period_end && diffMs <= 0;
                  
                  const isButtonDisabled = updatingId === profile.id || (isActive && !isWithinLastTwoDays);
                  
                  return (
                    <tr 
                      key={profile.id} 
                      className="hover:bg-zinc-800/20 transition-colors group"
                    >
                      <td className={appSettings?.compact_mode ? "px-6 py-3" : "px-8 py-6"}>
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <div className={appSettings?.compact_mode ? "w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center border border-zinc-700 overflow-hidden shadow-lg shadow-black/20" : "w-14 h-14 rounded-2xl bg-zinc-800 flex items-center justify-center border border-zinc-700 overflow-hidden shadow-lg shadow-black/20"}>
                              {profile.avatar_url ? (
                                <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              ) : (
                                <User className={appSettings?.compact_mode ? "w-5 h-5 text-zinc-500" : "w-6 h-6 text-zinc-500"} />
                              )}
                            </div>
                            {isActive && (
                              <div className={`absolute -bottom-1 -right-1 border-zinc-900 flex items-center justify-center ${isWithinLastTwoDays ? 'bg-amber-400' : 'bg-lime-400'} ${appSettings?.compact_mode ? "w-3.5 h-3.5 rounded-md border-[3px]" : "w-5 h-5 rounded-lg border-4"}`} />
                            )}
                          </div>
                          <div>
                            <p className={`${appSettings?.compact_mode ? "text-sm" : "text-base"} font-bold text-white group-hover:text-lime-400 transition-colors`}>{profile.full_name || 'Atleta'}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <p className="text-xs text-zinc-500 font-medium select-all">{profile.email}</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                              {profile.cedula ? (
                                <span className="inline-flex items-center gap-1 bg-zinc-950/50 border border-zinc-800 text-[9px] text-zinc-300 px-2 py-0.5 rounded-md font-mono" title="Cédula">
                                  <User className="w-3 h-3 text-amber-400" />
                                  CC: {profile.cedula}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 text-[9px] text-amber-400 px-2 py-0.5 rounded-md font-bold" title="Sin Cédula">
                                  <AlertTriangle className="w-2.5 h-2.5 text-amber-400" />
                                  Sin Cédula
                                </span>
                              )}
                              {profile.phone ? (
                                <span className="inline-flex items-center gap-1 bg-zinc-950/50 border border-zinc-800 text-[9px] text-zinc-300 px-2 py-0.5 rounded-md font-mono" title="Teléfono / Celular">
                                  <Phone className="w-3 h-3 text-cyan-400" />
                                  {profile.phone}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 text-[9px] text-amber-400 px-2 py-0.5 rounded-md font-bold" title="Sin Teléfono">
                                  <AlertTriangle className="w-2.5 h-2.5 text-amber-400" />
                                  Sin Tel
                                </span>
                              )}
                              {profile.birth_date && (
                                <span className="inline-flex items-center gap-1 bg-zinc-950/50 border border-zinc-800 text-[9px] text-zinc-400 px-2 py-0.5 rounded-md font-mono" title="Fecha de Nacimiento">
                                  <Cake className="w-3 h-3 text-lime-400" />
                                  {profile.birth_date}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className={appSettings?.compact_mode ? "px-6 py-3" : "px-8 py-6"}>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center overflow-hidden">
                            {profile.coach_id && coaches.find(c => c.id === profile.coach_id)?.avatar_url ? (
                              <img 
                                src={coaches.find(c => c.id === profile.coach_id).avatar_url} 
                                alt="" 
                                className="w-full h-full object-cover" 
                              />
                            ) : (
                              <UserCheck className="w-4 h-4 text-zinc-600" />
                            )}
                          </div>
                          <select
                            value={profile.coach_id || 'unassigned'}
                            onChange={(e) => handleAssignCoach(profile.id, e.target.value)}
                            disabled={updatingId === profile.id}
                            className="bg-zinc-950 border border-zinc-800 text-[10px] font-black uppercase text-zinc-400 py-1.5 px-3 rounded-xl outline-none focus:border-lime-400 transition-all appearance-none cursor-pointer hover:bg-zinc-900"
                          >
                            <option value="unassigned">Sin Asignar</option>
                            {coaches.map(coach => (
                              <option key={coach.id} value={coach.id}>{coach.full_name}</option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className={appSettings?.compact_mode ? "px-6 py-3" : "px-8 py-6"}>
                        <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                          profile.status === 'active' ? 'bg-lime-400/10 text-lime-400' : 
                          profile.status === 'suspended' ? 'bg-red-400/10 text-red-400' : 'bg-yellow-400/10 text-yellow-400'
                        }`}>
                           {profile.status === 'active' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                           {profile.status === 'active' ? 'Activo' : profile.status === 'suspended' ? 'Suspendido' : 'Pendiente'}
                         </div>
                      </td>
                      <td className={appSettings?.compact_mode ? "px-6 py-3" : "px-8 py-6"}>
                        <div className="flex flex-col gap-1.5">
                          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-[11px] font-black uppercase tracking-wider ${
                            isActive 
                              ? isWithinLastTwoDays
                                ? 'bg-amber-400/10 text-amber-400 shadow-lg shadow-amber-500/5'
                                : 'bg-lime-400/10 text-lime-400 shadow-lg shadow-lime-500/5' 
                              : 'bg-zinc-800/50 text-zinc-500 italic'
                          }`}>
                            <div className={`w-2 h-2 rounded-full ${
                               isActive 
                                 ? isWithinLastTwoDays
                                   ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]'
                                   : 'bg-lime-400 shadow-[0_0_8px_rgba(163,230,53,0.6)]' 
                                 : 'bg-zinc-700'
                            }`} />
                            {isActive ? (
                              sub.plan_type === 'yearly' ? 'Plan Anual' : 
                              sub.plan_type === 'biweekly' ? 'Plan 15 Días' :
                              sub.plan_type === 'daily' ? 'Pase por Día' :
                              sub.plan_type === 'hourly' ? 'Por Horas' : 'Plan Mensual'
                            ) : 'Sin Membresía'}
                          </div>
                          {isActive && sub.current_period_end && (
                            <div className="flex items-center gap-1 px-2 text-[10px]">
                              {isWithinLastTwoDays ? (
                                <span className="text-amber-400 font-bold uppercase tracking-wide flex items-center gap-1 animate-pulse">
                                  <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
                                  ¡Vence en{' '}
                                  {(() => {
                                    const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
                                    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
                                    if (diffHours <= 48) return `${diffHours} hs`;
                                    return `${diffDays} días`;
                                  })()}
                                  !
                                </span>
                              ) : (
                                <span className="text-zinc-500 font-mono">
                                  Vence: {new Date(sub.current_period_end).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className={appSettings?.compact_mode ? "px-6 py-3" : "px-8 py-6"}>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-zinc-800 text-zinc-400">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {profile.role === 'user' ? 'Cliente' : profile.role}
                        </div>
                      </td>
                      <td className={`${appSettings?.compact_mode ? "px-6 py-3" : "px-8 py-6"} text-right`}>
                        <div className="flex items-center justify-end gap-3">
                          {profile.status === 'active' ? (
                            <>
                              <button
                                disabled={updatingId === profile.id}
                                onClick={async () => {
                                  setUpdatingId(profile.id);
                                  try {
                                    await adminService.updateProfile(profile.id, { status: 'suspended' });
                                    await loadClients();
                                    toast('Cuenta suspendida.', 'success');
                                  } catch (e: any) {
                                    toast(e.message, 'error');
                                  } finally {
                                    setUpdatingId(null);
                                  }
                                }}
                                className="px-5 py-2.5 bg-zinc-800 text-white rounded-2xl text-[11px] font-black uppercase tracking-wider hover:bg-red-500/10 hover:text-red-400 transition-all active:scale-95 disabled:opacity-50 border border-transparent hover:border-red-500/20 cursor-pointer"
                              >
                                Suspender
                              </button>
                              <button
                                disabled={isButtonDisabled}
                                onClick={() => handleStatusUpdate(profile.id, 'active')}
                                className={`px-5 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-wider transition-all active:scale-95 disabled:opacity-50 border border-transparent cursor-pointer ${
                                  isButtonDisabled
                                    ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                                    : 'bg-zinc-800 text-white hover:bg-lime-500/10 hover:text-lime-400 hover:border-lime-500/20'
                                }`}
                              >
                                {isActive && !isWithinLastTwoDays ? 'Membresía Activa' : 'Membresía'}
                              </button>
                              {isActive && (
                                <button
                                  disabled={updatingId === profile.id}
                                  onClick={() => {
                                    setClientForDeactivate(profile);
                                    setIsDeactivateModalOpen(true);
                                  }}
                                  className="px-5 py-2.5 bg-red-500/15 text-red-400 border border-red-500/20 rounded-2xl text-[11px] font-black uppercase tracking-wider hover:bg-red-500/25 hover:text-red-300 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                                  title="Desactivar / Cancelar Membresía"
                                >
                                  Cancelar Plan
                                </button>
                              )}
                            </>
                          ) : (
                            <button
                              disabled={updatingId === profile.id}
                              onClick={async () => {
                                setUpdatingId(profile.id);
                                try {
                                  await adminService.updateProfile(profile.id, { status: 'active' });
                                  await loadClients();
                                  toast('Cuenta activada.', 'success');
                                } catch (e: any) {
                                  toast(e.message, 'error');
                                } finally {
                                  setUpdatingId(null);
                                }
                              }}
                              className="px-5 py-2.5 bg-lime-400 text-black rounded-2xl text-[11px] font-black uppercase tracking-wider hover:bg-lime-500 transition-all active:scale-95 disabled:opacity-50 shadow-lg shadow-lime-400/20 cursor-pointer"
                            >
                              Aprobar
                            </button>
                          )}
                          <button 
                            onClick={() => handleViewClick(profile)}
                            disabled={updatingId === profile.id}
                            className="inline-flex items-center justify-center p-2 rounded-xl transition-all hover:scale-105 active:scale-95 disabled:opacity-50 cursor-pointer bg-zinc-805 text-zinc-400 hover:text-white border border-zinc-700 hover:border-zinc-650"
                            title="Ver"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleEditClick(profile)}
                            disabled={updatingId === profile.id}
                            className="inline-flex items-center justify-center p-2 rounded-xl transition-all hover:scale-105 active:scale-95 disabled:opacity-50 cursor-pointer bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-700 hover:border-zinc-600"
                            title="Editar"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDeleteClient(profile)}
                            disabled={updatingId === profile.id}
                            className="inline-flex items-center justify-center p-2 rounded-xl transition-all hover:scale-105 active:scale-95 disabled:opacity-50 cursor-pointer bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-8 py-5 bg-zinc-900 border-t border-zinc-850">
            <div className="text-xs text-zinc-400 font-medium">
              Mostrando <strong className="text-white font-mono">{((currentPage - 1) * itemsPerPage) + 1}</strong> - <strong className="text-white font-mono">{Math.min(currentPage * itemsPerPage, filteredUsers.length)}</strong> de <strong className="text-white font-mono">{filteredUsers.length}</strong> clientes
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

      {/* Modal Nuevo/Editar Cliente */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            key="add-edit-client-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-3xl flex flex-col max-h-[85vh] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
            >
              <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
                <div>
                  <h2 className="text-xl font-black text-white italic uppercase tracking-tighter">
                    {isViewMode ? 'Ficha del Atleta' : isEditMode ? 'Editar Cliente' : 'Añadir Cliente'}
                  </h2>
                  <p className="text-zinc-500 text-[9px] font-black uppercase tracking-widest">
                    {isViewMode ? 'Visualización completa de información' : isEditMode ? 'Actualizar información' : 'Registrar nuevo atleta'}
                  </p>
                </div>
                <button onClick={() => {
                  setIsModalOpen(false);
                  resetForm();
                }} className="p-2 hover:bg-zinc-800 rounded-xl transition-colors">
                  <X className="w-5 h-5 text-zinc-500" />
                </button>
              </div>

              {isViewMode ? (
                <div className="p-6 space-y-5 overflow-y-auto flex-1">
                  {/* Vista de Ficha de Atleta */}
                  <div className="flex flex-col items-center text-center pb-6 border-b border-zinc-800">
                    <div className="w-24 h-24 rounded-[2rem] bg-zinc-950 flex items-center justify-center border-4 border-lime-400 overflow-hidden shadow-xl shadow-lime-400/10 mb-4">
                      {newClient.avatar_url ? (
                        <img src={newClient.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-10 h-10 text-zinc-500" />
                      )}
                    </div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tight">{newClient.full_name || 'Sin Nombre'}</h3>
                    <p className="text-sm font-mono text-lime-400 font-bold mt-1">{newClient.email || 'sin@email.com'}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-lime-400">
                        <Cake className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">Fecha Nacimiento</p>
                        <p className="text-xs font-bold text-white mt-0.5 font-mono">
                          {newClient.birth_date ? newClient.birth_date : 'Sin Registrar'}
                        </p>
                      </div>
                    </div>

                    <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-lime-400">
                        <User className="w-5 h-5 text-amber-400" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">Cédula / Documento</p>
                        <p className="text-xs font-bold text-white mt-0.5 font-mono">
                          {newClient.cedula ? newClient.cedula : 'Sin Registrar'}
                        </p>
                      </div>
                    </div>

                    <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-lime-400">
                        <Phone className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">Teléfono / WhatsApp</p>
                        <p className="text-xs font-bold text-white mt-0.5 font-mono">
                          {newClient.phone ? newClient.phone : 'Sin Registrar'}
                        </p>
                      </div>
                    </div>

                    <div className="bg-zinc-955 p-4 rounded-2xl border border-zinc-800 col-span-2 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-lime-400">
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <p className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">Coach Responsable</p>
                        <p className="text-sm font-bold text-zinc-200 mt-0.5">
                          {selectedClient?.coach_id && coaches.find(c => c.id === selectedClient.coach_id)
                            ? coaches.find(c => c.id === selectedClient.coach_id).full_name 
                            : 'Sin Asignar'}
                        </p>
                      </div>
                    </div>

                    {selectedClient?.subscriptions?.[0] && (
                      <div className="bg-zinc-955 p-4 rounded-2xl border border-zinc-800 col-span-2 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-lime-400">
                          <CreditCard className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">Estado Membresía</p>
                          <p className="text-xs font-black text-white mt-0.5 uppercase tracking-wide flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] ${
                              selectedClient.subscriptions[0].status === 'active' ? 'bg-lime-400 text-black' : 'bg-red-400/20 text-red-400'
                            }`}>
                              {selectedClient.subscriptions[0].status === 'active' ? 'Activo' : 'Inactivo'}
                            </span>
                            <span className="text-zinc-400 font-bold">
                              {selectedClient.subscriptions[0].plan_type === 'yearly' ? 'Plan Anual' : 
                               selectedClient.subscriptions[0].plan_type === 'biweekly' ? 'Plan 15 Días' :
                               selectedClient.subscriptions[0].plan_type === 'daily' ? 'Pase por Día' :
                               selectedClient.subscriptions[0].plan_type === 'hourly' ? 'Por Horas' : 'Plan Mensual'}
                            </span>
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button 
                      onClick={() => {
                        setIsViewMode(false);
                        setIsEditMode(true);
                      }}
                      className="w-full bg-zinc-800 hover:bg-zinc-700 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest transition-all hover:scale-[1.02] active:scale-95 border border-zinc-700 cursor-pointer"
                    >
                      Editar Información
                    </button>
                    <button 
                      onClick={() => {
                        setIsModalOpen(false);
                        resetForm();
                      }}
                      className="w-1/3 bg-transparent hover:bg-zinc-850 text-zinc-400 hover:text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest transition-all active:scale-95 border border-zinc-800 cursor-pointer"
                    >
                      Cerrar
                    </button>
                  </div>
                </div>
              ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
                <AnimatePresence>
                  {error && (
                    <motion.div 
                      key="clients-form-error"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-xs font-bold italic"
                    >
                      ⚠️ {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="grid grid-cols-1 gap-4">
                  {/* Selección de Avatar */}
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Seleccionar Foto de Perfil</label>
                    <div className="flex flex-wrap gap-2 p-2 bg-zinc-950 rounded-2xl border border-zinc-800">
                      {/* Upload Button */}
                      <label className="relative w-11 h-11 rounded-xl border-2 border-dashed border-zinc-850 hover:border-lime-400 bg-zinc-900/50 flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95 group" title="Subir Foto de Perfil">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                        <Upload className="w-4 h-4 text-zinc-500 group-hover:text-lime-400 transition-colors" />
                      </label>

                      {['https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop'].map((url, index) => (
                        <button
                          key={index}
                          type="button"
                          onClick={() => setNewClient({...newClient, avatar_url: url})}
                          className={`relative w-11 h-11 rounded-xl overflow-hidden border-2 transition-all hover:scale-105 active:scale-95 ${
                            newClient.avatar_url === url 
                              ? 'border-lime-400 scale-105 shadow-lg shadow-lime-400/20' 
                              : 'border-transparent opacity-50 hover:opacity-100'
                          }`}
                        >
                          <img src={url} alt="" className="w-full h-full object-cover" />
                          {newClient.avatar_url === url && (
                            <div className="absolute inset-0 bg-lime-400/20 flex items-center justify-center">
                              <ShieldCheck className="w-4 h-4 text-lime-400" />
                            </div>
                          )}
                        </button>
                      ))}

                      {/* Custom uploaded image preview */}
                      {newClient.avatar_url && !['https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop'].includes(newClient.avatar_url) && (
                        <button
                          type="button"
                          onClick={() => setNewClient({...newClient, avatar_url: newClient.avatar_url})}
                          className={`relative w-11 h-11 rounded-xl overflow-hidden border-2 transition-all hover:scale-105 active:scale-95 ${
                            newClient.avatar_url 
                              ? 'border-lime-400 scale-105 shadow-lg shadow-lime-400/20' 
                              : 'border-transparent opacity-50 hover:opacity-100'
                          }`}
                          title="Foto de Perfil Subida"
                        >
                          <img src={newClient.avatar_url} alt="" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-lime-400/20 flex items-center justify-center">
                            <Camera className="w-4 h-4 text-lime-400" />
                          </div>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setNewClient({...newClient, avatar_url: ''})}
                        className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center transition-all ${
                          newClient.avatar_url === '' 
                            ? 'border-zinc-400 bg-zinc-800' 
                            : 'border-transparent bg-zinc-900 opacity-50 hover:opacity-100'
                        }`}
                      >
                        <User className="w-4 h-4 text-zinc-500" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Nombre Completo</label>
                    <input 
                      required
                      type="text" 
                      placeholder="Nombre del atleta"
                      className="w-full bg-zinc-950 border border-zinc-800 text-white px-4 py-2.5 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-xs"
                      value={newClient.full_name}
                      onChange={(e) => setNewClient({...newClient, full_name: e.target.value})}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Correo Electrónico</label>
                    <input 
                      required={!isEditMode}
                      type="email" 
                      placeholder="email@ejemplo.com"
                      disabled={isEditMode}
                      className="w-full bg-zinc-950 border border-zinc-800 text-white px-4 py-2.5 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                      value={newClient.email}
                      onChange={(e) => setNewClient({...newClient, email: e.target.value})}
                    />
                    {isEditMode && <p className="text-[8px] text-zinc-600 italic">El correo no se puede modificar</p>}
                  </div>

                  <div className="space-y-1.5 font-mono">
                    <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400 ml-1 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-lime-400" />
                      <span>Fecha de Nacimiento</span>
                    </label>
                    <input 
                      type="date" 
                      className="w-full bg-zinc-955 border border-zinc-800 text-white px-4 py-2.5 rounded-xl outline-none focus:border-lime-400 transition-all font-bold uppercase text-xs [color-scheme:dark]"
                      value={newClient.birth_date}
                      onChange={(e) => setNewClient({...newClient, birth_date: e.target.value})}
                    />
                  </div>

                  <div className="space-y-1.5 font-mono">
                    <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Número de Celular</label>
                    <input 
                      type="tel" 
                      placeholder="Ej: +52155XXXXXXXX"
                      className="w-full bg-zinc-955 border border-zinc-800 text-white px-4 py-2.5 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-xs"
                      value={newClient.phone || ''}
                      onChange={(e) => setNewClient({...newClient, phone: e.target.value})}
                    />
                  </div>

                  <div className="space-y-1.5 font-mono" key="client-form-cedula-input">
                    <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Cédula / Documento de Identidad</label>
                    <input 
                      type="text" 
                      placeholder="Ej: 10203040"
                      className="w-full bg-zinc-955 border border-zinc-800 text-white px-4 py-2.5 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-xs"
                      value={newClient.cedula || ''}
                      onChange={(e) => setNewClient({...newClient, cedula: e.target.value})}
                    />
                  </div>

                  {!isEditMode && (
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Contraseña Temporal</label>
                      <input
                        required
                        type="password"
                        placeholder="••••••••"
                        minLength={6}
                        className="w-full bg-zinc-955 border border-zinc-800 text-white px-4 py-2.5 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-xs"
                        value={newClient.password}
                        onChange={(e) => setNewClient({...newClient, password: e.target.value})}
                      />
                    </div>
                  )}

                  {isEditMode && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Nueva Contraseña (opcional)</label>
                        {selectedClient?.email && (
                          <button
                            type="button"
                            onClick={handleSendResetEmail}
                            disabled={isSendingReset}
                            className="text-[9px] font-bold text-lime-400 hover:text-lime-300 underline cursor-pointer disabled:opacity-50 flex items-center gap-1"
                          >
                            {isSendingReset ? 'Enviando enlace...' : 'Enviar enlace al correo'}
                          </button>
                        )}
                      </div>
                      <input
                        type="password"
                        placeholder="Dejar vacío para no cambiar"
                        minLength={6}
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-4 py-2.5 rounded-xl outline-none focus:border-lime-400 transition-all font-bold text-xs"
                        value={newClient.password}
                        onChange={(e) => setNewClient({...newClient, password: e.target.value})}
                      />
                      <div className="flex items-center justify-between">
                        <p className="text-[8px] text-zinc-600 italic">Escribe una contraseña para actualizarla o envía el enlace</p>
                        <button
                          type="button"
                          onClick={() => setShowSqlHelp(!showSqlHelp)}
                          className="text-[8px] text-zinc-500 hover:text-zinc-400 underline cursor-pointer"
                        >
                          {showSqlHelp ? 'Ocultar ayuda SQL' : '¿Cambio directo?'}
                        </button>
                      </div>
                      {showSqlHelp && (
                        <div className="p-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-[9px] text-zinc-400 space-y-1">
                          <p className="font-semibold text-lime-400">⚡ Actualización directa instantánea:</p>
                          <p>Para cambiar contraseñas directamente en la plataforma sin que el usuario tenga que abrir su email, ejecuta el archivo <code>ADMIN_UPDATE_PASSWORD.sql</code> en el SQL Editor de tu proyecto Supabase.</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-4" key="clients-submit-container">
                  <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 bg-lime-400 text-black py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-lime-500 transition-all active:scale-95 shadow-xl shadow-lime-400/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <span key="clients-submitting" className="flex items-center gap-2 select-none notranslate" translate="no">
                        <span className="w-3.5 h-3.5 border-2 border-black/20 border-t-black rounded-full animate-spin inline-block" />
                        <span>{isEditMode ? 'Guardando...' : 'Registrando...'}</span>
                      </span>
                    ) : (
                      <span key="clients-idle" className="flex items-center gap-2 select-none notranslate" translate="no">
                        <UserPlus className="w-4 h-4" />
                        <span>{isEditMode ? 'Guardar' : 'Registrar'}</span>
                      </span>
                    )}
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      resetForm();
                    }}
                    className="w-1/3 bg-zinc-800 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-zinc-700 transition-all active:scale-95 cursor-pointer flex items-center justify-center"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal de Confirmación de Eliminación */}
      <AnimatePresence>
        {isDeleteModalOpen && clientToDelete && (
          <motion.div
            key="delete-client-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-[0_30px_100px_rgba(0,0,0,0.8)]"
            >
              <div className="p-8 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center border border-red-500/20">
                    <Trash2 className="w-7 h-7 text-red-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-white italic uppercase tracking-tighter">
                      Eliminar Cliente
                    </h2>
                    <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">
                      Esta acción no se puede deshacer
                    </p>
                  </div>
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
                  <p className="text-zinc-400 text-sm">
                    ¿Estás seguro de eliminar a <span className="text-white font-bold">{clientToDelete.full_name || clientToDelete.email}</span>?
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setIsDeleteModalOpen(false);
                      setClientToDelete(null);
                    }}
                    className="flex-1 bg-zinc-800 text-white py-3.5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-zinc-700 transition-all active:scale-95 border border-zinc-700"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={confirmDeleteClient}
                    disabled={updatingId === clientToDelete.id}
                    className="flex-1 bg-red-500 text-white py-3.5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-red-600 transition-all active:scale-95 shadow-xl shadow-red-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {updatingId === clientToDelete.id ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                        Eliminando...
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4" />
                        Eliminar
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal de Confirmación de Desactivación de Membresía */}
      <AnimatePresence>
        {isDeactivateModalOpen && clientForDeactivate && (
          <motion.div
            key="deactivate-client-membership-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-[0_30px_100px_rgba(0,0,0,0.8)]"
            >
              <div className="p-8 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center border border-red-500/20">
                    <AlertTriangle className="w-7 h-7 text-red-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-white italic uppercase tracking-tighter">
                      Desactivar Membresía
                    </h2>
                    <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">
                      Se cancelará de forma inmediata
                    </p>
                  </div>
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-2">
                  <p className="text-zinc-400 text-sm">
                    ¿Estás seguro de desactivar la membresía de <span className="text-white font-bold">{clientForDeactivate.full_name || clientForDeactivate.email}</span>?
                  </p>
                  <p className="text-xs text-red-400 italic">
                    El atleta no podrá realizar más entrenamientos o validar su ingreso en la app móvil.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setIsDeactivateModalOpen(false);
                      setClientForDeactivate(null);
                    }}
                    className="flex-1 bg-zinc-800 text-white py-3.5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-zinc-700 transition-all active:scale-95 border border-zinc-700 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={async () => {
                      if (!clientForDeactivate) return;
                      setUpdatingId(clientForDeactivate.id);
                      try {
                        await adminService.updateSubscription(clientForDeactivate.id, 'cancelled', 0);
                        await loadClients();
                        toast('Membresía desactivada correctamente.', 'success');
                      } catch (e: any) {
                        toast(e.message || 'Error al desactivar la membresía', 'error');
                      } finally {
                        setUpdatingId(null);
                        setIsDeactivateModalOpen(false);
                        setClientForDeactivate(null);
                      }
                    }}
                    disabled={updatingId === clientForDeactivate.id}
                    className="flex-1 bg-red-500 text-white py-3.5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-red-600 transition-all active:scale-95 shadow-xl shadow-red-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {updatingId === clientForDeactivate.id ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                        Desactivando...
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4" />
                        Desactivar
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal de Activación de Suscripción */}
      <AnimatePresence>
        {isSubscriptionModalOpen && selectedClientForSubscription && (
          <motion.div
            key="subscription-client-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[115] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-[0_30px_100px_rgba(0,0,0,0.8)]"
            >
              <div className="p-8 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-lime-400/10 flex items-center justify-center border border-lime-400/20">
                    <CreditCard className="w-7 h-7 text-lime-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-white italic uppercase tracking-tighter">
                      Activar Suscripción
                    </h2>
                    <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">
                      {selectedClientForSubscription.full_name || selectedClientForSubscription.email}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1 block mb-2">Tipo de Plan</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSubscriptionPlan('monthly');
                          setPaymentAmount('15');
                        }}
                        className={`p-3 rounded-2xl border-2 transition-all ${
                          subscriptionPlan === 'monthly'
                            ? 'border-lime-400 bg-lime-400/10'
                            : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                        }`}
                      >
                        <div className="text-sm font-black text-white">Mensual</div>
                        <div className="text-[10px] text-zinc-400">$15/mes</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSubscriptionPlan('biweekly');
                          setPaymentAmount('10');
                        }}
                        className={`p-3 rounded-2xl border-2 transition-all ${
                          subscriptionPlan === 'biweekly'
                            ? 'border-lime-400 bg-lime-400/10'
                            : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                        }`}
                      >
                        <div className="text-sm font-black text-white">15 Días</div>
                        <div className="text-[10px] text-zinc-400">Quincenal</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSubscriptionPlan('daily');
                          setPaymentAmount('5');
                        }}
                        className={`p-3 rounded-2xl border-2 transition-all ${
                          subscriptionPlan === 'daily'
                            ? 'border-lime-400 bg-lime-400/10'
                            : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                        }`}
                      >
                        <div className="text-sm font-black text-white">Por Día</div>
                        <div className="text-[10px] text-zinc-400">Pase Diario</div>
                      </button>
                    </div>
                  </div>

                  {subscriptionPlan === 'daily' && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-2 bg-zinc-950 p-4 rounded-2xl border border-zinc-800"
                    >
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1 block">Número de Días</label>
                      <div className="flex items-center gap-3">
                        <input
                          type="number"
                          value={dailyDays}
                          onChange={(e) => setDailyDays(e.target.value)}
                          min="1"
                          max="30"
                          className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-white font-bold focus:outline-none focus:border-lime-400 transition-all"
                        />
                        <span className="text-sm text-zinc-400 font-black uppercase italic">Días totales</span>
                      </div>
                      <p className="text-[9px] text-zinc-500 italic uppercase font-medium">La membresía vencerá a las 23:59 del último día contratado.</p>
                    </motion.div>
                  )}

                  <div>
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1 block mb-2">Método de Pago</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('cash')}
                        className={`p-4 rounded-2xl border-2 transition-all flex items-center justify-center gap-2 ${
                          paymentMethod === 'cash'
                            ? 'border-lime-400 bg-lime-400/10'
                            : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                        }`}
                      >
                        <DollarSign className="w-5 h-5" />
                        <span className="text-sm font-bold text-white">Efectivo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('transfer')}
                        className={`p-4 rounded-2xl border-2 transition-all flex items-center justify-center gap-2 ${
                          paymentMethod === 'transfer'
                            ? 'border-lime-400 bg-lime-400/10'
                            : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                        }`}
                      >
                        <CreditCard className="w-5 h-5" />
                        <span className="text-sm font-bold text-white">Transferencia</span>
                      </button>
                    </div>
                  </div>

                   <div>
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 ml-1 flex items-center gap-1.5 mb-2">
                      <Calendar className="w-3.5 h-3.5 text-lime-400" />
                      <span>Fecha de Inicio / Pago</span>
                    </label>
                    <input
                      type="date"
                      value={subscriptionStartDate}
                      onChange={(e) => setSubscriptionStartDate(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white font-bold text-base focus:outline-none focus:border-lime-400 transition-all [color-scheme:dark]"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1 block mb-2">Monto a Pagar (COP)</label>
                    <input
                      type="number"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      min="0"
                      step="0.01"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white font-bold text-lg focus:outline-none focus:border-lime-400 transition-all"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-400 text-sm">Total a pagar:</span>
                    <span className="text-2xl font-black text-white">
                      ${Number(paymentAmount).toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setIsSubscriptionModalOpen(false);
                      setSelectedClientForSubscription(null);
                      setSubscriptionPlan('monthly');
                      setPaymentMethod('cash');
                      setPaymentAmount('15');
                      setDailyDays('1');
                      setSubscriptionStartDate(new Date().toISOString().split('T')[0]);
                    }}
                    className="flex-1 bg-zinc-800 text-white py-3.5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-zinc-700 transition-all active:scale-95 border border-zinc-700"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleActivateSubscription}
                    disabled={updatingId === selectedClientForSubscription.id}
                    className="flex-1 bg-lime-400 text-black py-3.5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-lime-500 transition-all active:scale-95 shadow-xl shadow-lime-400/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {updatingId === selectedClientForSubscription.id ? (
                      <>
                        <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                        Activando...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Activar
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
