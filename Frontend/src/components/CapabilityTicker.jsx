import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function CapabilityTicker({ capabilities }) {
  const navigate = useNavigate();

  // Duplicate the array so the scroll is seamless
  const doubledCapabilities = [...capabilities, ...capabilities];

  return (
    <div className="w-full overflow-hidden bg-black/80 border-b border-white/10 py-2.5 relative z-40 backdrop-blur-xl">
      {/* Gradient edges for a fading effect */}
      <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-black to-transparent z-10 pointer-events-none" />
      <div className="absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-black to-transparent z-10 pointer-events-none" />

      <div className="marquee-content gap-8 items-center">
        {doubledCapabilities.map((cap, i) => {
          const Icon = cap.icon;
          return (
            <div 
              key={`${cap.title}-${i}`} 
              onClick={() => navigate(`/?tag=${encodeURIComponent(cap.title)}`)}
              className="flex items-center gap-2 cursor-pointer group px-2"
            >
              <Icon size={16} className={`${cap.textColor} group-hover:animate-pulse`} />
              <span className={`text-xs md:text-sm font-black tracking-[0.2em] uppercase text-transparent bg-clip-text bg-gradient-to-r ${cap.gradient} ticker-glow-text group-hover:scale-110 transition-transform`}>
                {cap.title}
              </span>
              <span className="text-zinc-600 ml-6">✦</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}