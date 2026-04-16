'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode, useRef } from 'react';
import Pusher from 'pusher-js';
import { useRouter } from 'next/navigation';
import { RoomState } from '../types/game';
import { toast } from 'react-hot-toast';

interface GameContextType {
    playerId: string | null;
    roomState: RoomState | null;
    createRoom: (username: string) => Promise<void>;
    joinRoom: (roomId: string, username: string) => Promise<void>;
    startGame: (roomId: string) => Promise<void>;
    performNightAction: (roomId: string, type: 'KILL' | 'INVESTIGATE', targetId: string) => Promise<any>;
    castVote: (roomId: string, targetId: string) => Promise<void>;
    loading: boolean;
    refreshRoom: (roomId: string) => Promise<void>;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const SocketProvider = ({ children }: { children: ReactNode }) => {
    const [playerId, setPlayerId] = useState<string | null>(null);
    const [playerSecret, setPlayerSecret] = useState<string | null>(null);
    const [roomState, setRoomState] = useState<RoomState | null>(null);
    const [loading, setLoading] = useState(false);
    const pusherRef = useRef<Pusher | null>(null);
    const channelRef = useRef<any>(null);
    const router = useRouter();

    useEffect(() => {
        // Generate or retrieve persistent playerId
        let storedId = localStorage.getItem('mafia_player_id');
        if (!storedId) {
            storedId = Math.random().toString(36).substring(2, 12);
            localStorage.setItem('mafia_player_id', storedId);
        }
        setPlayerId(storedId);

        // Initialize Pusher
        if (process.env.NEXT_PUBLIC_PUSHER_KEY) {
            pusherRef.current = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY, {
                cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
            });
        } else {
            console.warn('MISSION WARNING: Pusher key missing. Real-time intel disabled.');
        }

        return () => {
            if (channelRef.current) {
                channelRef.current.unbind_all();
            }
            pusherRef.current?.disconnect();
        };
    }, []);

    // Subscribe to room channel when roomId changes
    useEffect(() => {
        if (!roomState?.roomId || !pusherRef.current) return;

        const channelName = `room-${roomState.roomId}`;
        if (channelRef.current?.name === channelName) return;

        if (channelRef.current) {
            channelRef.current.unbind_all();
        }

        const channel = pusherRef.current.subscribe(channelName);
        channelRef.current = channel;

        channel.bind('room-update', (state: RoomState) => {
            setRoomState(state);
        });

        channel.bind('game-started', () => {
            toast.success('OPERATION INITIATED: Dark mode enabled.', {
                style: { background: '#0f172a', color: '#fff', border: '1px solid rgba(168, 85, 247, 0.2)' }
            });
        });

        channel.bind('mafia-target-update', ({ targetId }: { targetId: string }) => {
            // Handled by room-update usually, but could add extra visual cues
        });

        channel.bind('error', (message: string) => {
            toast.error(message);
        });

    }, [roomState?.roomId]);

    // Load secret from session storage for current room
    useEffect(() => {
        if (roomState?.roomId) {
            const storedSecret = sessionStorage.getItem(`mafia_secret_${roomState.roomId}`);
            if (storedSecret) setPlayerSecret(storedSecret);
        }
    }, [roomState?.roomId]);

    const apiCall = async (action: string, data: any) => {
        try {
            const res = await fetch('/api/game', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action,
                    playerId,
                    playerSecret,
                    ...data
                }),
            });
            const result = await res.json();
            if (!res.ok) throw new Error(result.error || 'Action failed');
            return result;
        } catch (err: any) {
            toast.error(err.message, {
                style: { background: '#0f172a', color: '#fff' }
            });
            throw err;
        }
    };

    const createRoom = async (username: string) => {
        const state = await apiCall('create-room', { username });
        if (state.roomId) {
            const me = state.players.find((p: any) => p.isHost);
            if (me?.playerSecret) {
                sessionStorage.setItem(`mafia_secret_${state.roomId}`, me.playerSecret);
                setPlayerSecret(me.playerSecret);
            }
            setRoomState(state);
        }
    };

    const joinRoom = async (roomId: string, username: string) => {
        const state = await apiCall('join-room', { roomId, username });
        if (state.roomId) {
            const me = state.players.find((p: any) => p.id === playerId);
            if (me?.playerSecret) {
                sessionStorage.setItem(`mafia_secret_${state.roomId}`, me.playerSecret);
                setPlayerSecret(me.playerSecret);
            }
            setRoomState(state);
        }
    };

    const startGame = async (roomId: string) => {
        await apiCall('start-game', { roomId });
    };

    const castVote = async (roomId: string, targetId: string) => {
        // Optimistic Update
        if (roomState) {
            const newState = { ...roomState };
            newState.votes = { ...newState.votes, [playerId!]: targetId };
            const me = newState.players.find(p => p.id === playerId);
            if (me) me.votedFor = targetId;
            setRoomState(newState);
        }
        await apiCall('vote', { roomId, targetId });
    };

    const performNightAction = async (roomId: string, type: 'KILL' | 'INVESTIGATE', targetId: string) => {
        // Optimistic Update for Mafia
        if (roomState && type === 'KILL') {
            const newState = { ...roomState };
            newState.votes = { ...newState.votes, [playerId!]: targetId };
            setRoomState(newState);
        }

        const result = await apiCall('night-action', { roomId, type, targetId });
        if (type === 'INVESTIGATE') {
            toast.success(`INTEL: Subject is ${result.role}`, {
                iconTheme: { primary: '#3b82f6', secondary: '#fff' }
            });
        }
        return result;
    };

    const refreshRoom = async (roomId: string) => {
        if (loading) return;
        setLoading(true);
        try {
            const res = await fetch('/api/game', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'get-room', roomId }),
            });
            const data = await res.json();
            if (data && !data.error) {
                setRoomState(data);
            }
        } catch (err) {
            console.error('Failed to refresh room:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <GameContext.Provider value={{
            playerId,
            roomState,
            createRoom,
            joinRoom,
            startGame,
            performNightAction,
            castVote,
            loading,
            refreshRoom
        }}>
            {children}
        </GameContext.Provider>
    );
};

export const useGame = () => {
    const context = useContext(GameContext);
    if (!context) {
        throw new Error('useGame must be used within a GameProvider');
    }
    return context;
};
