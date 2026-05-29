import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useToastStore, Toast } from '../../store/useToastStore';

export function ToastContainer() {
  const { toasts, dismiss } = useToastStore();

  const getIcon = (type: Toast['type']) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />;
      case 'info':
      default:
        return <Info className="w-5 h-5 text-sky-400 shrink-0" />;
    }
  };

  const getBgColor = (type: Toast['type']) => {
    switch (type) {
      case 'success':
        return 'bg-zinc-900 border-zinc-800 hover:border-emerald-500/30';
      case 'error':
        return 'bg-zinc-900 border-zinc-800 hover:border-red-500/30';
      case 'warning':
        return 'bg-zinc-900 border-zinc-800 hover:border-amber-500/30';
      case 'info':
      default:
        return 'bg-zinc-900 border-zinc-800 hover:border-sky-500/30';
    }
  };

  return (
    <div className="fixed top-6 right-6 z-[200] flex flex-col gap-3 w-full max-w-sm pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl border bg-opacity-95 backdrop-blur-md shadow-2xl transition-all duration-300 ${getBgColor(
              toast.type
            )}`}
          >
            {getIcon(toast.type)}
            <div className="flex-1 text-sm font-medium text-zinc-200 break-words pr-2">
              {toast.message}
            </div>
            <button
              onClick={() => dismiss(toast.id)}
              className="p-1 text-zinc-500 hover:text-zinc-300 rounded-lg hover:bg-zinc-800/50 transition-all cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
