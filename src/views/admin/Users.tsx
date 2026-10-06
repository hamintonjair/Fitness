import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { settingsService } from '../../services/settingsService';
import { useToastStore } from '../../store/useToastStore';
import { ShieldCheck, ShieldAlert, User, MoreHorizontal, Search, Plus, X, UserPlus, Edit, Trash2, Phone, Cake, Eye, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function Users() {
  const toast = useToastStore((s) => s.show);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [appSettings, setAppSettings] = useState<any>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isViewMode, setIsViewMode] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<any>(null);

  const [newMember, setNewMember] = useState({
    email: '',
    full_name: '',
    role: 'recepcionista' as 'admin' | 'recepcionista' | 'coach',
    password: '',
    avatar_url: '',
    goal: '',
    fitness_level: 'beginner',
    specialization: '',
    birth_date: '',
    phone: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [showSqlHelp, setShowSqlHelp] = useState(false);

  const handleSendResetEmail = async () => {
    if (!selectedUser?.email) {
      toast('El usuario no tiene un correo registrado', 'error');
      return;
    }
    setIsSendingReset(true);
    try {
      await adminService.sendPasswordResetEmail(selectedUser.email);
      toast(`Enlace de restablecimiento enviado exitosamente a ${selectedUser.email}`, 'success', 6000);
    } catch (err: any) {
      toast(err.message || 'Error al enviar el enlace de restablecimiento', 'error');
    } finally {
      setIsSendingReset(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [userData, settings] = await Promise.all([
        adminService.getStaff(),
        settingsService.getSettings()
      ]);
      setProfiles(userData || []);
      setAppSettings(settings);
    } catch (error: any) {
      console.error('Error loading staff/settings:', error);
      toast(error.message || 'Error al cargar los datos', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function loadUsers() {
    try {
      const data = await adminService.getStaff();
      setProfiles(data || []);
    } catch (error: any) {
      console.error('Error loading staff:', error);
      toast(error.message || 'Error al cargar el staff', 'error');
    }
  }

  const handleDeleteUser = async (user: any) => {
    if (user.role === 'admin') {
      toast('No se puede eliminar a un administrador por seguridad.', 'error');
      return;
    }

    if (user.role === 'coach') {
      setUpdatingId(user.id);
      try {
        const hasAthletes = await adminService.coachHasAssignedAthletes(user.id);
        if (hasAthletes) {
          toast('Operación denegada: Este entrenador tiene actualmente atletas asignados. Debes reasignar o desvincular sus atletas antes de eliminar el entrenador.', 'error');
          return;
        }
      } catch (err: any) {
        console.error('Error validation coach assignees:', err);
      } finally {
        setUpdatingId(null);
      }
    }

    setUserToDelete(user);
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;

    setUpdatingId(userToDelete.id);
    try {
      if (userToDelete.role === 'coach') {
        const hasAthletes = await adminService.coachHasAssignedAthletes(userToDelete.id);
        if (hasAthletes) {
          toast('Operación denegada: El entrenador posee atletas asignados en este momento.', 'error');
          setIsDeleteModalOpen(false);
          setUserToDelete(null);
          return;
        }
      }

      await adminService.deleteUser(userToDelete.id);
      await loadUsers();
      toast('Usuario eliminado correctamente.', 'success');
      setIsDeleteModalOpen(false);
      setUserToDelete(null);
    } catch (error: any) {
      console.error('Error deleting user:', error);
      toast(error.message || 'Error al eliminar el usuario', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleEditClick = (user: any) => {
    setSelectedUser(user);
    setNewMember({
      email: user.email || '',
      full_name: user.full_name || '',
      role: user.role,
      password: '', 
      avatar_url: user.avatar_url || '',
      goal: user.goal || '',
      fitness_level: user.fitness_level || 'beginner',
      specialization: user.specialization || '',
      birth_date: user.birth_date || '',
      phone: user.phone || ''
    });
    setIsEditMode(true);
    setIsModalOpen(true);
  };

  const handleViewClick = (user: any) => {
    setSelectedUser(user);
    setNewMember({
      email: user.email || '',
      full_name: user.full_name || '',
      role: user.role,
      password: '', 
      avatar_url: user.avatar_url || '',
      goal: user.goal || '',
      fitness_level: user.fitness_level || 'beginner',
      specialization: user.specialization || '',
      birth_date: user.birth_date || '',
      phone: user.phone || ''
    });
    setIsEditMode(true);
    setIsViewMode(true);
    setIsModalOpen(true);
  };

  const handleRoleUpdate = async (userId: string, currentRole: string) => {
    const roles: ('admin' | 'recepcionista' | 'coach')[] = ['admin', 'recepcionista', 'coach'];
    const currentIndex = roles.indexOf(currentRole as any);
    const nextIndex = (currentIndex + 1) % roles.length;
    let newRole = roles[nextIndex];
    
    if (!confirm(`¿Estás seguro de cambiar el rol a ${newRole.toUpperCase()}?`)) return;
    
    setUpdatingId(userId);
    try {
      await adminService.updateUserRole(userId, newRole);
      await loadUsers();
      toast(`Rol actualizado a ${newRole === 'admin' ? 'administrador' : 'recepcionista'}.`, 'success');
    } catch (error: any) {
      console.error('Error updating role:', error);
      toast(error.message || 'Error al actualizar el rol', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    // Validaciones
    if (!newMember.full_name.trim()) {
      setError('El nombre completo es obligatorio');
      return;
    }

    if (!isEditMode && !newMember.email.trim()) {
      setError('El correo es obligatorio');
      return;
    }

    const minLen = appSettings?.min_password_length || 6;
    if (!isEditMode && newMember.password.length < minLen) {
      setError(`La contraseña debe tener al menos ${minLen} caracteres`);
      return;
    }

    if (!isEditMode && !newMember.email.includes('@')) {
      setError('El correo debe ser válido');
      return;
    }

    if (isEditMode && newMember.password && newMember.password.length < minLen) {
      setError(`La nueva contraseña debe tener al menos ${minLen} caracteres`);
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      if (isEditMode && selectedUser) {
        // Actualizar perfil
        await adminService.updateProfile(selectedUser.id, {
          full_name: newMember.full_name,
          role: newMember.role,
          avatar_url: newMember.avatar_url,
          specialization: newMember.role === 'coach' ? newMember.specialization : null,
          birth_date: newMember.birth_date || null,
          phone: newMember.phone || null
        });

        let passwordChanged = false;
        if (newMember.password && newMember.password.trim()) {
          try {
            const pwdRes = await adminService.updateUserPassword(
              selectedUser.id,
              newMember.password,
              selectedUser.email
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
        const staff = await adminService.createStaff(
          newMember.email,
          newMember.full_name,
          newMember.role as any,
          newMember.avatar_url,
          newMember.password,
          newMember.role === 'coach' ? newMember.specialization : undefined
        );
        if (staff?.id && (newMember.birth_date || newMember.phone)) {
          await adminService.updateProfile(staff.id, {
            birth_date: newMember.birth_date || null,
            phone: newMember.phone || null
          });
        }
        toast('Miembro del staff registrado correctamente.', 'success');
      }

      await loadUsers();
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

  const resetForm = () => {
    setNewMember({ 
      email: '', 
      full_name: '', 
      role: 'recepcionista', 
      password: '',
      avatar_url: '',
      goal: '', 
      fitness_level: 'beginner',
      specialization: '',
      birth_date: '',
      phone: ''
    });
    setIsEditMode(false);
    setIsViewMode(false);
    setSelectedUser(null);
    setError(null);
  };

  const filteredUsers = profiles.filter(profile =>
    profile.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    profile.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const AVATAR_OPTIONS = [
    'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop',
  ];

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-white italic uppercase tracking-tighter">
            Staff de la <span className="text-lime-400">Empresa</span>
          </h1>
          <p className="text-zinc-500 font-medium italic mt-1">Gestión de administradores, recepcionistas y entrenadores</p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
          <div className="relative group w-full sm:w-auto sm:flex-1 sm:min-w-[12rem] sm:max-w-xs">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Search className="w-5 h-5 text-zinc-500 group-focus-within:text-lime-400 transition-colors" />
            </div>
            <input
              type="text"
              placeholder="Buscar staff..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full md:w-64 bg-zinc-900 border border-zinc-800 text-white pl-12 pr-4 py-3 rounded-2xl focus:outline-none focus:border-lime-400 transition-all font-medium placeholder:text-zinc-700"
            />
          </div>
          <button
            onClick={() => {
              resetForm();
              setIsModalOpen(true);
            }}
            className="w-full sm:w-auto shrink-0 bg-lime-400 text-black font-black uppercase text-xs px-8 py-3.5 rounded-2xl flex items-center justify-center gap-2 hover:bg-lime-500 transition-all active:scale-95 shadow-xl shadow-lime-400/20"
          >
            <UserPlus className="w-4 h-4" />
            Nuevo Miembro
          </button>
        </div>
      </div>

      <div className="min-w-0 bg-zinc-900 border border-zinc-800 rounded-[2.5rem] overflow-hidden shadow-2xl shadow-black/50">
        <div className="overflow-x-auto bg-zinc-900">
          <table className="w-full min-w-[640px] text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950/50">
                <th className="px-8 py-6 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Usuario</th>
                <th className="px-8 py-6 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Rol / Acceso</th>
                <th className="px-8 py-6 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Membresía</th>
                <th className="px-8 py-6 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Estado</th>
                <th className="px-8 py-6 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em] text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={5} className="px-8 py-8 h-24 bg-zinc-900/50" />
                  </tr>
                ))
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <p className="text-zinc-500 font-medium italic">No se encontró personal registrado</p>
                  </td>
                </tr>
              ) : paginatedUsers.map((profile) => (
                  <tr 
                    key={profile.id} 
                    className="hover:bg-zinc-800/20 transition-colors group"
                  >
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-zinc-800 flex items-center justify-center border border-zinc-700 overflow-hidden shadow-lg shadow-black/20">
                          {profile.avatar_url ? (
                            <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <User className="w-6 h-6 text-zinc-500" />
                          )}
                        </div>
                        <div>
                          <p className="text-base font-bold text-white group-hover:text-lime-400 transition-colors">{profile.full_name || 'Staff'}</p>
                          <p className="text-xs text-zinc-500 font-medium select-all">{profile.email}</p>
                          {(profile.birth_date || profile.phone) && (
                            <div className="flex flex-wrap items-center gap-2 mt-1.5 font-mono">
                              {profile.birth_date && (
                                <span className="inline-flex items-center gap-1 bg-zinc-950/50 border border-zinc-800 text-[9px] text-zinc-400 px-2 py-0.5 rounded-md" title="Fecha de Nacimiento">
                                  <Cake className="w-3 h-3 text-lime-400" />
                                  {profile.birth_date}
                                </span>
                              )}
                              {profile.phone && (
                                <span className="inline-flex items-center gap-1 bg-zinc-950/50 border border-zinc-800 text-[9px] text-zinc-400 px-2 py-0.5 rounded-md" title="Teléfono / Celular">
                                  <Phone className="w-3 h-3 text-cyan-400" />
                                  {profile.phone}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <button 
                        onClick={() => handleRoleUpdate(profile.id, profile.role)}
                        disabled={updatingId === profile.id}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95 disabled:opacity-50 cursor-pointer ${
                          profile.role === 'admin' 
                            ? 'bg-purple-400/10 text-purple-400 border border-purple-400/20 shadow-lg shadow-purple-500/5' 
                            : profile.role === 'coach'
                            ? 'bg-lime-400/10 text-lime-400 border border-lime-400/20 shadow-lg shadow-lime-500/5'
                            : 'bg-blue-400/10 text-blue-400 border border-blue-400/20 shadow-lg shadow-blue-500/5'
                        }`}
                      >
                        {profile.role === 'admin' ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                        {profile.role}
                      </button>
                    </td>
                    <td className="px-8 py-6">
                      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-[11px] font-black uppercase tracking-wider bg-purple-400/10 text-purple-400 shadow-lg shadow-purple-500/5">
                        <div className="w-2 h-2 rounded-full bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,0.6)]" />
                        Acceso Total
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex flex-col gap-0.5">
                        <p className="text-sm font-mono font-bold text-zinc-200 uppercase">
                          Permanente
                        </p>
                        <p className="text-[10px] text-zinc-600 uppercase font-black tracking-widest text-wrap">Equipo Interno</p>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-3">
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
                          onClick={() => handleDeleteUser(profile)}
                          disabled={updatingId === profile.id || profile.role === 'admin'}
                          className="inline-flex items-center justify-center p-2 rounded-xl transition-all hover:scale-105 active:scale-95 disabled:opacity-50 cursor-pointer bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
            Mostrando {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, filteredUsers.length)} de {filteredUsers.length} usuarios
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

      {/* Modal Nuevo Miembro */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            key="add-edit-member-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-lg rounded-[2.5rem] overflow-hidden shadow-[0_30px_100px_rgba(0,0,0,0.8)]"
            >
              <div className="p-8 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
                <div>
                  <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter">
                    {isViewMode ? 'Ficha del Personal' : isEditMode ? 'Editar Miembro' : 'Añadir Miembro'}
                  </h2>
                  <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">
                    {isViewMode ? 'Visualización completa de información' : isEditMode ? 'Actualizar información del personal' : 'Registrar personal interno'}
                  </p>
                </div>
                <button onClick={() => {
                  setIsModalOpen(false);
                  resetForm();
                }} className="p-2 hover:bg-zinc-800 rounded-xl transition-colors">
                  <X className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              {isViewMode ? (
                <div className="p-8 space-y-6">
                  {/* Vista de Ficha de Personal */}
                  <div className="flex flex-col items-center text-center pb-6 border-b border-zinc-800">
                    <div className="w-24 h-24 rounded-[2rem] bg-zinc-950 flex items-center justify-center border-4 border-lime-400 overflow-hidden shadow-xl shadow-lime-400/10 mb-4">
                      {newMember.avatar_url ? (
                        <img src={newMember.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-10 h-10 text-zinc-500" />
                      )}
                    </div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tight">{newMember.full_name || 'Sin Nombre'}</h3>
                    <p className="text-sm font-mono text-lime-400 font-bold mt-1">{newMember.email || 'sin@email.com'}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-lime-400">
                        <Cake className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">Fecha Nacimiento</p>
                        <p className="text-xs font-bold text-white mt-0.5 font-mono">
                          {newMember.birth_date ? newMember.birth_date : 'Sin Registrar'}
                        </p>
                      </div>
                    </div>

                    <div className="bg-zinc-955 p-4 rounded-2xl border border-zinc-800 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-lime-400">
                        <Phone className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">Teléfono / WhatsApp</p>
                        <p className="text-xs font-bold text-white mt-0.5 font-mono">
                          {newMember.phone ? newMember.phone : 'Sin Registrar'}
                        </p>
                      </div>
                    </div>

                    <div className="bg-zinc-955 p-4 rounded-2xl border border-zinc-800 col-span-2 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-lime-400">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <p className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">Rol de Acceso</p>
                        <p className="text-sm font-bold text-zinc-200 mt-0.5 capitalize">
                          {newMember.role}
                        </p>
                      </div>
                    </div>

                    {newMember.role === 'coach' && newMember.specialization && (
                      <div className="bg-zinc-955 p-4 rounded-2xl border border-zinc-800 col-span-2 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-lime-400">
                          <Plus className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">Especialidad</p>
                          <p className="text-xs font-bold text-white mt-0.5">
                            {newMember.specialization}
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
              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <AnimatePresence>
                  {error && (
                    <motion.div 
                      key="users-form-error"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-xs font-bold italic"
                    >
                      ⚠️ {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Selección de Avatar */}
                  <div className="md:col-span-2 space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Seleccionar Foto de Perfil</label>
                    <div className="flex flex-wrap gap-4 p-4 bg-zinc-950 rounded-3xl border border-zinc-800">
                      {AVATAR_OPTIONS.map((url, index) => (
                        <button
                          key={index}
                          type="button"
                          onClick={() => setNewMember({...newMember, avatar_url: url})}
                          className={`relative w-16 h-16 rounded-2xl overflow-hidden border-4 transition-all hover:scale-110 active:scale-95 ${
                            newMember.avatar_url === url 
                              ? 'border-lime-400 scale-110 shadow-lg shadow-lime-400/20' 
                              : 'border-transparent opacity-40 hover:opacity-100'
                          }`}
                        >
                          <img src={url} alt="" className="w-full h-full object-cover" />
                          {newMember.avatar_url === url && (
                            <div className="absolute inset-0 bg-lime-400/20 flex items-center justify-center">
                              <ShieldCheck className="w-6 h-6 text-lime-400" />
                            </div>
                          )}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setNewMember({...newMember, avatar_url: ''})}
                        className={`w-16 h-16 rounded-2xl border-4 flex items-center justify-center transition-all ${
                          newMember.avatar_url === '' 
                            ? 'border-zinc-400 bg-zinc-800' 
                            : 'border-transparent bg-zinc-900 opacity-40 hover:opacity-100'
                        }`}
                      >
                        <User className="w-6 h-6 text-zinc-500" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Nombre Completo</label>
                    <input 
                      required
                      type="text" 
                      placeholder="Nombre del miembro"
                      className="w-full bg-zinc-950 border border-zinc-800 text-white px-6 py-4 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold"
                      value={newMember.full_name}
                      onChange={(e) => setNewMember({...newMember, full_name: e.target.value})}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Rol de Acceso</label>
                    <select 
                      className="w-full bg-zinc-950 border border-zinc-800 text-white px-6 py-4 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold appearance-none"
                      value={newMember.role}
                      onChange={(e) => setNewMember({...newMember, role: e.target.value as any})}
                    >
                      <option value="recepcionista">Recepcionista</option>
                      <option value="coach">Entrenador (Coach)</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </div>

                  {newMember.role === 'coach' && (
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Especialidad (Coach)</label>
                      <input 
                        type="text" 
                        placeholder="Ej: Crossfit, Hiit, Powerlifting"
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-6 py-4 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold"
                        value={newMember.specialization}
                        onChange={(e) => setNewMember({...newMember, specialization: e.target.value})}
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Correo Corporativo</label>
                    <input 
                      required={!isEditMode}
                      type="email" 
                      placeholder="email@empresa.com"
                      disabled={isEditMode}
                      className="w-full bg-zinc-950 border border-zinc-800 text-white px-6 py-4 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                      value={newMember.email}
                      onChange={(e) => setNewMember({...newMember, email: e.target.value})}
                    />
                    {isEditMode && <p className="text-[9px] text-zinc-600 italic">El correo no se puede modificar</p>}
                  </div>

                  <div className="space-y-2 font-mono">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 ml-1 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-lime-400" />
                      <span>Fecha de Nacimiento</span>
                    </label>
                    <input 
                      type="date" 
                      className="w-full bg-zinc-955 border border-zinc-800 text-white px-6 py-4 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold uppercase [color-scheme:dark]"
                      value={newMember.birth_date}
                      onChange={(e) => setNewMember({...newMember, birth_date: e.target.value})}
                    />
                  </div>

                  <div className="space-y-2 font-mono">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Número de Celular</label>
                    <input 
                      type="tel" 
                      placeholder="Ej: +52155XXXXXXXX"
                      className="w-full bg-zinc-955 border border-zinc-800 text-white px-6 py-4 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold"
                      value={newMember.phone || ''}
                      onChange={(e) => setNewMember({...newMember, phone: e.target.value})}
                    />
                  </div>

                  {!isEditMode && (
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Contraseña Temporal</label>
                      <input
                        required
                        type="password"
                        placeholder="••••••••"
                        minLength={6}
                        className="w-full bg-zinc-955 border border-zinc-800 text-white px-6 py-4 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold"
                        value={newMember.password}
                        onChange={(e) => setNewMember({...newMember, password: e.target.value})}
                      />
                    </div>
                  )}

                  {isEditMode && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Nueva Contraseña (opcional)</label>
                        {selectedUser?.email && (
                          <button
                            type="button"
                            onClick={handleSendResetEmail}
                            disabled={isSendingReset}
                            className="text-[10px] font-bold text-lime-400 hover:text-lime-300 underline cursor-pointer disabled:opacity-50 flex items-center gap-1"
                          >
                            {isSendingReset ? 'Enviando enlace...' : 'Enviar enlace al correo'}
                          </button>
                        )}
                      </div>
                      <input
                        type="password"
                        placeholder="Dejar vacío para no cambiar"
                        minLength={6}
                        className="w-full bg-zinc-950 border border-zinc-800 text-white px-6 py-4 rounded-2xl outline-none focus:border-lime-400 transition-all font-bold"
                        value={newMember.password}
                        onChange={(e) => setNewMember({...newMember, password: e.target.value})}
                      />
                      <div className="flex items-center justify-between">
                        <p className="text-[9px] text-zinc-600 italic">Escribe una contraseña para actualizarla o envía el enlace</p>
                        <button
                          type="button"
                          onClick={() => setShowSqlHelp(!showSqlHelp)}
                          className="text-[9px] text-zinc-500 hover:text-zinc-400 underline cursor-pointer"
                        >
                          {showSqlHelp ? 'Ocultar ayuda SQL' : '¿Cambio directo?'}
                        </button>
                      </div>
                      {showSqlHelp && (
                        <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl text-[10px] text-zinc-400 space-y-1">
                          <p className="font-semibold text-lime-400">⚡ Actualización directa instantánea:</p>
                          <p>Para cambiar contraseñas directamente en la plataforma sin que el usuario deba abrir su correo, ejecuta el archivo <code>ADMIN_UPDATE_PASSWORD.sql</code> en el SQL Editor de tu proyecto Supabase.</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-4" key="users-submit-container">
                  <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-lime-400 text-black py-4 rounded-2xl font-black uppercase text-sm tracking-widest hover:bg-lime-500 transition-all active:scale-95 shadow-xl shadow-lime-400/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                  >
                    {isSubmitting ? (
                      <span key="users-submitting" className="flex items-center gap-3 select-none notranslate" translate="no">
                        <span className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin inline-block" />
                        <span>{isEditMode ? 'Actualizando...' : 'Registrando...'}</span>
                      </span>
                    ) : (
                      <span key="users-idle" className="flex items-center gap-3 select-none notranslate" translate="no">
                        <UserPlus className="w-5 h-5" />
                        <span>{isEditMode ? 'Actualizar Miembro' : 'Registrar Miembro del Staff'}</span>
                      </span>
                    )}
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
        {isDeleteModalOpen && userToDelete && (
          <motion.div
            key="delete-member-modal"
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
                      Eliminar Usuario
                    </h2>
                    <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">
                      Esta acción no se puede deshacer
                    </p>
                  </div>
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
                  <p className="text-zinc-400 text-sm">
                    ¿Estás seguro de eliminar a <span className="text-white font-bold">{userToDelete.full_name || userToDelete.email}</span>?
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setIsDeleteModalOpen(false);
                      setUserToDelete(null);
                    }}
                    className="flex-1 bg-zinc-800 text-white py-3.5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-zinc-700 transition-all active:scale-95 border border-zinc-700"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={confirmDeleteUser}
                    disabled={updatingId === userToDelete.id}
                    className="flex-1 bg-red-500 text-white py-3.5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-red-600 transition-all active:scale-95 shadow-xl shadow-red-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {updatingId === userToDelete.id ? (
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
    </div>
  );
}

