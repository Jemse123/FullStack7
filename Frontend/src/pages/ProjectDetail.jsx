import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../lib/api';
import BlockComposer from '../components/BlockComposer';
import BlockCard from '../components/BlockCard';
import toast from 'react-hot-toast';

export default function ProjectDetail() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [blocks, setBlocks] = useState([]);

  useEffect(() => {
    api.get('/projects/' + id).then(r => setProject(r.data));
    api.get('/blocks?project=' + id).then(r => setBlocks(r.data));
  }, [id]);

  const del = async (b) => {
    await api.delete('/blocks/' + b._id);
    setBlocks(prev => prev.filter(x => x._id !== b._id));
    toast.success('Deleted');
  };

  return (
    <div className="space-y-6">
      <div className="glass p-6">
        <h1 className="cyber-title">{project?.title || 'Loading...'}</h1>
        <p className="text-zinc-400 text-sm mt-1">{project?.description}</p>
      </div>

      <BlockComposer projectId={id} onCreated={(b) => setBlocks(prev => [...prev, b])} />

      <div className="grid md:grid-cols-2 gap-4">
        {blocks.map(b => <BlockCard key={b._id} block={b} canDelete onDelete={del} />)}
      </div>
    </div>
  );
}