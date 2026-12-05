import { useState } from 'react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { Upload, Send, BarChart3, Lock, Globe, EyeOff, Image as ImageIcon } from 'lucide-react';

const TYPES = [
  { key: 'text', label: 'Text', icon: '📝' },
  { key: 'image', label: 'Image', icon: '🖼️' },
  { key: 'video', label: 'Video', icon: '🎬' },
  { key: 'audio', label: 'Audio', icon: '🎵' },
  { key: 'file', label: 'File', icon: '📎' },
  { key: 'link', label: 'Link', icon: '🔗' },
  { key: 'chart', label: 'Chart', icon: '📊' },
];

const VISIBILITIES = [
  { key: 'public', label: 'Public', icon: Globe, color: 'text-green-400', desc: 'Everyone can see' },
  { key: 'premium', label: 'Premium', icon: Lock, color: 'text-yellow-400', desc: 'Only premium users' },
  { key: 'private', label: 'Private', icon: EyeOff, color: 'text-red-400', desc: 'Only you (admin)' },
];

export default function BlockComposer({ projectId = null, capability = '', component = '', onCreated }) {
  const [type, setType] = useState('text');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [files, setFiles] = useState([]);
  const [visibility, setVisibility] = useState('public');
  const [batchMode, setBatchMode] = useState(false);
  const [chartData, setChartData] = useState([
    { name: 'Item 1', value: 50 },
    { name: 'Item 2', value: 80 },
  ]);
  const [chartType, setChartType] = useState('bar');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  const needsFile = ['image', 'video', 'audio', 'file'].includes(type);

  const reset = () => {
    setTitle(''); setContent(''); setFiles([]); setProgress(0);
    setChartData([{ name: 'Item 1', value: 50 }, { name: 'Item 2', value: 80 }]);
  };

  const uploadFile = async (file) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await api.post('/uploads', fd, {
      onUploadProgress: (e) => {
        if (e.total) setProgress(Math.round((e.loaded * 100) / e.total));
      },
    });
    return res.data;
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setProgress(0);
    try {
      // ── CHART TYPE ──
      if (type === 'chart') {
        const payload = {
          type: 'chart',
          title,
          chartConfig: { chartType, data: chartData, color: '#22d3ee' },
          project: projectId,
          capability,
          component,
          visibility,
        };
        const { data } = await api.post('/blocks', payload);
        onCreated?.(data);
        reset();
        toast.success('Chart published!');
        setBusy(false);
        return;
      }

      // ── BATCH MODE (multiple files) ──
      if (batchMode && files.length > 1 && needsFile) {
        const uploaded = [];
        for (const f of files) {
          const meta = await uploadFile(f);
          uploaded.push({
            type,
            title: title || f.name,
            fileUrl: meta.url,
            fileMeta: meta,
          });
        }
        const { data } = await api.post('/blocks/batch', {
          blocks: uploaded,
          project: projectId,
          capability,
          component,
          visibility,
          title,
        });
        data.blocks.forEach(b => onCreated?.(b));
        reset();
        toast.success(`${uploaded.length} blocks published as group!`);
        setBusy(false);
        return;
      }

      // ── INDIVIDUAL POST ──
      let fileUrl, fileMeta;
      if (needsFile && files[0]) {
        fileMeta = await uploadFile(files[0]);
        fileUrl = fileMeta.url;
      }
      const payload = {
        type, title,
        content: (type === 'text' || type === 'link') ? content : undefined,
        fileUrl, fileMeta,
        project: projectId,
        capability,
        component,
        visibility,
      };
      const { data } = await api.post('/blocks', payload);
      onCreated?.(data);
      reset();
      toast.success('Block published!');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="glass p-5 space-y-4 border border-white/10 rounded-2xl">
      {/* ── TYPE SELECTOR ── */}
      <div className="flex flex-wrap gap-2">
        {TYPES.map(t => (
          <button key={t.key} type="button"
            onClick={() => { setType(t.key); setContent(''); setFiles([]); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${type === t.key
              ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white shadow-lg'
              : 'bg-white/5 border border-white/10 text-zinc-400 hover:text-white'}`}>
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      {/* ── METADATA ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input className="input" placeholder="Title (optional)" value={title} onChange={e => setTitle(e.target.value)} />
        <select className="input" value={visibility} onChange={e => setVisibility(e.target.value)}>
          {VISIBILITIES.map(v => (
            <option key={v.key} value={v.key}>👁 {v.label} — {v.desc}</option>
          ))}
        </select>
      </div>

      {/* ── TEXT/LINK ── */}
      {(type === 'text' || type === 'link') && (
        type === 'text'
          ? <textarea rows={3} className="input" placeholder="Write your content..." value={content} onChange={e => setContent(e.target.value)} />
          : <input className="input" placeholder="https://..." value={content} onChange={e => setContent(e.target.value)} />
      )}

      {/* ── CHART BUILDER ── */}
      {type === 'chart' && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 size={16} className="text-cyan-400" />
            <span className="text-sm font-bold text-white">Chart Config</span>
          </div>
          <select className="input" value={chartType} onChange={e => setChartType(e.target.value)}>
            <option value="bar">Bar Chart</option>
            <option value="line">Line Chart</option>
            <option value="pie">Pie Chart</option>
          </select>
          <div className="space-y-2">
            {chartData.map((d, i) => (
              <div key={i} className="flex gap-2">
                <input className="input flex-1 text-sm py-1.5" placeholder="Label" value={d.name}
                  onChange={e => { const n = [...chartData]; n[i].name = e.target.value; setChartData(n); }} />
                <input type="number" className="input w-20 text-sm py-1.5 text-center" placeholder="Value" value={d.value}
                  onChange={e => { const n = [...chartData]; n[i].value = Number(e.target.value); setChartData(n); }} />
                <button type="button" onClick={() => setChartData(chartData.filter((_, idx) => idx !== i))}
                  className="text-red-400 hover:text-red-300 px-2">✕</button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setChartData([...chartData, { name: 'Item', value: 50 }])}
            className="text-xs font-bold text-cyan-400 hover:text-white">+ Add Data Point</button>
        </div>
      )}

      {/* ── FILE UPLOAD ── */}
      {needsFile && (
        <>
          <label className="flex items-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-white/20 cursor-pointer hover:border-cyan-400 bg-white/5 transition">
            <Upload size={18} className="text-cyan-400" />
            <span className="text-sm text-zinc-400 flex-1">
              {files.length === 0 ? `Choose ${type} file${batchMode ? 's (multiple allowed)' : ''}` :
               files.length === 1 ? files[0].name :
               `${files.length} files selected`}
            </span>
            <input type="file" multiple={batchMode} className="hidden"
              onChange={e => setFiles(Array.from(e.target.files || []))} />
          </label>

          {/* Batch mode toggle */}
          <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer bg-white/5 px-3 py-2 rounded-lg border border-white/10">
            <input type="checkbox" checked={batchMode} onChange={e => setBatchMode(e.target.checked)} className="accent-cyan-400" />
            <span>📦 Post multiple files <strong className="text-white">as ONE grouped block</strong> (uncheck to post individually)</span>
          </label>

          {progress > 0 && progress < 100 && (
            <div className="space-y-1">
              <div className="text-[10px] text-cyan-400">Uploading... {progress}%</div>
              <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-cyan-400 to-purple-500 transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </>
      )}

      <button className="btn-primary w-full py-3 inline-flex justify-center items-center gap-2 shadow-[0_0_20px_rgba(124,92,255,0.4)]" disabled={busy}>
        <Send size={16} /> {busy ? 'Publishing...' : 'Publish Block'}
      </button>
    </form>
  );
}