import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Save, Trash2, Plus } from 'lucide-react';
import api from '../lib/api';
import toast from 'react-hot-toast';

const ZONES = [
  { key: 'home_top',     label: 'Home · Above Hero' },
  { key: 'home_bottom',  label: 'Home · Below Feed' },
  { key: 'dashboard_top',label: 'Dashboard · Top' },
  { key: 'profile_top',  label: 'Profile · Top' },
  { key: 'sidebar_bottom',label: 'Sidebar · Bottom' },
  { key: 'admin_top',    label: 'Admin · Top' },
];

const TYPES = ['stat', 'text', 'image', 'video', 'iframe', 'html', 'chart', 'button', 'links'];

export default function WidgetEditor({ widget, onClose, onSaved }) {
  const isEdit = !!widget;
  const [form, setForm] = useState({
    zone: widget?.zone || 'home_top',
    type: widget?.type || 'stat',
    title: widget?.title || '',
    minRole: widget?.minRole || 'guest',
    config: widget?.config || {},
  });
  const [busy, setBusy] = useState(false);

  const setConfig = (k, v) => setForm({ ...form, config: { ...form.config, [k]: v } });

  const save = async () => {
    setBusy(true);
    try {
      if (isEdit) await api.patch(`/widgets/${widget._id}`, form);
      else await api.post('/widgets', form);
      toast.success(isEdit ? 'Updated!' : 'Created!');
      onSaved();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setBusy(false); }
  };

  const del = async () => {
    if (!confirm('Delete this widget?')) return;
    await api.delete(`/widgets/${widget._id}`);
    onSaved();
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} onClick={e => e.stopPropagation()}
        className="w-full max-w-lg relative">
        <div className="absolute -inset-1 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 rounded-2xl blur-md opacity-60" />
        <div className="relative bg-black/95 rounded-2xl border border-white/20 p-6 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500">
              {isEdit ? 'Edit Widget' : 'Add Widget'}
            </h2>
            <button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={20} /></button>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label">Zone</label>
                <select className="input" value={form.zone} onChange={e => setForm({ ...form, zone: e.target.value })}>
                  {ZONES.map(z => <option key={z.key} value={z.key}>{z.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Type</label>
                <select className="input" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                  {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="label">Title (optional)</label>
              <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            </div>

            <div>
              <label className="label">Who can see it?</label>
              <select className="input" value={form.minRole} onChange={e => setForm({ ...form, minRole: e.target.value })}>
                <option value="guest">Everyone (guest+)</option>
                <option value="user">Logged-in users</option>
                <option value="premium">Premium users</option>
                <option value="admin">Admin only</option>
              </select>
            </div>

            {/* Type-specific fields */}
            {form.type === 'stat' && (
              <>
                <div><label className="label">Value</label><input className="input" value={form.config.value || ''} onChange={e => setConfig('value', e.target.value)} placeholder="e.g. 1,234" /></div>
                <div><label className="label">Label</label><input className="input" value={form.config.label || ''} onChange={e => setConfig('label', e.target.value)} /></div>
                <div><label className="label">Subtitle</label><input className="input" value={form.config.sub || ''} onChange={e => setConfig('sub', e.target.value)} /></div>
              </>
            )}
            {form.type === 'text' && (
              <div><label className="label">Content</label><textarea className="input" rows={4} value={form.config.content || ''} onChange={e => setConfig('content', e.target.value)} /></div>
            )}
            {(form.type === 'image' || form.type === 'video') && (
              <>
                <div><label className="label">URL</label><input className="input" value={form.config.url || ''} onChange={e => setConfig('url', e.target.value)} placeholder="https://..." /></div>
                {form.type === 'image' && <div><label className="label">Link (optional)</label><input className="input" value={form.config.link || ''} onChange={e => setConfig('link', e.target.value)} /></div>}
              </>
            )}
            {form.type === 'iframe' && (
              <>
                <div><label className="label">URL</label><input className="input" value={form.config.url || ''} onChange={e => setConfig('url', e.target.value)} /></div>
                <div><label className="label">Height (px)</label><input type="number" className="input" value={form.config.height || 300} onChange={e => setConfig('height', Number(e.target.value))} /></div>
              </>
            )}
            {form.type === 'html' && (
              <div><label className="label">HTML</label><textarea className="input" rows={5} value={form.config.html || ''} onChange={e => setConfig('html', e.target.value)} placeholder="<h2>Hello</h2>" /></div>
            )}
            {form.type === 'chart' && (
              <>
                <div>
                  <label className="label">Chart Type</label>
                  <select className="input" value={form.config.chartType || 'bar'} onChange={e => setConfig('chartType', e.target.value)}>
                    <option value="bar">Bar</option>
                    <option value="line">Line</option>
                    <option value="pie">Pie</option>
                  </select>
                </div>
                <div>
                  <label className="label">Data (name,value per line)</label>
                  <textarea className="input" rows={4}
                    value={(form.config.data || []).map(d => `${d.name},${d.value}`).join('\n')}
                    onChange={e => setConfig('data', e.target.value.split('\n').filter(Boolean).map(line => {
                      const [name, value] = line.split(',');
                      return { name: (name||'').trim(), value: Number(value) || 0 };
                    }))}
                    placeholder="Jan,100&#10;Feb,250&#10;Mar,180"
                  />
                </div>
              </>
            )}
            {form.type === 'button' && (
              <>
                <div><label className="label">Label</label><input className="input" value={form.config.label || ''} onChange={e => setConfig('label', e.target.value)} /></div>
                <div><label className="label">Link</label><input className="input" value={form.config.link || ''} onChange={e => setConfig('link', e.target.value)} placeholder="/dashboard or https://..." /></div>
              </>
            )}
            {form.type === 'links' && (
              <div>
                <label className="label">Links (label|url per line)</label>
                <textarea className="input" rows={4}
                  value={(form.config.links || []).map(l => `${l.label}|${l.url}`).join('\n')}
                  onChange={e => setConfig('links', e.target.value.split('\n').filter(Boolean).map(line => {
                    const [label, url] = line.split('|');
                    return { label: (label||'').trim(), url: (url||'').trim() };
                  }))}
                  placeholder="My Site|https://example.com"
                />
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button onClick={save} disabled={busy} className="flex-1 cyber-btn">
                <span className="cyber-btn-inner text-sm"><Save size={14} /> {busy ? 'Saving...' : (isEdit ? 'Update' : 'Create')}</span>
              </button>
              {isEdit && (
                <button onClick={del} className="px-3 rounded-xl bg-red-500/20 hover:bg-red-500/40 text-red-400 border border-red-500/30">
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