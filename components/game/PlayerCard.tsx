'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';
import { User, Shield, Skull, Eye, Crown, Target } from 'lucide-react';
import { Player } from '@/types/game';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface PlayerCardProps {
    player: Player;
    isMe: boolean;
    showRole?: boolean;
    onAction?: (playerId: string) => void;
    actionLabel?: string;
    disabled?: boolean;
    isTargeted?: boolean;
}

const PlayerCard = ({
    player,
    isMe,
    showRole,
    onAction,
    actionLabel,
    disabled,
    isTargeted
}: PlayerCardProps) => {
    const getRoleIcon = () => {
        if (!showRole || !player.role) {
            return player.isAlive ? <User size={20} /> : <Skull size={20} className="text-red-900/40" />;
        }
        switch (player.role) {
            case 'MAFIA': return <Skull size={20} className="text-red-400" />;
            case 'DETECTIVE': return <Eye size={20} className="text-blue-400" />;
            case 'CIVILIAN': return <Shield size={20} className="text-emerald-400" />;
        }
    };

    const getRoleStyles = () => {
        if (!player.isAlive) return 'border-red-900/10 bg-black/40 grayscale opacity-40';
        if (isTargeted) return 'border-red-500/50 bg-red-500/5 shadow-[0_0_30px_rgba(239,68,68,0.15)]';

        if (!showRole || !player.role) {
            return isMe ? 'border-purple-500/50 bg-purple-500/5' : 'border-white/5 bg-white/[0.03]';
        }

        switch (player.role) {
            case 'MAFIA': return 'border-red-500/30 bg-red-500/10 shadow-[inset_0_0_20px_rgba(239,68,68,0.1)]';
            case 'DETECTIVE': return 'border-blue-500/30 bg-blue-500/10 shadow-[inset_0_0_20px_rgba(59,130,246,0.1)]';
            case 'CIVILIAN': return 'border-emerald-500/30 bg-emerald-500/10 shadow-[inset_0_0_20px_rgba(16,185,129,0.1)]';
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={!disabled && player.isAlive && onAction ? { y: -5, scale: 1.02 } : {}}
            className={cn(
                "relative group p-6 rounded-[2.5rem] border transition-all duration-500 backdrop-blur-3xl",
                getRoleStyles()
            )}
        >
            <div className="flex items-center gap-5">
                <div className={cn(
                    "w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500",
                    player.isAlive ? "bg-white/5 text-slate-500 group-hover:bg-white/10 group-hover:text-white" : "bg-black/20 text-red-900/50"
                )}>
                    {getRoleIcon()}
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-black text-lg tracking-tight text-white truncate uppercase italic">
                            {player.username}
                        </h3>
                        {isMe && (
                            <span className="px-2 py-0.5 rounded-full bg-purple-600 text-[7px] font-black text-white tracking-[0.2em] shadow-[0_0_10px_rgba(168,85,247,0.4)]">
                                YOU
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-3">
                        <p className={cn(
                            "text-[9px] font-black uppercase tracking-[0.25em]",
                            player.isAlive ? "text-slate-500" : "text-red-900"
                        )}>
                            {player.isAlive ?
                                (showRole && player.role ? player.role : 'ACTIVE_LOG') :
                                'TERMINATED'
                            }
                        </p>
                        {isTargeted && player.isAlive && (
                            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/20 animate-pulse">
                                <Target size={10} className="text-red-500" />
                                <span className="text-[7px] font-black text-red-500 uppercase tracking-widest">Locked</span>
                            </div>
                        )}
                    </div>
                </div>

                {player.isHost && player.isAlive && (
                    <div className="absolute top-6 right-6 text-amber-500/50 group-hover:text-amber-500 transition-colors">
                        <Crown size={14} fill="currentColor" />
                    </div>
                )}
            </div>

            {onAction && player.isAlive && !isMe && (
                <button
                    onClick={() => onAction(player.id)}
                    disabled={disabled}
                    className={cn(
                        "mt-6 w-full py-4 rounded-2xl text-[9px] font-black uppercase tracking-[0.3em] transition-all duration-300 active:scale-[0.97] shadow-2xl",
                        isTargeted ?
                            "bg-red-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.3)]" :
                            "bg-white/5 text-slate-400 border border-white/5 hover:bg-white hover:text-black hover:border-white"
                    )}
                >
                    {actionLabel || 'EXECUTE_CMD'}
                </button>
            )}

            {!player.isAlive && (
                <div className="mt-6 w-full py-4 bg-transparent border border-red-900/10 rounded-2xl text-[8px] font-black 
                 text-red-900/30 uppercase tracking-[0.4em] text-center italic border-dashed">
                    SIGNAL_LOST
                </div>
            )}

            {player.votedFor && player.isAlive && (
                <div className="absolute -top-1 -right-1 bg-purple-600 px-3 py-1 rounded-full shadow-[0_0_20px_rgba(168,85,247,0.4)] border border-purple-400 z-10 animate-bounce">
                    <span className="text-[7px] font-black text-white uppercase tracking-[0.2em]">Confirmed</span>
                </div>
            )}
        </motion.div>
    );
};

export default memo(PlayerCard);
