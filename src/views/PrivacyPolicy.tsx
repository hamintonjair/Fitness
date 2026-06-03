import React from 'react';
import { motion } from 'motion/react';
import { Shield, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function PrivacyPolicy() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-6 md:p-12 font-sans selection:bg-lime-400 selection:text-black">
      <div className="max-w-3xl mx-auto space-y-12">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors group text-sm font-bold uppercase tracking-widest"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Volver
        </button>

        <div className="space-y-4">
          <div className="inline-flex p-4 bg-zinc-900 border border-zinc-800 rounded-3xl">
            <Shield className="w-8 h-8 text-lime-400" />
          </div>
          <h1 className="text-4xl font-black uppercase italic tracking-tighter">Política de Privacidad</h1>
          <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px]">Última actualización: 3 de junio de 2026</p>
        </div>

        <div className="space-y-8 text-zinc-400 leading-relaxed font-medium">
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white uppercase italic tracking-tight">1. Recopilación de Datos</h2>
            <p>
              Fitness Pro recopila información necesaria para el funcionamiento de la aplicación, incluyendo nombre, correo electrónico y datos antropométricos opcionales para la gestión de salud física.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white uppercase italic tracking-tight">2. Uso de la Información</h2>
            <p>
              Sus datos se utilizan exclusivamente para:
            </p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Personalizar sus rutinas de entrenamiento.</li>
              <li>Sincronizar sus compras y suscripciones.</li>
              <li>Comunicar actualizaciones importantes del servicio.</li>
              <li>Permitir que su entrenador (si aplica) realice el seguimiento de su progreso.</li>
            </ul>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white uppercase italic tracking-tight">3. Seguridad</h2>
            <p>
              Utilizamos servicios de infraestructura seguros (Supabase Auth) para garantizar que su contraseña y datos personales estén protegidos bajo estándares de cifrado modernos.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white uppercase italic tracking-tight">4. Sus Derechos</h2>
            <p>
              Usted tiene derecho a acceder, rectificar o eliminar sus datos personales en cualquier momento a través de la sección de perfil en la aplicación o contactando a nuestro soporte técnico.
            </p>
          </section>

          <section className="space-y-4 pt-12 border-t border-zinc-900 text-center">
            <p className="text-[10px] uppercase font-black tracking-[0.2em] text-zinc-600">
              © 2026 FlexFlow Platforms • Fitness Pro
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
