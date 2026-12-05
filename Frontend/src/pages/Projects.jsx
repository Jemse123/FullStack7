import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';

export default function Projects() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState({ title: '', description: '' });

  const load = async () => setList((await api.get('/projects')).data);
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post('/projects', form);
      setForm({ title: '', description: '' });
      load();
      toast.success('Project created');
    } catch (err) { toast.error(err.response?.data?.message || err.message); }
  };

  const del = async (id) => {
    if (!confirm('Delete this project and its blocks?')) return;
    await api.delete('/projects/' + id);
    load();
  };

  return (
    <div className="space-y-8 w-full max-w-7xl mx-auto">
      <div>
        <h1 className="cyber-title">Projects</h1>
        <p className="text-zinc-400 text-sm">Each project is a bundle of blocks.</p>
      </div>

      <form onSubmit={create} className="glass p-4 grid md:grid-cols-[1fr_2fr_auto] gap-3 items-end">
        <div><label className="label">Title</label>
          <input className="input" value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })} required /></div>
        <div><label className="label">Description</label>
          <input className="input" value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })} /></div>
        <button className="btn-primary">Create</button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {list.map(p => (
          <motion.div key={p._id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="glass p-4 flex flex-col">
            <h3 className="font-semibold">{p.title}</h3>
            <p className="text-sm text-zinc-400 mt-1 flex-1">{p.description}</p>
            <div className="flex gap-2 mt-3">
              <Link to={'/projects/' + p._id} className="btn-ghost text-sm flex-1 text-center">Open</Link>
              <button onClick={() => del(p._id)} className="btn-danger text-sm">Delete</button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}