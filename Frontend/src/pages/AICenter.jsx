import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Send, Bot, User, Sparkles, Loader2 } from 'lucide-react';
import api from '../lib/api';
import toast from 'react-hot-toast';

export default function AICenter() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! I'm DeepSeek, your AI assistant. I can help with code, ideas, analysis, and anything you need. What can I help you with?" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    const newMessages = [...messages, { role: 'user', content: text }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const { data } = await api.post('/ai/chat', {
        messages: newMessages.map(m => ({ role: m.role, content: m.content })),
      });
      setMessages([...newMessages, { role: 'assistant', content: data.reply }]);
    } catch (e) {
      const err = e.response?.data?.message || 'AI request failed';
      toast.error(err);
      setMessages([...newMessages, { role: 'assistant', content: '⚠️ ' + err }]);
    } finally {
      setLoading(false);
    }
  };

  const clear = () => {
    setMessages([{ role: 'assistant', content: 'Chat cleared. How can I help?' }]);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4 py-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 via-pink-500 to-cyan-400 flex items-center justify-center shadow-[0_0_30px_rgba(168,85,247,0.5)]"
          >
            <Sparkles size={22} className="text-white" />
          </motion.div>
          <div>
            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500">
              AI Center · DeepSeek
            </h1>
            <p className="text-xs text-zinc-500">Powered by DeepSeek v3</p>
          </div>
        </div>
        <button onClick={clear} className="text-xs text-zinc-400 hover:text-red-400 px-3 py-1.5 rounded-lg border border-white/10 hover:border-red-400/40 transition">
          Clear chat
        </button>
      </div>

      <div className="glass rounded-2xl border border-white/10 overflow-hidden flex flex-col" style={{ height: 'calc(100vh - 260px)' }}>
        <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'assistant' && (
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-400 flex items-center justify-center shrink-0 shadow-lg">
                  <Bot size={16} className="text-white" />
                </div>
              )}
              <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl whitespace-pre-wrap text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border border-cyan-400/30 text-white'
                  : 'bg-black/50 border border-white/10 text-zinc-200'
              }`}>
                {m.content}
              </div>
              {m.role === 'user' && (
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center shrink-0">
                  <User size={16} className="text-white" />
                </div>
              )}
            </motion.div>
          ))}
          {loading && (
            <div className="flex gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-400 flex items-center justify-center">
                <Bot size={16} className="text-white" />
              </div>
              <div className="bg-black/50 border border-white/10 px-4 py-2.5 rounded-2xl">
                <Loader2 size={16} className="text-purple-400 animate-spin" />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="p-3 border-t border-white/10 bg-black/40">
          <div className="flex gap-2">
            <input
              className="input flex-1"
              placeholder="Ask DeepSeek anything..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), send())}
              disabled={loading}
            />
            <button
              onClick={send}
              disabled={loading || !input.trim()}
              className="px-4 rounded-xl bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 text-white font-black disabled:opacity-50"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}