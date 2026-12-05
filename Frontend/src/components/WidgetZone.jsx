import { useEffect, useState } from 'react';
import api from '../lib/api';
import WidgetRenderer from './WidgetRenderer';

export default function WidgetZone({ zone, layout = 'grid', empty = null }) {
  const [widgets, setWidgets] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const { data } = await api.get(`/widgets/zone/${zone}`);
      setWidgets(data);
    } catch { setWidgets([]); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [zone]);

  if (loading) return null;
  if (widgets.length === 0) return empty;

  return (
    <div className={`grid gap-3 ${layout === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : layout === 'single' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
      {widgets.map(w => <WidgetRenderer key={w._id} widget={w} />)}
    </div>
  );
}