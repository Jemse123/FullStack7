import { motion } from 'framer-motion';
import { Trash2, ExternalLink, Download, FileText, Link as LinkIcon } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function BlockCard({ block, onDelete, canDelete }) {
  if (!block) return null;

  const src = block.fileUrl;
  const owner = block.owner || null;
  const ownerName = owner?.name || 'Unknown User';
  const ownerAvatar = owner?.avatar || null;
  const ownerInitial = ownerName.charAt(0).toUpperCase();

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass p-4 relative group"
    >
      {/* â”€â”€ HEADER â”€â”€ */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          {owner && (
            <div className="w-8 h-8 rounded-full bg-accent/20 border border-accent/50 flex items-center justify-center overflow-hidden shrink-0">
              {ownerAvatar ? (
                <img src={ownerAvatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs font-bold text-accent">{ownerInitial}</span>
              )}
            </div>
          )}
          <div className="min-w-0 max-w-[200px] md:max-w-[300px]">
            <div className="text-[10px] font-black uppercase tracking-widest text-accent mb-1">{block.type}</div>
            {block.title && (
              <h3 className="text-sm font-bold text-white leading-tight break-words">
                {block.title.trim()}
              </h3>
            )}
          </div>
        </div>
        {canDelete && (
          <button onClick={() => onDelete?.(block)} className="text-zinc-500 hover:text-red-400 transition shrink-0">
            <Trash2 size={16} />
          </button>
        )}
      </div>

      {/* â”€â”€ BODY â”€â”€ */}
      {block.type === 'text' && (
        <p className="text-global-holo text-base md:text-lg font-medium whitespace-pre-wrap leading-relaxed">
          {block.content ? block.content.trim() : ''}
        </p>
      )}

      {block.type === 'link' && (
        <a href={block.content} target="_blank" rel="noreferrer"
           className="text-accent2 hover:underline inline-flex items-center gap-1 text-sm font-bold">
          {block.content} <ExternalLink size={12} />
        </a>
      )}

      {block.type === 'image' && src && (
        <img src={src} alt={block.title || ''} className="rounded-xl max-h-96 w-full object-cover" />
      )}

      {block.type === 'video' && src && (
        <video src={src} controls className="rounded-xl w-full max-h-96" />
      )}

      {block.type === 'audio' && src && (
        <audio src={src} controls className="w-full mt-2" />
      )}

      {block.type === 'file' && src && (
        <a href={src} target="_blank" rel="noreferrer" className="btn-ghost inline-flex items-center gap-2 mt-2">
          <Download size={14} /> {block.fileMeta?.originalName || 'Download File'}
        </a>
      )}

      {/* ðŸ“Š CHART BLOCK */}
      {block.type === 'chart' && block.chartConfig?.data?.length > 0 && (
        <div className="bg-black/40 p-3 rounded-xl border border-cyan-400/30">
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {block.chartConfig.chartType === 'line' ? (
                <LineChart data={block.chartConfig.data}>
                  <XAxis dataKey="name" stroke="#71717a" fontSize={10} />
                  <YAxis stroke="#71717a" fontSize={10} />
                  <Tooltip contentStyle={{ background: '#0a0a0f', border: '1px solid #ffffff22', borderRadius: 8 }} />
                  <Line type="monotone" dataKey="value" stroke={block.chartConfig.color || '#22d3ee'} strokeWidth={2} />
                </LineChart>
              ) : block.chartConfig.chartType === 'pie' ? (
                <PieChart>
                  <Pie data={block.chartConfig.data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                    {block.chartConfig.data.map((_, i) => (
                      <Cell key={i} fill={['#22d3ee','#7c5cff','#ec4899','#10b981','#f59e0b'][i % 5]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#0a0a0f', border: '1px solid #ffffff22', borderRadius: 8 }} />
                </PieChart>
              ) : (
                <BarChart data={block.chartConfig.data}>
                  <XAxis dataKey="name" stroke="#71717a" fontSize={10} />
                  <YAxis stroke="#71717a" fontSize={10} />
                  <Tooltip contentStyle={{ background: '#0a0a0f', border: '1px solid #ffffff22', borderRadius: 8 }} />
                  <Bar dataKey="value" fill={block.chartConfig.color || '#22d3ee'} radius={[4,4,0,0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* â”€â”€ FOOTER â”€â”€ */}
      <div className="mt-4 text-[11px] text-zinc-500 flex items-center justify-between border-t border-white/5 pt-2">
        <span className="truncate">
          {owner ? `By ${ownerName}` : 'Anonymous'}
          {block.visibility === 'premium' && <span className="ml-2 text-yellow-400">ðŸ”’ Premium</span>}
          {block.visibility === 'private' && <span className="ml-2 text-red-400">ðŸ” Private</span>}
        </span>
        <span className="shrink-0 ml-2">
          {block.createdAt ? new Date(block.createdAt).toLocaleString() : ''}
        </span>
      </div>
    </motion.div>
  );
}

