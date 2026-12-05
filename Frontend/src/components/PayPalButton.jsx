import { useEffect, useRef, useState } from 'react';
import { CreditCard, ShieldCheck, Zap, Lock, Sparkles, ExternalLink, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const PAYPAL_LINK = "https://www.paypal.com/ncp/payment/99XS6U8ARUJ7C";

export default function PayPalButton({ amount = 5, currency = "USD", onRedirect }) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }} 
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, type: "spring", bounce: 0.4 }}
      className="relative w-full max-w-md mx-auto perspective-1000"
    >
      {/* Dynamic Animated Background Aura */}
      <div className="absolute -inset-2 bg-gradient-to-r from-fuchsia-600 via-cyan-500 to-emerald-400 rounded-[2.5rem] blur-2xl opacity-30 animate-[pulse_4s_ease-in-out_infinite] pointer-events-none" />

      {/* Main Glass Card */}
      <div className="relative bg-[#05050a]/80 backdrop-blur-3xl border border-white/10 rounded-[2rem] p-8 overflow-hidden shadow-[0_0_80px_rgba(34,211,238,0.15)] group">
        
        {/* Cyber Grid Overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
        
        {/* Moving Scanline */}
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-50 animate-[scan_3s_linear_infinite]" />
        
        {/* Decorative Corner Accents */}
        <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-cyan-500/40 rounded-tl-xl pointer-events-none" />
        <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-fuchsia-500/40 rounded-br-xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between mb-8 relative z-10">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-500 blur-md opacity-50 animate-pulse" />
              <div className="relative p-3.5 rounded-2xl bg-gradient-to-br from-[#0070ba] to-[#1546a0] border border-blue-400/50 shadow-[0_0_15px_rgba(0,112,186,0.5)]">
                <CreditCard size={24} className="text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-white font-black text-2xl tracking-tight uppercase flex items-center gap-2">
                PayPal <CheckCircle size={14} className="text-blue-400" />
              </h3>
              <p className="text-[10px] text-blue-300 font-black tracking-[0.3em] uppercase">Secure Node Active</p>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <div className="flex items-center gap-1.5 px-3 py-1 bg-green-500/10 border border-green-500/20 rounded-full">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-ping" />
              <span className="text-[10px] font-bold text-green-400 uppercase tracking-wider">Online</span>
            </div>
          </div>
        </div>

        {/* Amount Display */}
        <div className="relative mb-8 p-5 rounded-2xl bg-gradient-to-br from-white/5 to-transparent border border-white/10 flex items-center justify-between z-10 overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/20 blur-3xl rounded-full" />
          <div>
            <p className="text-[10px] text-zinc-400 uppercase tracking-[0.2em] font-bold mb-2">Total Amount</p>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white via-blue-100 to-blue-300 drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">
                ${amount}
              </span>
              <span className="text-lg font-black text-blue-400">{currency}</span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="inline-flex items-center gap-1.5 bg-gradient-to-r from-emerald-500/20 to-green-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20 text-[10px] font-bold text-emerald-300">
              <Lock size={12} className="text-emerald-400" /> 256-Bit Encrypted
            </div>
            <p className="text-[9px] text-zinc-500">One-time payment</p>
          </div>
        </div>

        {/* The Hyper-Neon Button */}
        <div className="relative z-10 mb-6">
          <a 
            href={PAYPAL_LINK}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onRedirect}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className="relative group flex items-center justify-center w-full py-4 rounded-2xl bg-black overflow-hidden transition-all duration-300 border border-blue-500/30 hover:border-blue-400"
          >
            {/* Liquid Gradient Fill on Hover */}
            <div className={`absolute inset-0 bg-gradient-to-r from-[#0070ba] via-[#00457c] to-[#0070ba] transition-transform duration-500 ease-out ${isHovered ? 'scale-x-100' : 'scale-x-0'} origin-left`} />
            
            {/* Neon Glow Outline */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 shadow-[inset_0_0_20px_rgba(0,112,186,0.8)] pointer-events-none rounded-2xl" />
            
            {/* Button Content */}
            <span className="relative z-10 flex items-center gap-3 text-white font-black tracking-widest uppercase text-sm group-hover:text-white transition-colors duration-300">
              <Zap size={18} className="text-yellow-400 group-hover:text-white transition-colors" />
              Proceed to PayPal
              <ExternalLink size={16} className="opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </span>
          </a>
          <p className="text-center text-[10px] text-zinc-500 mt-4 flex items-center justify-center gap-2">
            <ShieldCheck size={12} className="text-blue-500" /> You will be securely redirected to PayPal
          </p>
        </div>

        {/* Footer Badges */}
        <div className="relative z-10 grid grid-cols-2 gap-4 pt-6 border-t border-white/5">
          <div className="flex items-center gap-2 text-[11px] text-zinc-300 bg-white/5 py-2 px-3 rounded-lg border border-white/5">
            <Zap size={14} className="text-yellow-400" />
            <span className="font-bold tracking-wide">Instant Activation</span>
          </div>
          <div className="flex items-center justify-center gap-2 text-[11px] text-zinc-300 bg-white/5 py-2 px-3 rounded-lg border border-white/5">
            <Sparkles size={14} className="text-fuchsia-400" />
            <span className="font-bold tracking-wide">Premium Tier</span>
          </div>
        </div>
      </div>

      {/* Global CSS for custom animations */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scan {
          0% { transform: translateY(-100%); opacity: 0; }
          10% { opacity: 0.5; }
          90% { opacity: 0.5; }
          100% { transform: translateY(400px); opacity: 0; }
        }
      `}} />
    </motion.div>
  );
}
