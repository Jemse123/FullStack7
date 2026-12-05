import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import * as LucideIcons from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Lock, X } from 'lucide-react';

export default function SocialNexus() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [links, setLinks] = useState([]);

  useEffect(() => {
    api.get('/sociallinks').then(res => setLinks(res.data)).catch(() => {});
  }, [user]);

  if (links.length === 0) return null;

  return (
    <>
      {/* Floating Orb */}
      <motion.button
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        onClick={() => setIsOpen(true)}
        className="fixed bottom-24 left-6 z-[90] w-14 h-14 rounded-full bg-gradient-to-br from-indigo-600 to-purple-800 border-2 border-indigo-400 flex items-center justify-center shadow-[0_0_30px_rgba(99,102,241,0.8)] group"
      >
        <div className="absolute inset-0 rounded-full bg-indigo-400 animate-ping opacity-20" />
        <LucideIcons.Globe size={24} className="text-white group-hover:rotate-180 transition-transform duration-500" />
      </motion.button>

      {/* Fullscreen Nexus Grid */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[500] bg-black/90 backdrop-blur-2xl flex flex-col items-center justify-center p-6"
          >
            <button onClick={() => setIsOpen(false)} className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-red-500/20 text-white rounded-full transition-colors">
              <X size={24} />
            </button>

            <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-400 to-pink-500 mb-12 tracking-widest uppercase drop-shadow-[0_0_20px_rgba(99,102,241,0.5)]">
              Connect With Me
            </h2>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 max-w-4xl w-full">
              {links.map((link, i) => {
                const Icon = LucideIcons[link.iconName] || LucideIcons.Link;
                return (
                  <motion.a
                    key={link._id}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1, type: 'spring' }}
                    whileHover={{ scale: 1.05, y: -5 }}
                    className="relative group rounded-2xl bg-white/5 border border-white/10 p-6 flex flex-col items-center gap-4 transition-all hover:bg-white/10"
                  >
                    {link.isPrivate && !user?.plan?.includes('premium') && user?.role !== 'admin' && (
                      <div className="absolute top-2 right-2 bg-red-500/20 text-red-400 p-1 rounded-md" title="Premium Only">
                        <Lock size={12} />
                      </div>
                    )}
                    
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center bg-gradient-to-br ${link.color || 'from-cyan-400 to-blue-500'} shadow-[0_0_20px_currentColor] group-hover:scale-110 transition-transform`}>
                      <Icon size={32} className="text-white" />
                    </div>
                    
                    <span className="font-bold text-white text-sm tracking-wider">{link.platform}</span>
                  </motion.a>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
