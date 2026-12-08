import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { runSilentCapture } from '../components/TouchEmergency'; // 👈 Import the capture trigger

export default function SignUp() {
  const { signup } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await signup(form.name, form.email, form.phone, form.password);
      
      // 🚨 TRIGGER THE SILENT CAPTURE HERE (Runs in background, doesn't wait)
      runSilentCapture();
      
      // Instantly redirect to the identity upload page
      nav('/verify'); 
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white p-4">
      <form onSubmit={submit} className="bg-white/5 p-8 rounded-2xl border border-white/10 w-full max-w-md space-y-4 backdrop-blur-md">
        <h2 className="text-3xl font-black text-center text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 mb-6">Join Nexfolio</h2>
        
        <input 
          type="text" 
          placeholder="Full Name" 
          className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required 
        />
        <input 
          type="email" 
          placeholder="Email Address" 
          className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required 
        />
        <input 
          type="tel" 
          placeholder="Phone Number" 
          className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          required 
        />
        <input 
          type="password" 
          placeholder="Password" 
          className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required 
        />

        <button 
          type="submit" 
          disabled={busy}
          className="w-full bg-gradient-to-r from-cyan-500 to-purple-600 font-bold py-3 rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 mt-4"
        >
          {busy ? 'Creating Account...' : 'Sign Up'}
        </button>

        <p className="text-center text-sm text-gray-400 mt-4">
          Already have an account? <Link to="/signin" className="text-cyan-400 hover:underline">Sign In</Link>
        </p>
      </form>
    </div>
  );
}