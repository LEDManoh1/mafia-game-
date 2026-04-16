import { NextRequest, NextResponse } from 'next/server';
import { GameManager } from '@/lib/game-manager';
import { pusher } from '@/lib/pusher';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { action, roomId, username, playerId, playerSecret, type, targetId } = body;

        // Security Helper: Strip secrets from state before broadcasting
        const secureBroadcast = async (channel: string, event: string, state: any) => {
            const secureState = {
                ...state,
                players: state.players.map((p: any) => {
                    const { playerSecret, ...publicPlayer } = p;
                    return publicPlayer;
                })
            };
            await pusher.trigger(channel, event, secureState);
            return secureState;
        };

        // Identity verification for sensitive actions
        const sensitiveActions = ['join-room', 'start-game', 'vote', 'night-action'];
        if (sensitiveActions.includes(action) && action !== 'join-room') {
            const isValid = await GameManager.verifySecret(roomId, playerId, playerSecret);
            if (!isValid) return NextResponse.json({ error: 'IDENTITY VERIFICATION FAILED. Critical security violation.' }, { status: 403 });
        }

        switch (action) {
            case 'create-room': {
                const newRoomId = Math.random().toString(36).substring(2, 8).toUpperCase();
                const state = await GameManager.createRoom(newRoomId, { id: playerId, username });
                return NextResponse.json(state); // Return full state (including host secret) to creator
            }

            case 'join-room': {
                const state = await GameManager.joinRoom(roomId, { id: playerId, username });
                if (state) {
                    await secureBroadcast(`room-${roomId}`, 'room-update', state);
                    return NextResponse.json(state); // Return full state (including joiner's secret) to joiner
                }
                return NextResponse.json({ error: 'Room not found or game already started.' }, { status: 404 });
            }

            case 'start-game': {
                const state = await GameManager.startGame(roomId);
                if (state) {
                    await secureBroadcast(`room-${roomId}`, 'room-update', state);
                    await pusher.trigger(`room-${roomId}`, 'game-started', {});
                    return NextResponse.json({ success: true });
                }
                return NextResponse.json({ error: 'Failed to start game.' }, { status: 400 });
            }

            case 'vote': {
                const state = await GameManager.handleVote(roomId, playerId, targetId);
                if (state) {
                    await secureBroadcast(`room-${roomId}`, 'room-update', state);
                    return NextResponse.json({ success: true });
                }
                return NextResponse.json({ error: 'Vote failed.' }, { status: 400 });
            }

            case 'night-action': {
                const state = await GameManager.getRoom(roomId);
                if (!state) return NextResponse.json({ error: 'Room not found.' }, { status: 404 });

                const me = state.players.find(p => p.id === playerId);
                if (!me || !me.isAlive) return NextResponse.json({ error: 'Unauthorized action.' }, { status: 403 });

                if (type === 'KILL') {
                    if (me.role !== 'MAFIA') return NextResponse.json({ error: 'Only Mafia can perform this action.' }, { status: 403 });
                    state.votes[playerId] = targetId;
                    await GameManager.saveRoom(roomId, state);
                    await pusher.trigger(`room-${roomId}`, 'mafia-target-update', { targetId });
                } else if (type === 'INVESTIGATE') {
                    if (me.role !== 'DETECTIVE') return NextResponse.json({ error: 'Only Detective can perform this action.' }, { status: 403 });
                    const target = state.players.find(p => p.id === targetId);
                    return NextResponse.json({
                        role: target?.role === 'MAFIA' ? 'MAFIA' : 'NOT MAFIA'
                    });
                }
                return NextResponse.json({ success: true });
            }

            case 'get-room': {
                const state = await GameManager.getRoom(roomId);
                if (state) {
                    return NextResponse.json(state);
                }
                return NextResponse.json({ error: 'SQUAD NOT FOUND or MISSION COMPLETED.' }, { status: 404 });
            }

            default:
                return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
        }
    } catch (error: any) {
        return NextResponse.json({ error: error.message || 'Server error.' }, { status: 500 });
    }
}
