import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import BlockComposer from '../components/BlockComposer';
import BlockCard from '../components/BlockCard';
import toast from 'react-hot-toast';

export default function CustomPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageTitle, setPageTitle] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      // Fetch sidebar links to get the title
      const { data: links } = await api.get('/sidebar');
      const currentLink = links.find(l => l.url === `/page/${slug}`);
      if (currentLink) setPageTitle(currentLink.label);
      else setPageTitle(slug.replace(/-/g, ' '));

      // Fetch blocks associated with this custom page
      const { data } = await api.get(`/blocks?capability=custom&component=${slug}`);
      setBlocks(data);
    } catch {
      setPageTitle(slug.replace(/-/g, ' '));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [slug]);

  const handleDelete = async (b) => {
    if (!confirm('Delete this block?')) return;
    try {
      await api.delete(`/blocks/${b._id}`);
      setBlocks(prev => prev.filter(x => x._id !== b._id));
      toast.success('Deleted');
    } catch { toast.error('Failed'); }
  };

  if (loading) return <div className="text-center py-20 text-cyan-400">Loading {slug}...</div>;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="text-center">
        <h1 className="cyber-title text-4xl capitalize">{pageTitle}</h1>
        <p className="text-zinc-400 mt-2">Custom layout page</p>
      </div>

      {user?.role === 'admin' && (
        <section className="glass p-6 rounded-3xl border border-cyan-500/30 shadow-[0_0_30px_rgba(34,211,238,0.1)]">
          <h2 className="text-xl font-bold text-cyan-400 mb-4">Admin Broadcast</h2>
          <BlockComposer capability="custom" component={slug} onCreated={() => load()} />
        </section>
      )}

      <section>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {blocks.map(b => (
            <BlockCard key={b._id} block={b} canDelete={user?.role === 'admin'} onDelete={handleDelete} />
          ))}
          {blocks.length === 0 && (
            <div className="col-span-full glass p-12 text-center text-zinc-500">
              No content in this page yet. Admin can add blocks above.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}