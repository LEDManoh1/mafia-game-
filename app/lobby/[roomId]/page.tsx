'use client';

import { use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '@/lib/socket-context';
import { Share2, Play, ArrowLeft, Loader2, Users as UsersIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import PlayerCard from '@/components/game/PlayerCard';

export default function Lobby({ params }: { params: Promise<{ roomId: string }> }) {
    const { roomId } = use(params);
    const { roomState, startGame, playerId, refreshRoom, loading } = useGame();
    const router = useRouter();

    // Auto-recover state if missing on direct link/refresh
    useEffect(() => {
        if (!roomState && roomId) {
            refreshRoom(roomId);
        }
    }, [roomId, roomState, refreshRoom]);

    if (!roomState || loading) {
        return (
            <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
                <div className="relative">
                    <Loader2 className="w-12 h-12 text-purple-500 animate-spin" />
                    <div className="absolute inset-0 bg-purple-500 blur-2xl opacity-20 animate-pulse" />
                </div>
            </div>
        );
    }

    if (roomState.phase !== 'LOBBY') {
        router.push(`/game/${roomId}`);
    }

    const isHost = roomState.players.find(p => p.id === playerId)?.isHost;

    const copyInviteLink = () => {
        const url = `${window.location.origin}/room/${roomId}`;
        navigator.clipboard.writeText(url);
        toast.success('Invite link copied!', {
            style: {
                background: '#1e1b4b',
                color: '#fff',
                border: '1px solid #4338ca',
            },
        });
    };

    return (
        <main className="min-h-screen bg-[#0a0a0f] text-slate-100 p-4 md:p-8 relative overflow-hidden">
            {/* Background Decorative Elements */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/5 blur-[120px] rounded-full" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/5 blur-[120px] rounded-full" />
            </div>

            <div className="max-w-7xl mx-auto relative z-10">
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-16">
                    <div className="space-y-4">
                        <motion.button
                            initial={{ x: -10, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            onClick={() => router.push('/')}
                            className="flex items-center gap-2 text-slate-500 hover:text-purple-400 transition-colors text-xs font-black uppercase tracking-[0.2em]"
                        >
                            <ArrowLeft size={14} strokeWidth={3} />
                            Exit Lobby
                        </motion.button>
                        <div className="flex items-center gap-6">
                            <h1 className="text-5xl font-black tracking-tighter">Lobby</h1>
                            <div className="group relative">
                                <div className="absolute inset-0 bg-purple-500/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
                                <span className="relative text-xl bg-white/5 border border-white/10 px-6 py-2 rounded-2xl text-purple-400 font-mono tracking-[0.3em] font-black">
                                    {roomId}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-4">
                        <button
                            onClick={copyInviteLink}
                            className="flex items-center gap-3 px-8 py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-3xl text-sm font-black tracking-widest transition-all active:scale-95"
                        >
                            <Share2 size={18} />
                            INVITE FRIENDS
                        </button>
                        {isHost && (
                            <button
                                onClick={() => startGame(roomId)}
                                disabled={roomState.players.length < 3}
                                className="flex items-center gap-3 px-10 py-4 bg-white text-black hover:bg-slate-200 disabled:opacity-20 disabled:grayscale rounded-3xl font-black tracking-widest shadow-2xl shadow-white/10 transition-all active:scale-95"
                            >
                                <Play size={18} fill="currentColor" />
                                START MISSION
                            </button>
                        )}
                    </div>
                </header>

                <section className="space-y-10">
                    <div className="flex items-center justify-between border-b border-white/5 pb-6">
                        <div className="flex items-center gap-4">
                            <div className="p-2 bg-purple-500/10 rounded-xl">
                                <UsersIcon size={20} className="text-purple-400" />
                            </div>
                            <h2 className="text-xl font-black tracking-tight uppercase">
                                Active Players
                                <span className="text-slate-600 ml-3 font-mono">{roomState.players.length}/12</span>
                            </h2>
                        </div>

                        {roomState.players.length < 3 && (
                            <motion.div
                                animate={{ opacity: [0.4, 1, 0.4] }}
                                transition={{ repeat: Infinity, duration: 2 }}
                                className="text-[10px] font-black text-amber-500 uppercase tracking-[0.3em] bg-amber-500/5 px-4 py-1.5 rounded-full border border-amber-500/20"
                            >
                                Need {3 - roomState.players.length} more to start
                            </motion.div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        <AnimatePresence>
                            {roomState.players.map((player) => (
                                <PlayerCard
                                    key={player.id}
                                    player={player}
                                    isMe={player.id === playerId}
                                />
                            ))}
                        </AnimatePresence>
                    </div>
                </section>

                <footer className="mt-24 pt-12 border-t border-white/5 flex flex-col items-center gap-8 opacity-40">
                    <div className="flex items-center gap-4">
                        <div className="h-[1px] w-12 bg-slate-800" />
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">Game Allocation</p>
                        <div className="h-[1px] w-12 bg-slate-800" />
                    </div>
                    <div className="flex flex-wrap justify-center gap-12 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        <div className="flex items-center gap-3">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                            <span>1 Detective</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                            <span>{Math.max(1, Math.floor(roomState.players.length / 3))} Mafia Leaders</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                            <span>Remaining Civilians</span>
                        </div>
                    </div>
                </footer>
            </div>
        </main>
    );
}

