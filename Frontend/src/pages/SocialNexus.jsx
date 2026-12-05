import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import * as LucideIcons from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Lock, ArrowLeft } from "lucide-react";

// 🛡️ BULLETPROOF ICON RESOLVER — never returns undefined
// 🛡️ BULLETPROOF ICON RESOLVER
const FALLBACK_ICON = LucideIcons.Link || LucideIcons.Link2 || LucideIcons.ExternalLink;

const SafeIcon = (iconName) => {
  if (!iconName || typeof iconName !== 'string') return FALLBACK_ICON;
  let Comp = LucideIcons[iconName];
  if (!Comp) {
    const cap = iconName.charAt(0).toUpperCase() + iconName.slice(1);
    Comp = LucideIcons[cap];
  }
  return Comp || FALLBACK_ICON;
};

const getSmartIcon = (platform) => {
  if (!platform) return FALLBACK_ICON;
  const p = platform.toLowerCase();
  
  // Only use icons that EXIST in this lucide version
  if (p.includes('youtube') || p.includes('video')) return LucideIcons.Play || FALLBACK_ICON;
  if (p.includes('tiktok')) return LucideIcons.Music || FALLBACK_ICON;
  if (p.includes('instagram') || p.includes('insta')) return LucideIcons.Camera || FALLBACK_ICON;
  if (p.includes('facebook')) return LucideIcons.Users || FALLBACK_ICON;
  if (p.includes('linkedin')) return LucideIcons.Briefcase || FALLBACK_ICON;
  if (p.includes('telegram') || p.includes('tele')) return LucideIcons.Send || FALLBACK_ICON;
  if (p.includes('whatsapp')) return LucideIcons.MessageCircle || FALLBACK_ICON;
  if (p.includes('github')) return LucideIcons.Github || FALLBACK_ICON;
  if (p.includes('discord')) return LucideIcons.MessageSquare || FALLBACK_ICON;
  if (p.includes('email') || p.includes('mail') || p.includes('@')) return LucideIcons.Mail || FALLBACK_ICON;
  if (p.includes('phone') || p.includes('call') || p.includes('contact')) return LucideIcons.Phone || FALLBACK_ICON;
  if (p.includes('website') || p.includes('web') || p.includes('link')) return LucideIcons.Globe || FALLBACK_ICON;
  
  return FALLBACK_ICON;
};

export default function SocialNexus() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [links, setLinks] = useState([]);

  useEffect(() => {
    api.get("/sociallinks").then(res => setLinks(res.data)).catch(() => {});
  }, [user]);

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: "linear-gradient(#22d3ee 1px, transparent 1px), linear-gradient(90deg, #22d3ee 1px, transparent 1px)", backgroundSize: "40px 40px" }} />

      <button onClick={() => nav("/")} className="absolute top-8 left-8 flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
        <ArrowLeft size={20} /> Back to Home
      </button>

      <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-400 to-pink-500 mb-12 tracking-widest uppercase drop-shadow-[0_0_20px_rgba(99,102,241,0.5)] text-center">
        Social Nexus
      </h2>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 max-w-4xl w-full relative z-10">
        {links.map((link, i) => {
          const Icon = getSmartIcon(link.platform);
          const isLocked = link.isPrivate && user?.plan !== "premium" && user?.role !== "admin";
          return (
            <motion.div
              key={link._id}
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1, type: "spring" }}
              className="relative group rounded-2xl bg-white/5 border border-white/10 p-6 flex flex-col items-center gap-4 hover:bg-white/10"
            >
              {isLocked ? (
                <div className="flex flex-col items-center gap-2 opacity-50">
                  <div className="w-16 h-16 rounded-full flex items-center justify-center bg-zinc-800 border border-zinc-700">
                    <Lock size={32} className="text-zinc-500" />
                  </div>
                  <span className="font-bold text-zinc-500 text-sm">Locked</span>
                </div>
              ) : (
                <a href={link.url} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-4 w-full">
                  <div className={"w-16 h-16 rounded-full flex items-center justify-center bg-gradient-to-br " + (link.color || "from-cyan-400 to-blue-500") + " shadow-[0_0_20px_currentColor] group-hover:scale-110 transition-transform"}>
                    <Icon size={32} className="text-white" />
                  </div>
                  <span className="font-bold text-white text-sm tracking-wider">{link.platform}</span>
                </a>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
