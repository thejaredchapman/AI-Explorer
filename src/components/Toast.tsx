import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type ToastMsg = { msg: string; type: string; id: number };
let toastListener: ((t: ToastMsg) => void) | null = null;

// eslint-disable-next-line react-refresh/only-export-components
export function showToast(msg: string, type = 'xp') {
  if (toastListener) toastListener({ msg, type, id: Date.now() });
}

export default function Toast() {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  useEffect(() => {
    toastListener = (t: ToastMsg) => {
      setToasts(prev => [...prev, t]);
      setTimeout(() => {
        setToasts(prev => prev.filter(x => x.id !== t.id));
      }, 2000);
    };
    return () => { toastListener = null; };
  }, []);

  return (
    <div className="toast-container">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div
            key={t.id}
            className={`toast toast-${t.type}`}
            initial={{ x: 120, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 120, opacity: 0 }}
          >
            {t.type === 'xp' && '⭐ '}{t.type === 'correct' && '✅ '}{t.type === 'wrong' && '❌ '}{t.msg}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
