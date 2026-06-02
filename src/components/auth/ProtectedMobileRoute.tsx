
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
  const isApproved = isParticular || profile?.role === 'admin' || profile?.role === 'recepcionista' || profile?.role === 'coach' || profile?.status === 'active';
  
  const whatsappNumber = appSettings?.contact_phone || '';
  const whatsappMessage = encodeURIComponent("Hola, quisiera continuar con mi proceso de registro en el gimnasio.");
  const whatsappLink = whatsappNumber ? `https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${whatsappMessage}` : "#";

  if (!isApproved) {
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
