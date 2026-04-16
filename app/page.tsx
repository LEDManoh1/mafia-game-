'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '@/lib/socket-context';
import { Plus, LogIn, Users, Shield, Ghost, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { generateRandomUsername } from '@/lib/utils';

export default function Home() {
  const [username, setUsername] = useState('');
  const [roomId, setRoomId] = useState('');
  const [view, setView] = useState<'initial' | 'join'>('initial');
  const { createRoom, joinRoom, roomState, loading } = useGame();
  const router = useRouter();

  // Load username from localStorage on mount
  useEffect(() => {
    const savedUsername = localStorage.getItem('mafia-username');
    if (savedUsername) setUsername(savedUsername);
  }, []);

  // Save username to localStorage when it changes
  useEffect(() => {
    if (username.trim()) {
      localStorage.setItem('mafia-username', username);
    }
  }, [username]);

  useEffect(() => {
    if (roomState?.roomId) {
      router.push(`/lobby/${roomState.roomId}`);
    }
  }, [roomState, router]);

  const ensureUsername = () => {
    if (!username.trim()) {
      const generated = generateRandomUsername();
      setUsername(generated);
      localStorage.setItem('mafia-username', generated);
      return generated;
    }
    return username;
  };

  const handleCreateRoom = () => {
    const name = ensureUsername();
    createRoom(name);
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomId.trim()) {
      toast.error('Please enter a room code');
      return;
    }
    const name = ensureUsername();
    joinRoom(roomId.toUpperCase(), name);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-[#0a0a0f] text-slate-100 overflow-hidden relative">
      {/* Background Decorative Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-[400px] z-10"
      >
        {/* Logo Section */}
        <div className="text-center mb-12 relative">
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="inline-block p-3 rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 border border-white/10 mb-6"
          >
            <Shield className="w-10 h-10 text-purple-400" />
          </motion.div>
          <motion.h1
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-6xl font-black tracking-tighter mb-2 bg-clip-text text-transparent bg-gradient-to-b from-white to-white/50"
          >
            MAFIA
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-slate-500 font-medium tracking-widest text-xs uppercase"
          >
            Social Deduction & Mystery
          </motion.p>
        </div>

        {/* Username Input - Always visible but subtle */}
        <div className="mb-8">
          <div className="relative group">
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Your Alias"
              className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-purple-500/30 transition-all text-center text-lg font-medium placeholder:text-slate-700 group-hover:bg-white/[0.07]"
            />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-20 group-focus-within:opacity-50 transition-opacity">
              <Ghost size={20} />
            </div>
          </div>
          <p className="text-[10px] text-center mt-2 text-slate-600 uppercase tracking-widest font-bold">
            Leave blank to auto-generate
          </p>
        </div>

        <AnimatePresence mode="wait">
          {view === 'initial' ? (
            <motion.div
              key="initial"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="flex flex-col gap-4"
            >
              <button
                disabled={loading}
                onClick={handleCreateRoom}
                className="group relative w-full bg-white text-black font-bold py-5 rounded-3xl overflow-hidden transition-all hover:scale-[1.02] active:scale-[0.98] shadow-2xl shadow-white/5 disabled:opacity-50"
              >
                <div className="relative z-10 flex items-center justify-center gap-3">
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Plus size={22} strokeWidth={3} />
                  )}
                  <span>{loading ? 'OPENING CHANNEL...' : 'CREATE ROOM'}</span>
                </div>
              </button>

              <button
                disabled={loading}
                onClick={() => setView('join')}
                className="w-full bg-white/5 hover:bg-white/10 text-white font-bold py-5 rounded-3xl border border-white/5 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              >
                <div className="flex items-center justify-center gap-3">
                  <LogIn size={22} strokeWidth={2.5} />
                  <span>JOIN ROOM</span>
                </div>
              </button>
            </motion.div>
          ) : (
            <motion.form
              key="join"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              onSubmit={handleJoinRoom}
              className="flex flex-col gap-4"
            >
              <div className="relative">
                <input
                  autoFocus
                  type="text"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  placeholder="ENTER ROOM CODE"
                  className="w-full bg-purple-500/10 border-2 border-purple-500/30 rounded-3xl px-6 py-5 focus:outline-none focus:border-purple-500 transition-all text-center text-xl font-black tracking-[0.2em] placeholder:text-purple-500/40 uppercase"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setView('initial')}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-slate-400 font-bold py-4 rounded-2xl transition-all"
                >
                  BACK
                </button>
                <button
                  type="submit"
                  className="flex-[2] bg-purple-600 hover:bg-purple-500 text-white font-bold py-4 rounded-2xl shadow-xl shadow-purple-600/20 transition-all flex items-center justify-center gap-2"
                >
                  JOIN NOW
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        <div className="mt-16 text-center">
          <div className="flex justify-center items-center gap-4 mb-4">
            <div className="h-[1px] w-8 bg-slate-800" />
            <span className="text-[10px] font-bold text-slate-600 tracking-[0.3em] uppercase">Built for gamers</span>
            <div className="h-[1px] w-8 bg-slate-800" />
          </div>
          <div className="flex justify-center gap-4 text-slate-700">
            <Users size={16} />
            <Shield size={16} />
          </div>
        </div>
      </motion.div>

      {/* Footer Info */}
      <footer className="absolute bottom-6 left-0 w-full text-center">
        <p className="text-[10px] text-slate-700 tracking-widest font-medium">v0.1.0 • PRE-ALPHA</p>
      </footer>
    </main>
  );
}

