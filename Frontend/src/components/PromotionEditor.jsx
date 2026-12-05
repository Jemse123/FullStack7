import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Trash2, Plus, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { getIcon, ICON_NAMES } from '../lib/iconMap';

export default function PromotionEditorModal({ promo, onClose, onSaved }) {
  const isEdit = !!promo?._id && !String(promo._id).startsWith('promo-def-');
  const [form, setForm] = useState({
    title: promo?.title || '',
    tagline: promo?.tagline || '',
    desc: promo?.desc || '',
    ticker: promo?.ticker || '',
    iconName: promo?.iconName || 'Sparkles',
    gradient: promo?.gradient || 'from-cyan-400 via-blue-500 to-indigo-500',
    textColor: promo?.textColor || 'text-cyan-400',
    glowColor: promo?.glowColor || 'rgba(34,211,238,0.8)',
  });
  const [busy, setBusy] = useState(false);
  const [showPreview, setShowPreview] = useState(true);

  const gradients = [
    'from-pink-500 via-rose-500 to-orange-500',
    'from-red-500 via-orange-500 to-yellow-500',
    'from-cyan-400 via-blue-500 to-indigo-500',
    'from-emerald-400 via-green-500 to-teal-500',
    'from-purple-500 via-fuchsia-500 to-pink-500',
    'from-sky-400 via-blue-500 to-indigo-500',
    'from-amber-400 via-orange-500 to-red-500',
    'from-yellow-400 via-amber-500 to-orange-500',
    'from-blue-600 via-indigo-600 to-purple-600',
    'from-orange-400 via-red-500 to-pink-500',
  ];

  const save = async () => {
    if (!form.title.trim()) return toast.error('Title is required');
    setBusy(true);
    try {
      if (isEdit) await api.patch(`/promotions/${promo._id}`, form);
      else await api.post('/promotions', form);
      toast.success(isEdit ? 'Promotion updated!' : 'Promotion added!');
      onSaved();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const del = async () => {
    if (!isEdit) return;
    if (!confirm(`Move "${promo.title}" to trash?`)) return;
    try {
      await api.delete(`/promotions/${promo._id}`);
      toast.success('Moved to trash');
      onSaved();
    } catch { toast.error('Delete failed'); }
  };

  const PreviewIcon = getIcon(form.iconName);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-4xl relative my-8"
      >
        <div className="absolute -inset-1 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 rounded-2xl blur-md opacity-70 animate-pulse" />
        <div className="relative bg-black/95 backdrop-blur-2xl rounded-2xl border border-white/20 p-6 max-h-[90vh] overflow-y-auto">
          
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500">
              {isEdit ? `Edit: ${promo.title}` : 'Add Promotion'}
            </h2>
            <button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={20} /></button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* ─── LEFT: EDITOR ─── */}
            <div className="space-y-4">
              <div>
                <label className="label">Title *</label>
                <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Video Editing" />
              </div>

              <div>
                <label className="label">Tagline</label>
                <input className="input" value={form.tagline} onChange={e => setForm({ ...form, tagline: e.target.value })} placeholder="Short catchy phrase" />
              </div>

              <div>
                <label className="label">Description</label>
                <textarea rows={2} className="input" value={form.desc} onChange={e => setForm({ ...form, desc: e.target.value })} placeholder="Longer explanation..." />
              </div>

              <div>
                <label className="label">Ticker Text</label>
                <input className="input" value={form.ticker} onChange={e => setForm({ ...form, ticker: e.target.value })} placeholder="e.g. Available for Freelance" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Icon</label>
                  <select className="input" value={form.iconName} onChange={e => setForm({ ...form, iconName: e.target.value })}>
                    {ICON_NAMES.map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Text Color</label>
                  <select className="input" value={form.textColor} onChange={e => setForm({ ...form, textColor: e.target.value })}>
                    {['text-cyan-400','text-pink-400','text-purple-400','text-emerald-400','text-amber-400','text-orange-400','text-sky-400','text-rose-500','text-blue-400','text-yellow-400'].map(c => <option key={c} value={c}>{c.replace('text-','')}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Gradient</label>
                <div className="grid grid-cols-5 gap-2">
                  {gradients.map(g => (
                    <button key={g} type="button" onClick={() => setForm({ ...form, gradient: g })} className={`h-8 rounded-lg bg-gradient-to-r ${g} ${form.gradient === g ? 'ring-2 ring-white scale-110' : 'opacity-70'} transition-all`} />
                  ))}
                </div>
              </div>

              <div>
                <label className="label">Glow Color</label>
                <input className="input" value={form.glowColor} onChange={e => setForm({ ...form, glowColor: e.target.value })} placeholder="rgba(34,211,238,0.8)" />
              </div>
            </div>

            {/* ─── RIGHT: LIVE PREVIEW ─── */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="label mb-0">Live Preview</label>
                <button onClick={() => setShowPreview(!showPreview)} className="text-cyan-400 hover:text-white text-xs flex items-center gap-1">
                  <Eye size={12} /> {showPreview ? 'Hide' : 'Show'}
                </button>
              </div>

              {showPreview && (
                <div className="relative h-80 w-full rounded-2xl overflow-hidden border border-white/20 bg-black/80 p-4">
                  <div className={`absolute inset-0 bg-gradient-to-br ${form.gradient} opacity-20 blur-2xl`} />

                  <div className="relative z-10 h-full flex flex-col items-center justify-center text-center">
                    <div className="mb-3">
                      <div className={`p-3 rounded-xl bg-black/60 border border-white/20 inline-block ${form.textColor}`}>
                        <PreviewIcon size={28} />
                      </div>
                    </div>
                    <div className={`text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r ${form.gradient} mb-1`}>
                      {form.title || 'Title'}
                    </div>
                    {form.tagline && (
                      <div className="promo-tagline text-xs mb-2">{form.tagline}</div>
                    )}
                    {form.desc && (
                      <p className="text-[10px] text-zinc-400 italic max-w-xs mb-2">"{form.desc}"</p>
                    )}
                    {form.ticker && (
                      <div className="ticker-box slide-lr-text mt-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                        <span className="text-[9px] font-bold tracking-[0.15em] uppercase text-holo-fast">{form.ticker}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ─── ACTIONS ─── */}
          <div className="flex gap-2 mt-6 pt-4 border-t border-white/10">
            <button onClick={save} disabled={busy} className="flex-1 cyber-btn">
              <span className="cyber-btn-inner text-sm">
                <Save size={14} /> {busy ? 'Saving...' : (isEdit ? 'Update' : 'Create')}
              </span>
            </button>
            {isEdit && (
              <button onClick={del} className="px-4 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/40 text-red-400 font-bold text-sm border border-red-500/30 flex items-center gap-1">
                <Trash2 size={14} /> Delete
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}