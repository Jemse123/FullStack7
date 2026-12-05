import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { useEffect } from 'react';

export default function ImageLightbox({ images, index, onClose, onPrev, onNext }) {
  const current = images[index];
  if (!current) return null;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev?.();
      if (e.key === 'ArrowRight') onNext?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, onPrev, onNext]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[600] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4"
        onClick={onClose}
      >
        <button
          onClick={(e) => { e.stopPropagation(); onClose(); }}
          className="absolute top-4 right-4 text-white bg-white/10 hover:bg-white/20 p-2 rounded-full z-10"
        >
          <X size={22} />
        </button>

        {images.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); onPrev?.(); }}
              className="absolute left-4 text-white bg-white/10 hover:bg-white/20 p-3 rounded-full z-10"
            >
              <ChevronLeft size={28} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onNext?.(); }}
              className="absolute right-4 text-white bg-white/10 hover:bg-white/20 p-3 rounded-full z-10"
            >
              <ChevronRight size={28} />
            </button>
          </>
        )}

        <motion.img
          key={current.url}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          src={current.url}
          alt={current.label || 'Evidence'}
          className="max-w-full max-h-[85vh] object-contain rounded-lg"
          onClick={(e) => e.stopPropagation()}
        />

        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-black/80 backdrop-blur-xl px-4 py-2 rounded-full border border-white/20 z-10"
          onClick={(e) => e.stopPropagation()}>
          <span className="text-white text-sm font-bold">{index + 1} / {images.length}</span>
          <div className="w-px h-4 bg-white/20" />
          <a href={current.url} target="_blank" rel="noreferrer"
            className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 text-sm">
            <ExternalLink size={14} /> Open
          </a>
          <a href={current.url} download
            className="text-green-400 hover:text-green-300 flex items-center gap-1 text-sm">
            <Download size={14} /> Download
          </a>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}