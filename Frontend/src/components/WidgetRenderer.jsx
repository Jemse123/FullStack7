import { motion } from 'framer-motion';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function WidgetRenderer({ widget }) {
  const { type, title, config } = widget;

  const Wrapper = ({ children, custom }) => (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass p-4 rounded-2xl overflow-hidden ${custom || ''}`}
    >
      {title && (
        <div className="inline-block max-w-full px-3 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-[10px] font-black text-cyan-400 uppercase tracking-widest mb-3 shadow-[0_0_10px_rgba(34,211,238,0.2)] truncate">
          {title.trim()}
        </div>
      )}
      {children}
    </motion.div>
  );

  if (type === 'stat') {
    return (
      <Wrapper>
        <div className="text-center">
          <div className="text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500">
            {config.value || '0'}
          </div>
          {config.label && <div className="text-[10px] text-zinc-500 uppercase mt-1">{config.label}</div>}
          {config.sub && <div className="text-xs text-zinc-400 mt-1">{config.sub}</div>}
        </div>
      </Wrapper>
    );
  }

  if (type === 'text') {
    return (
      <Wrapper>
        <p className="text-sm text-zinc-300 whitespace-pre-wrap">{config.content ? config.content.trim() : ''}</p>
      </Wrapper>
    );
  }

  if (type === 'image') {
    return (
      <Wrapper>
        {config.url && (
          <a href={config.link || config.url} target="_blank" rel="noreferrer">
            <img src={config.url} alt={title || ''} className="w-full rounded-xl" />
          </a>
        )}
      </Wrapper>
    );
  }

  if (type === 'video') {
    return (
      <Wrapper>
        {config.url && (
          <video src={config.url} controls className="w-full rounded-xl max-h-96" />
        )}
      </Wrapper>
    );
  }

  if (type === 'iframe') {
    return (
      <Wrapper>
        {config.url && (
          <iframe src={config.url} title={title || 'embed'} className="w-full rounded-xl border-0" style={{ height: config.height || 300 }} />
        )}
      </Wrapper>
    );
  }

  if (type === 'html') {
    return (
      <Wrapper>
        <div dangerouslySetInnerHTML={{ __html: config.html || '' }} />
      </Wrapper>
    );
  }

  if (type === 'chart') {
    const data = config.data || [];
    return (
      <Wrapper>
        <div style={{ height: config.height || 200 }}>
          <ResponsiveContainer width="100%" height="100%">
            {config.chartType === 'line' ? (
              <LineChart data={data}>
                <XAxis dataKey="name" stroke="#71717a" fontSize={10} />
                <YAxis stroke="#71717a" fontSize={10} />
                <Tooltip contentStyle={{ background: '#0a0a0f', border: '1px solid #ffffff22', borderRadius: 8 }} />
                <Line type="monotone" dataKey="value" stroke={config.color || '#22d3ee'} strokeWidth={2} />
              </LineChart>
            ) : config.chartType === 'pie' ? (
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                  {data.map((_, i) => <Cell key={i} fill={['#22d3ee','#7c5cff','#ec4899','#10b981','#f59e0b'][i % 5]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#0a0a0f', border: '1px solid #ffffff22', borderRadius: 8 }} />
              </PieChart>
            ) : (
              <BarChart data={data}>
                <XAxis dataKey="name" stroke="#71717a" fontSize={10} />
                <YAxis stroke="#71717a" fontSize={10} />
                <Tooltip contentStyle={{ background: '#0a0a0f', border: '1px solid #ffffff22', borderRadius: 8 }} />
                <Bar dataKey="value" fill={config.color || '#22d3ee'} radius={[4,4,0,0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </Wrapper>
    );
  }

  if (type === 'button') {
    const Btn = config.link ? 'a' : 'button';
    const props = config.link ? { href: config.link, target: '_blank', rel: 'noreferrer' } : { onClick: () => config.action === 'navigate' && config.target && (window.location.href = config.target) };
    return (
      <Wrapper>
        <Btn
          {...props}
          className="block w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 text-white font-black text-center hover:scale-[1.02] transition"
        >
          {config.label || 'Click me'}
        </Btn>
      </Wrapper>
    );
  }

  if (type === 'links') {
    return (
      <Wrapper>
        <div className="space-y-1">
          {(config.links || []).map((l, i) => (
            <a key={i} href={l.url} target="_blank" rel="noreferrer" className="block px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm text-cyan-400 transition">
              {l.label} â†’
            </a>
          ))}
        </div>
      </Wrapper>
    );
  }

  return null;
}

