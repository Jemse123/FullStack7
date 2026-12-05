import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, XCircle, Download, ZoomIn, ExternalLink, User, Mail, Phone, Calendar } from 'lucide-react';
import api from '../lib/api';
import toast from 'react-hot-toast';

export default function DocumentPreviewModal({ isOpen, onClose, docUrl, docTitle, user, type, onApproved }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(false);

  if (!isOpen) return null;

  const isImage = docUrl && /\.(jpg|jpeg|png|gif|webp)$/i.test(docUrl);

  const handleAction = async (status) => {
    setBusy(true);
    try {
      if (type === 'user') {
        await api.patch(`/admin/users/${user._id}/status`, { status, approvalNote: note });
      } else if (type === 'payment') {
        await api.patch(`/admin/payments/${user._id}/status`, { status, approvalNote: note });
      }
      toast.success(`Marked as ${status}`);
      onApproved?.();
      onClose();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[500] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, y: 30 }} animate={{ scale: 1, y: 0 }}
          onClick={e => e.stopPropagation()}
          className="relative w-full max-w-5xl max-h-[95vh] flex flex-col"
        >
          <div className="absolute -inset-1 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 rounded-2xl blur-md opacity-60" />

          <div className="relative bg-black/95 rounded-2xl border border-white/20 flex flex-col overflow-hidden max-h-[95vh]">
            {/* Header */}
            <div className="p-4 border-b border-white/10 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500">
                  {docTitle || 'Document Preview'}
                </h2>
                {user?.name && <p className="text-xs text-zinc-400 mt-0.5">{user.name}</p>}
              </div>
              <button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={22} /></button>
            </div>

            <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
              {/* Preview side */}
              <div className="flex-1 bg-black/60 flex items-center justify-center p-4 overflow-auto min-h-[40vh] relative">
                {!docUrl ? (
                  <div className="text-zinc-500 text-center">
                    <p>No document uploaded</p>
                  </div>
                ) : isImage ? (
                  <>
                    <img
                      src={docUrl} alt="Document"
                      className={`transition-all duration-300 cursor-zoom-in ${zoom ? 'max-w-none max-h-none scale-100' : 'max-w-full max-h-[70vh] object-contain'}`}
                      onClick={() => setZoom(!zoom)}
                    />
                    <div className="absolute top-3 right-3 flex gap-1">
                      <button onClick={() => setZoom(!zoom)} className="bg-black/70 hover:bg-black text-white p-1.5 rounded-lg">
                        <ZoomIn size={14} />
                      </button>
                      <a href={docUrl} target="_blank" rel="noreferrer" className="bg-black/70 hover:bg-black text-white p-1.5 rounded-lg">
                        <ExternalLink size={14} />
                      </a>
                      <a href={docUrl} download className="bg-black/70 hover:bg-black text-white p-1.5 rounded-lg">
                        <Download size={14} />
                      </a>
                    </div>
                  </>
                ) : (
                  <a href={docUrl} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline flex items-center gap-2">
                    <ExternalLink size={16} /> Open document in new tab
                  </a>
                )}
              </div>

              {/* Details side */}
              <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-white/10 bg-black/40 p-4 space-y-3 overflow-y-auto shrink-0">
                {user && (
                  <>
                    <div className="text-xs font-black text-cyan-400 uppercase mb-2">User Info</div>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center gap-2 text-zinc-300">
                        <User size={12} className="text-zinc-500" /> {user.name}
                      </div>
                      <div className="flex items-center gap-2 text-zinc-300">
                        <Mail size={12} className="text-zinc-500" /> {user.email}
                      </div>
                      {user.phone && (
                        <div className="flex items-center gap-2 text-zinc-300">
                          <Phone size={12} className="text-zinc-500" /> {user.phone}
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-zinc-300">
                        <Calendar size={12} className="text-zinc-500" /> Joined {new Date(user.createdAt || Date.now()).toLocaleDateString()}
                      </div>
                    </div>
                  </>
                )}

                <div className="border-t border-white/10 pt-3">
                  <label className="label">Approval Note (optional)</label>
                  <textarea
                    className="input text-xs"
                    rows={3}
                    placeholder="Add a comment for the user..."
                    value={note}
                    onChange={e => setNote(e.target.value)}
                  />
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    onClick={() => handleAction('approved')}
                    disabled={busy}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-black text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Check size={16} /> Approve
                  </button>
                  <button
                    onClick={() => handleAction('rejected')}
                    disabled={busy}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-500 text-white font-black text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <XCircle size={16} /> Reject
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}