import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function IntroSplash() {
  const [visible, setVisible] = useState(() => {
    try {
      return !sessionStorage.getItem('rafid_intro_seen');
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      setVisible(false);
      try {
        sessionStorage.setItem('rafid_intro_seen', '1');
      } catch {
        // ignore
      }
    }, 850);
    return () => clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, filter: 'blur(8px)' }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] bg-[#050510] flex flex-col items-center justify-center gap-5 px-4 select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
            className="text-center space-y-2"
          >
            <div className="font-mono text-xs uppercase tracking-[0.28em] text-blue-400/90">
              &gt;_ initializing backend portfolio
            </div>
            <div className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Rafid<span className="text-blue-400">Dev.</span>
            </div>
          </motion.div>

          {/* Animated cosmic progress bar */}
          <div className="w-44 h-1 rounded-full bg-white/10 overflow-hidden">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '0%' }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="w-full h-full bg-gradient-to-r from-blue-500 via-indigo-400 to-purple-400 rounded-full"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
