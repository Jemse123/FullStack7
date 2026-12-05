import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { User, Mail, Lock, Phone, ArrowRight, ShieldCheck } from 'lucide-react';

export default function SignUp() {
  const { signup } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { 
      await signup(form.name, form.email, form.phone, form.password); 
      nav('/verify'); 
    } catch (err) { toast.error(err.response?.data?.message || err.message); }
    finally { setBusy(false); }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="min-h-[80vh] flex items-center justify-center relative z-10 perspective-1000 px-4 py-10">
      
      {/* 3D Holographic Sign Up Card */}
      <motion.div 
        initial={{ opacity: 0, y: 50, rotateX: 20 }} 
        animate={{ opacity: 1, y: 0, rotateX: 0 }} 
        transition={{ duration: 0.8, type: 'spring' }}
        className="relative w-full max-w-md"
      >
        {/* Spinning Rainbow Border */}
        <div className="cyber-card" />

        {/* Glass Card Content */}
        <div className="relative bg-black/85 backdrop-blur-3xl p-6 md:p-8 rounded-[2rem] border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden z-10">
          
          {/* Internal ambient glow */}
          <div className="absolute top-[-50px] left-[-50px] w-40 h-40 bg-cyan-500/20 blur-3xl rounded-full pointer-events-none" />
          <div className="absolute bottom-[-50px] right-[-50px] w-40 h-40 bg-pink-500/20 blur-3xl rounded-full pointer-events-none" />

          <div className="text-center mb-6 relative z-10">
            <motion.h1 
              animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }} 
              transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
              className="text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]"
            >
              Create Account
            </motion.h1>
            <p className="text-zinc-400 text-[10px] md:text-xs mt-2 uppercase tracking-widest font-bold flex items-center justify-center gap-2">
              <ShieldCheck size={12} className="text-cyan-400" /> Secure Registration
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4 relative z-10">
            
            {/* Name Input */}
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <User size={18} className="text-cyan-400 group-focus-within:animate-pulse" />
              </div>
              <input 
                type="text" 
                value={form.name} 
                onChange={set('name')} 
                required 
                placeholder="Full Name"
                className="neon-input w-full pl-10 pr-4 py-3 rounded-xl text-white placeholder-zinc-500 font-medium"
              />
            </div>

            {/* Email Input */}
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail size={18} className="text-purple-400 group-focus-within:animate-pulse" />
              </div>
              <input 
                type="email" 
                value={form.email} 
                onChange={set('email')} 
                required 
                placeholder="Email Address"
                className="neon-input w-full pl-10 pr-4 py-3 rounded-xl text-white placeholder-zinc-500 font-medium"
              />
            </div>

            {/* Phone Input */}
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Phone size={18} className="text-pink-400 group-focus-within:animate-pulse" />
              </div>
              <input 
                type="tel" 
                value={form.phone} 
                onChange={set('phone')} 
                required 
                placeholder="+251..."
                className="neon-input w-full pl-10 pr-4 py-3 rounded-xl text-white placeholder-zinc-500 font-medium"
              />
            </div>

            {/* Password Input */}
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock size={18} className="text-emerald-400 group-focus-within:animate-pulse" />
              </div>
              <input 
                type="password" 
                value={form.password} 
                onChange={set('password')} 
                required 
                minLength={6}
                placeholder="Password (min 6 chars)"
                className="neon-input w-full pl-10 pr-4 py-3 rounded-xl text-white placeholder-zinc-500 font-medium"
              />
            </div>

            {/* Password strength indicator */}
            {form.password.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="flex gap-1"
              >
                {[1,2,3,4].map(i => (
                  <div 
                    key={i}
                    className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                      form.password.length >= i * 2 
                        ? 'bg-gradient-to-r from-cyan-400 to-pink-500 shadow-[0_0_8px_rgba(236,72,153,0.6)]' 
                        : 'bg-white/10'
                    }`}
                  />
                ))}
              </motion.div>
            )}

            <button 
              className="w-full relative group overflow-hidden rounded-xl p-[2px] mt-2" 
              disabled={busy}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 animate-shifting-gradient" />
              <div className="relative bg-black/80 backdrop-blur-md px-4 py-3 rounded-xl transition-all group-hover:bg-transparent flex items-center justify-center gap-2">
                <span className="text-white font-black tracking-widest uppercase text-sm">{busy ? 'Creating...' : 'Create Account'}</span>
                {!busy && <ArrowRight size={18} className="text-white group-hover:translate-x-2 transition-transform" />}
              </div>
            </button>

          </form>

          <p className="text-sm text-zinc-400 text-center mt-6 relative z-10">
            Have an account? <Link to="/signin" className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500 font-bold hover:underline">Sign in</Link>
          </p>

        </div>
      </motion.div>
    </div>
  );
}