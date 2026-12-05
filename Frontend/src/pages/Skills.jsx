import { useEffect, useState } from 'react';
import api from '../lib/api';
import SkillBar from '../components/SkillBar';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Upload } from 'lucide-react';

export default function Skills() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState({ name: '', level: 50, category: 'General', color: '#22d3ee' });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = async () => setList((await api.get('/skills')).data);
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      let imageUrl = '';
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        const uploadRes = await api.post('/uploads', fd);
        imageUrl = uploadRes.data.url;
      }

      const { data } = await api.post('/skills', { ...form, imageUrl });
      setList(prev => [...prev, data]);
      setForm({ ...form, name: '' });
      setFile(null);
      toast.success('Skill added');
    } catch (err) { toast.error(err.response?.data?.message || err.message); }
    finally { setBusy(false); }
  };

  const update = async (skill) => {
    setList(prev => prev.map(s => s._id === skill._id ? skill : s));
    await api.patch('/skills/' + skill._id, { level: skill.level });
  };

  const del = async (skill) => {
    await api.delete('/skills/' + skill._id);
    setList(prev => prev.filter(s => s._id !== skill._id));
  };

  const chartData = list.map(s => ({ name: s.name, level: s.level, color: s.color }));

  return (
    <div className="space-y-8 w-full max-w-7xl mx-auto">
      <div>
        <h1 className="cyber-title">Skills</h1>
        <p className="text-zinc-400 text-sm">Track your progress and visualize your growth.</p>
      </div>

      <form onSubmit={create} className="glass p-4 grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_auto] gap-3 items-end">
        <div><label className="label">Skill Name (e.g. Java, React)</label>
          <input className="input" value={form.name} placeholder="Enter skill..." 
            onChange={e => setForm({ ...form, name: e.target.value })} required /></div>
        <div><label className="label">Category</label>
          <input className="input" value={form.category} 
            onChange={e => setForm({ ...form, category: e.target.value })} /></div>
        <div>
          <label className="label">Bar Color</label>
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 h-[42px]">
            <input type="color" value={form.color} 
              onChange={e => setForm({ ...form, color: e.target.value })}
              className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent p-0" />
            <span className="text-sm text-zinc-400">{form.color}</span>
          </div>
        </div>
        
        {/* NEW IMAGE UPLOAD */}
        <div className="md:col-span-2">
          <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-white/20 cursor-pointer hover:border-accent bg-white/5 h-[42px]">
            <Upload size={16} className="text-accent" />
            <span className="text-sm text-zinc-400 truncate">{file ? file.name : 'Upload Skill Icon/Image (Optional)'}</span>
            <input type="file" accept="image/*" className="hidden" onChange={e => setFile(e.target.files?.[0])} />
          </label>
        </div>
        
        <button className="btn-primary h-[42px]" disabled={busy}>{busy ? 'Adding...' : 'Add Skill'}</button>
      </form>

      {list.length > 0 && (
        <div className="glass p-6">
          <h2 className="cyber-subtitle">Skill Overview</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ backgroundColor: '#12151d', borderColor: '#ffffff22', borderRadius: '8px' }} />
                <Bar dataKey="level" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {list.map(s => <SkillBar key={s._id} skill={s} onUpdate={update} onDelete={del} />)}
      </div>
    </div>
  );
}