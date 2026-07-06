import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dumbbell, Delete, ArrowLeft, CheckCircle, XCircle, AlertCircle, Clock, User, HelpCircle, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { adminService } from '../services/adminService';
import { settingsService } from '../services/settingsService';
import { useAuthStore } from '../store/useAuthStore';

// Audio Synthesizer fallback for satisfying physical terminal confirmation chimes
function playChime(type: 'success' | 'error') {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    
    if (type === 'success') {
      // Pleasant high-pitch double tone (C5 -> E5)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      osc1.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc2.frequency.setValueAtTime(659.25, ctx.currentTime + 0.12); // E5
      
      gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      
      osc1.start(ctx.currentTime);
      osc1.stop(ctx.currentTime + 0.15);
      
      osc2.start(ctx.currentTime + 0.12);
      osc2.stop(ctx.currentTime + 0.4);
    } else {
      // Low buzz tone (180Hz)
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = 'sawtooth';
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(90, ctx.currentTime + 0.25);
      
      gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch (e) {
    console.warn('Audio synthesis check-in chime failed:', e);
  }
}

export default function TotemCheckin() {
  const navigate = useNavigate();
  const { profile } = useAuthStore();
  const isStaff = profile?.role === 'admin' || profile?.role === 'recepcionista' || profile?.role === 'coach';

  const [cedula, setCedula] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [gymSettings, setGymSettings] = useState<any>(null);
  
  // Checking results state
  const [checkinResult, setCheckinResult] = useState<{
    status: 'success' | 'expired' | 'not_found' | null;
    athleteName?: string;
    avatarUrl?: string;
    expirationDate?: string;
    errorMessage?: string;
  }>({ status: null });

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Load branding / gym name
    const localS = settingsService.getLocalSettings();
    if (localS) {
      setGymSettings(localS);
    } else {
      settingsService.getSettings().then(res => {
        if (res) setGymSettings(res);
      });
    }

    // Keep input focused for bar-code scans or physical typing
    if (inputRef.current) {
      inputRef.current.focus();
    }
    
    const handleDocumentClick = () => {
      if (inputRef.current && !checkinResult.status) {
        inputRef.current.focus();
      }
    };
    
    document.addEventListener('click', handleDocumentClick);
    return () => document.removeEventListener('click', handleDocumentClick);
  }, [checkinResult.status]);

  // Timers to automatically clear alerts and reset
/*
  useEffect(() => {
    if (checkinResult.status) {
      const waitTime = checkinResult.status === 'success' ? 4000 : 7000;
      const timer = setTimeout(() => {
        handleReset();
      }, waitTime);
      return () => clearTimeout(timer);
    }
  }, [checkinResult]);
  */

  const handleKeyPress = (num: string) => {
    if (isLoading || checkinResult.status) return;
    setCedula(prev => prev + num);
  };

  const handleDelete = () => {
    if (isLoading || checkinResult.status) return;
    setCedula(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (isLoading || checkinResult.status) return;
    setCedula('');
  };

  const handleReset = () => {
    setCedula('');
    setCheckinResult({ status: null });
    setIsLoading(false);
    setTimeout(() => {
      if (inputRef.current) inputRef.current.focus();
    }, 100);
  };

  const handleValidate = async () => {
    if (isLoading || !cedula.trim() || checkinResult.status) return;
    setIsLoading(true);

    try {
      const result = await adminService.validateCheckin(cedula);
      
      // Dispatch custom event to notify local tabs instantly (extremely robust fallback!)
      window.dispatchEvent(new CustomEvent('new-checkin-event'));

      if (result.success) {
        playChime('success');
        setCheckinResult({
          status: 'success',
          athleteName: result.athlete?.full_name || 'Atleta',
          avatarUrl: result.athlete?.avatar_url || '',
          expirationDate: result.expirationDate
        });
      } else {
        playChime('error');
        if (result.athlete) {
          // Expired subscription
          setCheckinResult({
            status: 'expired',
            athleteName: result.athlete.full_name || 'Atleta',
            avatarUrl: result.athlete.avatar_url || '',
            expirationDate: result.expirationDate,
            errorMessage: result.error || 'Suscripción inactiva.'
          });
        } else {
          // Not registered
          setCheckinResult({
            status: 'not_found',
            athleteName: 'Identificación no registrada',
            errorMessage: result.error || 'No se encuentra registrado en el sistema.'
          });
        }
      }
    } catch (err: any) {
      console.error(err);
      playChime('error');
      setCheckinResult({
        status: 'not_found',
        athleteName: 'Error del sistema',
        errorMessage: 'Ocurrió un error al procesar el ingreso.'
      });
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleValidate();
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col relative select-none overflow-hidden font-sans">
      {/* Subtle top decoration */}
      <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-lime-500 via-cyan-500 to-amber-500 z-50" />

      {/* Hidden input to receive mechanical keyboard inputs & hardware scanners */}
      <form onSubmit={handleFormSubmit} className="absolute opacity-0 pointer-events-none">
        <input
          ref={inputRef}
          type="text"
          value={cedula}
          onChange={(e) => setCedula(e.target.value)}
          disabled={!!checkinResult.status || isLoading}
          inputMode="none"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        <button type="submit">Submit</button>
      </form>

      {/* Header */}
      <header className="p-6 md:p-8 flex items-center justify-between border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-md z-10">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-lime-400 text-black rounded-2xl shadow-lg shadow-lime-400/10">
            <Dumbbell className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-black uppercase italic tracking-tight text-white leading-tight">
              {gymSettings?.gym_name || 'FLEXFLOW PRO'}
            </h1>
            <p className="text-[10px] md:text-xs font-black uppercase tracking-[0.2em] text-zinc-500">
              Terminal de Control de Acceso
            </p>
          </div>
        </div>


      </header>

      {/* Main stage with full layout */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 md:p-8 flex flex-col items-center justify-center relative z-10">
        <AnimatePresence mode="wait">
          {!checkinResult.status ? (
            <motion.div
              key="totem-main-view"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="w-full max-w-4xl bg-zinc-900/45 border border-zinc-900 shadow-2xl rounded-[2.5rem] p-6 md:p-10 flex flex-col md:flex-row gap-8 items-stretch"
            >
              {/* Left Column: Keyboard */}
              <div className="w-full md:w-1/2 order-2 md:order-1 flex flex-col justify-center">
                <div className="grid grid-cols-3 gap-3 md:gap-4 font-mono">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleKeyPress(num)}
                      className="py-4 md:py-6 bg-zinc-900 hover:bg-zinc-850 active:bg-zinc-800 border border-zinc-800/60 rounded-2xl flex items-center justify-center text-xl md:text-2xl font-black text-white transition-all duration-150 active:scale-95 shadow-md shadow-black/10 text-center cursor-pointer"
                    >
                      {num}
                    </button>
                  ))}
                  
                  {/* Clear (C) */}
                  <button
                    type="button"
                    onClick={handleClear}
                    className="py-4 md:py-6 bg-zinc-950 hover:bg-zinc-900 active:bg-zinc-850 border border-red-950 text-red-400 rounded-2xl flex items-center justify-center text-xs font-black uppercase tracking-widest transition-all duration-150 active:scale-95 shadow-md text-center cursor-pointer"
                  >
                    Borrar
                  </button>

                  {/* Zero */}
                  <button
                    type="button"
                    onClick={() => handleKeyPress('0')}
                    className="py-4 md:py-6 bg-zinc-900 hover:bg-zinc-850 active:bg-zinc-800 border border-zinc-800/60 rounded-2xl flex items-center justify-center text-xl md:text-2xl font-black text-white transition-all duration-150 active:scale-95 shadow-md text-center cursor-pointer"
                  >
                    0
                  </button>

                  {/* Backspace */}
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="py-4 md:py-6 bg-zinc-955 hover:bg-zinc-900 active:bg-zinc-850 border border-zinc-850 text-zinc-400 rounded-2xl flex items-center justify-center text-lg transition-all duration-150 active:scale-95 shadow-md text-center cursor-pointer"
                  >
                    <Delete className="w-6 h-6 mx-auto" />
                  </button>
                </div>
              </div>

              {/* Right Column: Display, Instructions & Validation */}
              <div className="w-full md:w-1/2 order-1 md:order-2 flex flex-col justify-between gap-6">
                <div className="space-y-4 text-center md:text-left">
                  <h2 className="text-xl md:text-2xl font-black uppercase italic tracking-wide text-zinc-400">
                    Ingresa tu Identificación
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Usa el teclado táctil o el teclado físico de la computadora.
                  </p>
                </div>

                {/* Display Box */}
                <div className="w-full bg-zinc-950 border border-zinc-800 rounded-3xl p-6 md:p-8 relative flex items-center justify-center min-h-[7rem] md:min-h-[8rem] group font-mono shadow-inner shadow-black/40">
                  <div className="absolute inset-x-0 bottom-2 flex justify-center text-[9px] font-black uppercase tracking-widest text-zinc-500">
                    {cedula ? `Total dígitos: ${cedula.length}` : 'Esperando lectura...'}
                  </div>
                  {cedula ? (
                    <span className="text-3xl md:text-4xl font-black text-lime-400 tracking-widest select-all">
                      {cedula}
                    </span>
                  ) : (
                    <span className="text-sm md:text-base font-bold text-zinc-600 uppercase tracking-widest animate-pulse">
                      Escribe tu cédula / celular
                    </span>
                  )}
                </div>

                {/* Validation Trigger Button */}
                <button
                  type="button"
                  onClick={handleValidate}
                  disabled={isLoading || !cedula.trim()}
                  className="w-full bg-lime-400 hover:bg-lime-300 disabled:opacity-40 disabled:hover:bg-lime-400 disabled:cursor-not-allowed text-black font-black uppercase text-sm tracking-[0.2em] py-5 rounded-3xl flex items-center justify-center gap-2 transition-all duration-200 active:scale-95 shadow-xl shadow-lime-400/10 text-center select-none cursor-pointer"
                >
                  <span className="flex items-center gap-2 justify-center">
                    {isLoading ? (
                      <>
                        <svg className="animate-spin h-5 w-5 text-black" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        <span>Validando...</span>
                      </>
                    ) : (
                      <>
                        <Activity className="w-5 h-5" />
                        <span>Validar Ingreso</span>
                      </>
                    )}
                  </span>
                </button>
              </div>
            </motion.div>
          ) : (
            /* Result Modal/View occupies the screen with heavy impact */
            <motion.div
              key="totem-result-view"
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -50, scale: 0.95 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className={`w-full max-w-md border p-6 md:p-8 rounded-[2rem] flex flex-col items-center text-center space-y-4 shadow-2xl relative overflow-hidden ${
                checkinResult.status === 'success'
                  ? 'bg-zinc-900/90 border-lime-500/40 shadow-lime-500/15'
                  : checkinResult.status === 'expired'
                  ? 'bg-zinc-900/90 border-amber-500/40 shadow-amber-500/15'
                  : 'bg-zinc-900/90 border-red-500/40 shadow-red-500/15'
              }`}
            >
              {/* Backglow Ambient */}
              <div className={`absolute top-0 w-80 h-80 rounded-full blur-[100px] opacity-10 pointer-events-none -translate-y-1/2 ${
                checkinResult.status === 'success' ? 'bg-lime-500' : checkinResult.status === 'expired' ? 'bg-amber-500' : 'bg-red-500'
              }`} />

              {/* Big Icon Banner */}
              <div className="relative">
                {checkinResult.status === 'success' && (
                  <div className="inline-flex p-4 bg-lime-400 text-black rounded-full shadow-[0_0_40px_rgba(163,230,53,0.3)]">
                    <CheckCircle className="w-10 h-10 stroke-[2.5]" />
                  </div>
                )}
                {checkinResult.status === 'expired' && (
                  <div className="inline-flex p-4 bg-amber-400 text-black rounded-full shadow-[0_0_40px_rgba(251,191,36,0.3)]">
                    <Clock className="w-10 h-10 stroke-[2.5]" />
                  </div>
                )}
                {checkinResult.status === 'not_found' && (
                  <div className="inline-flex p-4 bg-red-400 text-black rounded-full shadow-[0_0_40px_rgba(248,113,113,0.3)]">
                    <XCircle className="w-10 h-10 stroke-[2.5]" />
                  </div>
                )}
              </div>

              {/* Status Header */}
              <div className="space-y-1.5">
                <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-[0.2em] border inline-block ${
                  checkinResult.status === 'success' 
                    ? 'bg-lime-400/10 text-lime-400 border-lime-400/30' 
                    : checkinResult.status === 'expired'
                    ? 'bg-amber-400/10 text-amber-400 border-amber-400/30'
                    : 'bg-red-400/10 text-red-400 border-red-400/30'
                }`}>
                  {checkinResult.status === 'success' 
                    ? 'INGRESO PERMITIDO' 
                    : checkinResult.status === 'expired'
                    ? 'REGISTRE PAGO'
                    : 'ACCESO DENEGADO'}
                </span>
                
                <h3 className="text-2xl md:text-3xl font-black text-white italic uppercase tracking-tight leading-none pt-1">
                  {checkinResult.athleteName}
                </h3>
              </div>

              {/* Athlete Photo Card */}
              {checkinResult.status !== 'not_found' && (
                <div className="w-24 h-24 rounded-2xl border-4 border-zinc-800 bg-zinc-950 overflow-hidden shadow-md flex items-center justify-center">
                  {checkinResult.avatarUrl ? (
                    <img
                      src={checkinResult.avatarUrl}
                      alt=""
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <User className="w-10 h-10 text-zinc-700" />
                  )}
                </div>
              )}

              {/* Action Message / Subscription End date */}
              <div className="max-w-md space-y-0.5">
                {checkinResult.status === 'success' && (
                  <>
                    <p className="text-emerald-400 text-base font-black py-0.5 uppercase tracking-wider">¡DISFRUTA TU ENTRENAMIENTO!</p>
                    <p className="text-zinc-500 font-bold font-mono text-xs uppercase">
                      Membresía Vigente hasta: <strong className="text-zinc-300 font-bold">{checkinResult.expirationDate}</strong>
                    </p>
                  </>
                )}
                {checkinResult.status === 'expired' && (
                  <>
                    <p className="text-amber-400 text-sm font-black uppercase tracking-wider mb-1">Membresía Vencida o Inexistente</p>
                    <p className="text-xs text-zinc-400 font-medium leading-relaxed">
                      {checkinResult.errorMessage || 'Tu plan se encuentra vencido. Pasa al mostrador administrativo para renovar tu suscripción.'}
                    </p>
                  </>
                )}
                {checkinResult.status === 'not_found' && (
                  <>
                    <p className="text-red-400 text-sm font-black uppercase tracking-wider mb-1">Identificación Desconocida</p>
                    <p className="text-xs text-zinc-400 font-medium leading-relaxed">
                      El número ingresado <strong className="text-white font-mono">{cedula}</strong> no coincide con ningún atleta registrado en nuestro club. Solicita tu registro con el administrador o recepcionista.
                    </p>
                  </>
                )}
              </div>

              {/* Action trigger footer */}
              <div className="pt-4 w-full border-t border-zinc-800/80 flex flex-col items-center gap-4">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-6 py-2.5 bg-zinc-800 hover:bg-zinc-750 text-white font-black uppercase text-xs tracking-widest rounded-2xl transition-all cursor-pointer select-none"
                >
                  Entendido / Volver al Teclado
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Decorative footer */}
      <footer className="p-6 text-center text-[10px] text-zinc-600 font-mono font-bold uppercase tracking-widest">
        FLEXFLOW TERMINAL SYSTEMS • © {new Date().getFullYear()} • CONTROL SEGURO DE ACCESO
      </footer>
    </div>
  );
}
