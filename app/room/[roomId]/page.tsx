'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useGame } from '@/lib/socket-context';
import { generateRandomUsername } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

export default function InvitePage() {
    const { roomId } = useParams();
    const router = useRouter();
    const { joinRoom, roomState } = useGame();

    useEffect(() => {
        if (!roomId) return;

        const code = Array.isArray(roomId) ? roomId[0] : roomId;

        // 1. Get or generate username
        let username = localStorage.getItem('mafia-username');
        if (!username) {
            username = generateRandomUsername();
            localStorage.setItem('mafia-username', username);
        }

        // 2. Join the room
        joinRoom(code.toUpperCase(), username);
    }, [roomId, joinRoom]);

    // 3. Redirect to lobby once joined
    useEffect(() => {
        if (roomState?.roomId) {
            router.push(`/lobby/${roomState.roomId}`);
        }
    }, [roomState, router]);

    return (
        <div className="min-h-screen bg-[#0a0a0f] flex flex-col items-center justify-center text-white p-6">
            <div className="relative">
                <Loader2 className="w-12 h-12 text-purple-500 animate-spin" />
                <div className="absolute inset-0 bg-purple-500 blur-2xl opacity-20 animate-pulse" />
            </div>
            <h2 className="mt-8 text-xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
                JOINING ROOM...
            </h2>
            <p className="mt-2 text-slate-500 text-sm font-medium uppercase tracking-[0.3em]">
                Preparing your alias
            </p>
        </div>
    );
}
