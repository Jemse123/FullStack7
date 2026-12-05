import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Save, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { getIcon, ICON_NAMES } from '../lib/iconMap';

export default function SidebarLinkEditor({ link, onClose, onSaved }) {
  const isEdit = !!link;
  const [form, setForm] = useState({
    label: link?.label || '',
    url: link?.url || '/page/my-custom-page',
    iconName: link?.iconName || 'Hash',
    gradient: link?.gradient || 'from-cyan-500 to-purple-500',
    isPremium: link?.isPremium || false,
  });
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!form.label.trim() || !form.url.trim()) {
      return toast.error('Label and URL are required');
    }
    setBusy(true);
    try {
      if (isEdit) await api.patch(`/sidebar/${link._id}`, form);
      else await api.post('/sidebar', form);
      toast.success('Saved!');
      onSaved();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const del = async () => {
    if (!isEdit) return;
    if (!confirm(`Delete "${link.label}" from the sidebar?`)) return;
    try {
      await api.delete(`/sidebar/${link._id}`);
      toast.success('Deleted');
      onSaved();
    } catch {
      toast.error('Delete failed');
    }
  };

  const Icon = getIcon(form.iconName);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md relative"
      >
        <div className={`absolute -inset-1 bg-gradient-to-r ${form.gradient} rounded-2xl blur-md opacity-70 animate-pulse`} />
        <div className="relative bg-black/95 backdrop-blur-2xl rounded-2xl border border-white/20 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500">
              {isEdit ? 'Edit Sidebar Link' : 'Add Sidebar Link'}
            </h2>
            <button onClick={onClose} className="text-zinc-400 hover:text-white">
              <X size={20} />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="label">Label</label>
              <input
                className="input"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                placeholder="e.g. My Research"
              />
            </div>

            <div>
              <label className="label">URL</label>
              <input
                className="input"
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder="/page/research or https://..."
              />
              <p className="text-[10px] text-zinc-500 mt-1">
                Use <code className="text-cyan-400">/page/anything</code> to auto-create a custom page
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Icon</label>
                <select
                  className="input"
                  value={form.iconName}
                  onChange={(e) => setForm({ ...form, iconName: e.target.value })}
                >
                  {ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Gradient</label>
                <select
                  className="input"
                  value={form.gradient}
                  onChange={(e) => setForm({ ...form, gradient: e.target.value })}
                >
                  <option value="from-cyan-400 to-blue-500">Cyan / Blue</option>
                  <option value="from-purple-400 to-pink-500">Purple / Pink</option>
                  <option value="from-emerald-400 to-teal-500">Emerald / Teal</option>
                  <option value="from-orange-400 to-red-500">Orange / Red</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm cursor-pointer bg-white/5 p-3 rounded-xl border border-white/10">
              <input
                type="checkbox"
                checked={form.isPremium}
                onChange={(e) => setForm({ ...form, isPremium: e.target.checked })}
                className="w-4 h-4 accent-cyan-400"
              />
              <div>
                <div className="font-bold text-white text-sm">Requires Premium</div>
                <div className="text-[10px] text-zinc-400">Non-premium users see a lock</div>
              </div>
            </label>

            <div className="flex items-center gap-3 p-3 bg-black/50 rounded-xl border border-white/10">
              <div className={`p-2 rounded-lg bg-gradient-to-br ${form.gradient}`}>
                <Icon size={20} className="text-white" />
              </div>
              <span className="font-bold text-white">{form.label || 'Preview Label'}</span>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={save}
                disabled={busy}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Save size={14} /> {busy ? 'Saving...' : 'Save'}
              </button>
              {isEdit && (
                <button
                  onClick={del}
                  className="px-4 py-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/40 text-red-400 border border-red-500/30"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}