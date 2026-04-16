'use client';

import { use, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '@/lib/socket-context';
import { Skull, Eye, MessageSquare, Timer, Trophy, Info, Shield as ShieldIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import PlayerCard from '@/components/game/PlayerCard';

export default function GameRoom({ params }: { params: Promise<{ roomId: string }> }) {
    const { roomId } = use(params);
    const { roomState, playerId, performNightAction, castVote } = useGame();
    const [localTimer, setLocalTimer] = useState(0);

    const me = roomState?.players.find(p => p.id === playerId);

    useEffect(() => {
        if (!roomState?.phaseEndTime) {
            setLocalTimer(roomState?.timer || 0);
            return;
        }

        const interval = setInterval(() => {
            const remaining = Math.max(0, Math.floor((roomState.phaseEndTime! - Date.now()) / 1000));
            setLocalTimer(remaining);

            if (remaining === 0 && roomState.phase !== 'LOBBY' && roomState.phase !== 'RESULTS') {
                // Potential heartbeat to trigger server-side transition
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [roomState?.phaseEndTime, roomState?.phase]);

    if (!roomState || !me) return null;

    const handleAction = (targetId: string) => {
        if (roomState.phase === 'NIGHT') {
            if (me.role === 'MAFIA') {
                performNightAction(roomId, 'KILL', targetId);
                toast.success('Assassination target locked');
            } else if (me.role === 'DETECTIVE') {
                performNightAction(roomId, 'INVESTIGATE', targetId);
                toast.success('Investigation probe deployed');
            }
        } else if (roomState.phase === 'DAY_VOTING') {
            castVote(roomId, targetId);
            toast.success('Vote submitted to the council');
        }
    };

    const currentPhaseTitle = () => {
        switch (roomState.phase) {
            case 'NIGHT': return 'NIGHT FALLS';
            case 'DAY_DISCUSSION': return 'INTEL SHARING';
            case 'DAY_VOTING': return 'PUBLIC JUDGMENT';
            case 'RESULTS': return 'TERMINATION COMPLETE';
            default: return '';
        }
    };

    const phaseInstruction = () => {
        if (!me.isAlive && roomState.phase !== 'RESULTS') return "You are currently observing as a spectral entity.";

        switch (roomState.phase) {
            case 'NIGHT':
                if (me.role === 'MAFIA') return "Select a target to eliminate before dawn.";
                if (me.role === 'DETECTIVE') return "Expose a player's hidden affiliation.";
                return "The Mafia is active. Civilians must remain vigilant.";
            case 'DAY_DISCUSSION':
                return "Analyze the night's events and cross-reference suspicions.";
            case 'DAY_VOTING':
                return "Select the most likely infiltration candidate.";
            default: return "";
        }
    };

    return (
        <main className="min-h-screen bg-[#0a0a0f] text-slate-100 p-4 md:p-8 relative overflow-hidden font-sans">
            {/* Background Decorative Elements */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                <div className="absolute top-[20%] right-[-10%] w-[40%] h-[40%] bg-purple-600/5 blur-[150px] rounded-full" />
                <div className="absolute bottom-[20%] left-[-10%] w-[40%] h-[40%] bg-blue-600/5 blur-[150px] rounded-full" />
            </div>

            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-8 relative z-10">

                {/* Left Column: Status & Intelligence */}
                <div className="lg:col-span-1 space-y-6">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="bg-white/[0.03] border border-white/10 p-8 rounded-[3rem] backdrop-blur-2xl shadow-2xl"
                    >
                        <div className="flex items-center justify-between mb-10">
                            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-500">Player Status</span>
                            {me.isAlive ? (
                                <div className="flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_#10b981]" />
                                    <span className="text-emerald-500 text-[8px] font-black uppercase tracking-widest">Active</span>
                                </div>
                            ) : (
                                <span className="bg-red-500 text-white text-[8px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-[0_0_15px_rgba(239,68,68,0.3)]">Terminated</span>
                            )}
                        </div>

                        <div className="flex flex-col items-center text-center gap-6 mb-10">
                            <div className="w-24 h-24 bg-white/5 border border-white/10 rounded-[2.5rem] flex items-center justify-center relative overflow-hidden group shadow-[inset_0_0_40px_rgba(255,255,255,0.02)]">
                                <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                {me.role === 'MAFIA' && <Skull size={48} className="text-red-500" strokeWidth={1.5} />}
                                {me.role === 'DETECTIVE' && <Eye size={48} className="text-blue-500" strokeWidth={1.5} />}
                                {me.role === 'CIVILIAN' && <ShieldIcon size={48} className="text-emerald-500" strokeWidth={1.5} />}
                            </div>
                            <div>
                                <h2 className="text-4xl font-black tracking-tighter text-white uppercase italic">{me.role}</h2>
                                <p className="text-[10px] font-black tracking-[0.3em] text-slate-500 uppercase mt-2">Affiliation: {me.role === 'MAFIA' ? 'SYNDICATE' : 'CITIZEN'}</p>
                            </div>
                        </div>

                        <div className="p-6 bg-white/[0.02] rounded-3xl border border-white/5 mb-2">
                            <h4 className="text-[8px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 text-center border-b border-white/5 pb-3">Objective</h4>
                            <p className="text-[10px] text-slate-400 leading-relaxed font-bold uppercase tracking-widest text-center italic">
                                {me.role === 'MAFIA' && "Eliminate CITIZENS until population control is achieved."}
                                {me.role === 'DETECTIVE' && "Detect the internal threat through technical investigation."}
                                {me.role === 'CIVILIAN' && "Collaborate with fellow CITIZENS to identify the SYNDICATE."}
                            </p>
                        </div>
                    </motion.div>

                    <div className="bg-white/[0.03] border border-white/10 p-8 rounded-[3rem] space-y-5 backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-500">SYNC CLOCK</span>
                            <div className="flex items-center gap-3 text-purple-400">
                                <Timer size={18} strokeWidth={2.5} />
                                <span className="font-mono font-black text-xl tabular-nums">{localTimer}s</span>
                            </div>
                        </div>
                        <div>
                            <h3 className="text-xl font-black tracking-tight text-white mb-2 uppercase">{currentPhaseTitle()}</h3>
                            <div className="h-[2px] w-full bg-slate-900 rounded-full overflow-hidden">
                                <motion.div
                                    className="h-full bg-purple-500 shadow-[0_0_10px_#a855f7]"
                                    initial={{ width: "100%" }}
                                    animate={{ width: `${(localTimer / (roomState.phase === 'DAY_DISCUSSION' ? 120 : 60)) * 100}%` }}
                                    transition={{ duration: 1, ease: "linear" }}
                                />
                            </div>
                        </div>
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-[0.15em] leading-relaxed italic">{phaseInstruction()}</p>
                    </div>

                    <div className="bg-white/[0.02] border border-white/5 p-8 rounded-[3rem] hidden lg:block backdrop-blur-sm">
                        <div className="flex items-center gap-4 mb-8">
                            <Info size={16} className="text-slate-700" />
                            <h4 className="text-[10px] font-black uppercase tracking-[0.5em] text-slate-700">INTEL_FEED.LOG</h4>
                        </div>
                        <div className="space-y-4 h-[350px] overflow-y-auto pr-4 scrollbar-hide py-2">
                            {roomState.logs.slice().reverse().map((log, i) => (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    key={i}
                                    className="p-5 bg-white/[0.03] rounded-2xl border-l-2 border-slate-800 text-[10px] font-bold text-slate-400 leading-relaxed uppercase tracking-widest"
                                >
                                    <span className="text-slate-600 mr-2">[{new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' })}]</span>
                                    {log}
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Center: Strategic Grid */}
                <div className="lg:col-span-3 space-y-8">
                    {roomState.phase === 'RESULTS' ? (
                        <motion.div
                            initial={{ opacity: 0, y: 50 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="h-full flex flex-col items-center justify-center p-16 bg-white/[0.03] rounded-[4rem] border border-white/10 text-center backdrop-blur-3xl shadow-[0_0_100px_rgba(0,0,0,0.5)]"
                        >
                            <div className="relative mb-16">
                                <Trophy size={140} className="text-amber-500" strokeWidth={1} />
                                <div className="absolute inset-0 bg-amber-500 blur-[80px] opacity-20 animate-pulse" />
                            </div>
                            <h1 className="text-8xl font-black tracking-tighter mb-6 text-white uppercase italic leading-none">
                                {roomState.winner} <br /> DOMINANCE
                            </h1>
                            <p className="text-[12px] font-black tracking-[0.6em] text-slate-500 uppercase mb-16 pl-[0.6em]">System Operations Terminated</p>
                            <button
                                onClick={() => window.location.href = '/'}
                                className="px-20 py-7 bg-white text-black font-black rounded-[2rem] shadow-2xl transition-all hover:scale-[1.05] hover:bg-slate-100 active:scale-[0.95] uppercase tracking-[0.3em] text-sm"
                            >
                                RETURN TO BASE
                            </button>
                        </motion.div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                                {roomState.players.map(player => (
                                    <PlayerCard
                                        key={player.id}
                                        player={player}
                                        isMe={player.id === playerId}
                                        showRole={(me.role === 'MAFIA' && player.role === 'MAFIA') || !player.isAlive}
                                        onAction={
                                            me.isAlive && (
                                                (roomState.phase === 'NIGHT' && (me.role === 'MAFIA' || me.role === 'DETECTIVE')) ||
                                                (roomState.phase === 'DAY_VOTING')
                                            ) ? handleAction : undefined
                                        }
                                        actionLabel={
                                            roomState.phase === 'NIGHT' ? (me.role === 'MAFIA' ? 'TARGET' : 'SCAN') : 'JUDGE'
                                        }
                                        disabled={!me.isAlive || !!roomState.votes[me.id]}
                                        isTargeted={
                                            roomState.phase === 'NIGHT' &&
                                            me.role === 'MAFIA' &&
                                            Object.values(roomState.votes).includes(player.id)
                                        }
                                    />
                                ))}
                            </div>

                            <AnimatePresence>
                                {roomState.phase === 'DAY_DISCUSSION' && (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.95, y: 30 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 1.05 }}
                                        className="p-12 bg-blue-500/[0.07] border border-blue-500/20 rounded-[4rem] flex items-center gap-10 backdrop-blur-xl shadow-2xl overflow-hidden relative"
                                    >
                                        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-transparent pointer-events-none" />
                                        <div className="w-20 h-20 bg-blue-500 rounded-[2rem] flex items-center justify-center shadow-[0_0_40px_rgba(59,130,246,0.4)] shrink-0 relative z-10">
                                            <MessageSquare size={36} className="text-white" strokeWidth={2.5} />
                                        </div>
                                        <div className="relative z-10">
                                            <h4 className="text-3xl font-black tracking-tight text-white mb-2 uppercase italic">COMM CHANNEL OPEN</h4>
                                            <p className="text-sm font-bold text-blue-400/80 uppercase tracking-widest leading-relaxed">Cross-examine reports. Identify discrepancies. Expose the Syndicate.</p>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </>
                    )}
                </div>
            </div>
        </main>
    );
}

