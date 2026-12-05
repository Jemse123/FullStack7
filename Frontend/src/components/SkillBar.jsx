import { motion } from 'framer-motion';

export default function SkillBar({ skill, onDelete, onUpdate }) {
  return (
    <div className="glass p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: skill.color || '#7c5cff' }}></div>
          <div>
            <div className="text-xs text-zinc-400">{skill.category}</div>
            <div className="font-medium">{skill.name}</div>
          </div>
        </div>
        <div className="text-sm font-semibold">{skill.level}%</div>
      </div>
      
      <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
        <motion.div 
          className="h-full"
          style={{ backgroundColor: skill.color || '#7c5cff' }}
          initial={{ width: 0 }} 
          animate={{ width: skill.level + '%' }}
          transition={{ duration: 0.8, ease: 'easeOut' }} 
        />
      </div>
      
      <div className="flex items-center gap-2 mt-4">
        <input type="range" min="0" max="100" value={skill.level}
          onChange={e => onUpdate({ ...skill, level: Number(e.target.value) })}
          className="flex-1 accent-zinc-400" />
        <button onClick={() => onDelete(skill)} className="btn-ghost text-xs px-2 py-1">Delete</button>
      </div>
    </div>
  );
}