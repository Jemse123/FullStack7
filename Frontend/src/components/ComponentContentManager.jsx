import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trash2, FileText, Image as ImageIcon, Video, Music, Link as LinkIcon, BarChart3, Globe, Lock, EyeOff, File } from 'lucide-react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import BlockComposer from './BlockComposer';

const VIS_BADGE = {
  public:  { icon: Globe,   label: 'Public',   color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30' },
  premium: { icon: Lock,    label: 'Premium',  color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30' },
  private: { icon: EyeOff,  label: 'Private',  color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30' },
};

const TYPE_ICON = {
  text: FileText, image: ImageIcon, video: Video, audio: Music,
  file: File, link: LinkIcon, chart: BarChart3,
};

export default function ComponentContentManager({ capability, onClose }) {
  const [activeComponent, setActiveComponent] = useState(capability.items?.[0] || '');
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!activeComponent) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/blocks/by-component`, {
        params: { capability: capability.title, component: activeComponent },
      });
      setBlocks(data);
    } catch { setBlocks([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [activeComponent]);

  const delBlock = async (id) => {
    if (!confirm('Delete this block?')) return;
    try {
      await api.delete(`/blocks/${id}`);
      setBlocks(prev => prev.filter(b => b._id !== id));
      toast.success('Deleted');
    } catch { toast.error('Failed'); }
  };

  const countBlocksByVis = (vis) => blocks.filter(b => b.visibility === vis).length;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}>
      <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
        onClick={e => e.stopPropagation()} className="w-full max-w-5xl relative">
        <div className={`absolute -inset-1 bg-gradient-to-r ${capability.gradient} rounded-2xl blur-md opacity-70`} />

        <div className="relative bg-black/95 backdrop-blur-2xl rounded-2xl border border-white/20 max-h-[92vh] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="p-5 border-b border-white/10 flex items-center justify-between shrink-0">
            <div>
              <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500">
                {capability.title} · Content Manager
              </h2>
              <p className="text-xs text-zinc-500 mt-1">
                Manage blocks for each sub-component. Choose visibility for each upload.
              </p>
            </div>
            <button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={20} /></button>
          </div>

          <div className="flex-1 overflow-hidden flex">
            {/* Component tabs (left) */}
            <div className="w-56 border-r border-white/10 overflow-y-auto shrink-0 bg-black/40">
              <div className="p-3 space-y-1">
                <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold px-2 mb-2">Components</p>
                {capability.items?.map(item => (
                  <button key={item} onClick={() => setActiveComponent(item)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${activeComponent === item
                      ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-400/40'
                      : 'text-zinc-400 hover:text-white hover:bg-white/5'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${capability.gradient}`} />
                    <span className="truncate">{item}</span>
                  </button>
                ))}
                {(!capability.items || capability.items.length === 0) && (
                  <p className="text-[11px] text-zinc-500 px-2">No components yet. Edit the capability to add some.</p>
                )}
              </div>
            </div>

            {/* Content (right) */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {activeComponent ? (
                <>
                  {/* Visibility stats */}
                  <div className="grid grid-cols-3 gap-2">
                    {Object.entries(VIS_BADGE).map(([key, v]) => {
                      const Icon = v.icon;
                      return (
                        <div key={key} className={`${v.bg} ${v.border} border rounded-xl p-3 flex items-center gap-2`}>
                          <Icon size={16} className={v.color} />
                          <div>
                            <div className="text-[10px] text-zinc-500 uppercase">{v.label}</div>
                            <div className={`text-lg font-black ${v.color}`}>{countBlocksByVis(key)}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Add new block */}
                  <div>
                    <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
                      <span className="w-1 h-4 bg-gradient-to-b from-cyan-400 to-purple-500 rounded-full" />
                      Add new block to "{activeComponent}"
                    </h3>
                    <BlockComposer
                      capability={capability.title}
                      component={activeComponent}
                      onCreated={load}
                    />
                  </div>

                  {/* Existing blocks */}
                  <div>
                    <h3 className="text-sm font-bold text-white mb-2">
                      Existing blocks ({blocks.length})
                    </h3>
                    {loading ? (
                      <div className="text-center py-6 text-zinc-500">Loading...</div>
                    ) : blocks.length === 0 ? (
                      <div className="text-center py-8 text-zinc-500 text-sm border border-dashed border-white/10 rounded-xl">
                        No blocks yet for this component. Add one above.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {blocks.map(b => {
                          const TypeIcon = TYPE_ICON[b.type] || FileText;
                          const vis = VIS_BADGE[b.visibility] || VIS_BADGE.public;
                          const VisIcon = vis.icon;
                          return (
                            <div key={b._id} className="bg-white/5 border border-white/10 rounded-xl p-3 flex items-center gap-3 group hover:bg-white/10 transition">
                              <div className="w-9 h-9 rounded-lg bg-black/50 border border-white/10 flex items-center justify-center text-cyan-400 shrink-0">
                                <TypeIcon size={16} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-bold text-white truncate">{b.title || '(no title)'}</div>
                                <div className="flex items-center gap-2 text-[10px]">
                                  <span className="text-zinc-500 uppercase">{b.type}</span>
                                  {b.groupId && <span className="text-purple-400">📦 group</span>}
                                  <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded ${vis.bg} ${vis.color} ${vis.border} border`}>
                                    <VisIcon size={8} /> {vis.label}
                                  </span>
                                </div>
                              </div>
                              <button onClick={() => delBlock(b._id)}
                                className="text-red-400 hover:text-red-300 opacity-0 group-hover:opacity-100 transition p-1.5">
                                <Trash2 size={14} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-zinc-500">
                  Select a component from the left to manage its blocks.
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}