import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import BlockComposer from '../components/BlockComposer';
import BlockCard from '../components/BlockCard';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const { user } = useAuth();
  const [blocks, setBlocks] = useState([]);

  const load = async () => {
    const { data } = await api.get('/blocks?home=1');
    setBlocks(data);
  };
  useEffect(() => { load(); }, []);

  const del = async (b) => {
    await api.delete('/blocks/' + b._id);
    setBlocks(prev => prev.filter(x => x._id !== b._id));
    toast.success('Deleted');
  };

  return (
    <div className="space-y-8">
      <div className="glass p-6">
        <h1 className="cyber-title">Hi {user?.name}</h1>
        <p className="text-zinc-400 text-sm mt-1">
          Plan: <span className="text-accent">{user?.plan}</span> &middot; Role: {user?.role}
        </p>
      </div>

      <section>
        <h2 className="cyber-subtitle">Quick post</h2>
        <BlockComposer onCreated={(b) => b.isPublic && setBlocks(prev => [b, ...prev])} />
      </section>

      <section>
        <h2 className="cyber-subtitle">Your home blocks</h2>
        {blocks.length === 0
          ? <div className="glass p-8 text-center text-zinc-500">Nothing here yet.</div>
          : <div className="grid md:grid-cols-2 gap-4">
              {blocks.map(b => <BlockCard key={b._id} block={b} canDelete onDelete={del} />)}
            </div>}
      </section>
    </div>
  );
}