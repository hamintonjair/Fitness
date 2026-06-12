
import React from 'react';
import { Outlet } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { SystemSettings } from '../../services/settingsService';
import { motion } from 'motion/react';
import { AlertTriangle, MessageCircle } from 'lucide-react';

interface ProtectedMobileRouteProps {
  appSettings?: SystemSettings | null;
}

export const ProtectedMobileRoute: React.FC<ProtectedMobileRouteProps> = ({ appSettings }) => {
  const { profile, signOut, user } = useAuthStore();
  const isParticular = localStorage.getItem("flexflow-experience-type") === "particular" || user?.user_metadata?.user_type === "particular";
  const isStaff = profile?.role === 'admin' || profile?.role === 'recepcionista' || profile?.role === 'coach';
  
  // Calculate if the subscription has expired or is missing
  const subscriptionEnd = profile?.subscription_end;
  const isSubscriptionExpired = subscriptionEnd 
    ? new Date(subscriptionEnd).getTime() <= Date.now()
    : true; // Bloquea si no tiene fecha de vencimiento configurada o si ya pasó
  
  // Is approved if it's a particular trial, staff, or active profile with non-expired subscription
  const hasActiveAccess = isParticular || isStaff || (profile?.status === 'active' && !isSubscriptionExpired);
  
  const whatsappNumber = appSettings?.contact_phone || '';
  const isExpiredRenewFlow = !isParticular && !isStaff && isSubscriptionExpired && profile?.status === 'active';
  
  const whatsappMessage = encodeURIComponent(
    isExpiredRenewFlow 
      ? "Hola, mi membresía ha vencido y me gustaría realizar el pago para renovarla."
      : "Hola, quisiera continuar con mi proceso de registro en el gimnasio."
  );
  const whatsappLink = whatsappNumber ? `https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${whatsappMessage}` : "#";

  if (!hasActiveAccess) {
    if (profile?.status === 'pending_approval') {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center p-8 text-center space-y-6 flex-col">
              <motion.div 
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="p-6 bg-zinc-900 border border-zinc-800 rounded-full"
              >
                <AlertTriangle className="w-12 h-12 text-amber-400" />
              </motion.div>
              <div className="space-y-4">
                <h2 className="text-2xl font-black uppercase text-white italic tracking-tighter">Cuenta Pendiente</h2>
                <p className="text-zinc-500 text-sm max-w-xs mx-auto">Tu registro está siendo revisado. Para completar el proceso y activar tu suscripción, por favor acércate a la recepción del GYM.</p>
              </div>
              {whatsappNumber && (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-lime-500 text-black font-black py-3 px-6 rounded-2xl text-xs uppercase tracking-widest hover:bg-lime-400 transition-all font-sans mt-4 flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  Contactar por WhatsApp
                </a>
              )}
              <button 
                onClick={() => signOut()}
                className="text-zinc-500 font-bold text-[10px] uppercase tracking-widest hover:text-red-400 transition-colors mt-4"
              >
                Cerrar Sesión
              </button>
            </div>
          );
    }

    if (isExpiredRenewFlow) {
      const formattedExpiration = subscriptionEnd 
        ? new Date(subscriptionEnd).toLocaleString('es-CO', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'desconocida';

      return (
        <div className="min-h-screen bg-[#07070a] flex items-center justify-center p-8 text-center space-y-6 flex-col relative overflow-hidden">
          {/* Subtle colored glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-red-500/10 rounded-full blur-[100px] pointer-events-none" />

          <motion.div 
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="p-6 bg-zinc-900 border border-red-500/20 rounded-full relative"
          >
            <div className="absolute inset-0 bg-red-500/10 rounded-full animate-ping pointer-events-none" />
            <AlertTriangle className="w-12 h-12 text-red-500 relative z-10" />
          </motion.div>
          <div className="space-y-4 max-w-sm z-10">
            <h2 className="text-3xl font-black uppercase text-white italic tracking-tight">Membresía Vencida</h2>
            <div className="bg-red-500/10 border border-red-500/20 px-4 py-2.5 rounded-2xl inline-block">
              <p className="text-[10px] font-black uppercase text-red-400 tracking-wider">
                Venció el: {formattedExpiration}
              </p>
            </div>
            <p className="text-zinc-400 text-sm leading-relaxed max-w-xs mx-auto">
              Tu cuenta ha sido <span className="text-white font-bold">suspendida temporalmente</span> debido a que tu membresía ha vencido. Regulariza tu plan para recuperar el acceso a tus rutinas, historial de entrenamientos y tienda.
            </p>
          </div>
          {whatsappNumber && (
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-red-500 hover:bg-red-600 text-white font-black py-4 px-8 rounded-2xl text-[10px] uppercase tracking-widest transition-all font-sans mt-4 flex items-center justify-center gap-2 shadow-lg shadow-red-500/10 hover:scale-105 active:scale-95"
            >
              <MessageCircle className="w-4 h-4" />
              Renovar por WhatsApp
            </a>
          )}
          <button 
            onClick={() => signOut()}
            className="text-zinc-500 font-bold text-[10px] uppercase tracking-widest hover:text-white transition-colors mt-6"
          >
            Cerrar Sesión Activa
          </button>
        </div>
      );
    }
    
    return (
        <div className="min-h-screen bg-black flex items-center justify-center p-8 text-center space-y-6 flex-col">
          <motion.div 
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="p-6 bg-zinc-900 border border-zinc-800 rounded-full"
          >
            <AlertTriangle className="w-12 h-12 text-lime-400" />
          </motion.div>
          <div className="space-y-4">
            <h2 className="text-2xl font-black uppercase text-white italic tracking-tighter">Acceso Restringido</h2>
            <p className="text-zinc-500 text-sm max-w-xs mx-auto">Tu cuenta ha sido desactivada o no cumple los requisitos para acceder.</p>
          </div>
          {whatsappNumber && (
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-lime-500 text-black font-black py-3 px-6 rounded-2xl text-xs uppercase tracking-widest hover:bg-lime-400 transition-all font-sans mt-4 flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              Contactar por WhatsApp
            </a>
          )}
          <button 
            onClick={() => signOut()}
            className="text-zinc-500 font-bold text-[10px] uppercase tracking-widest hover:text-red-400 transition-colors mt-4"
          >
            Cerrar Sesión Activa
          </button>
        </div>
      );
  }

  return <Outlet />;
};
