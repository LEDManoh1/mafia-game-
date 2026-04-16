import { RoomState, Player } from '../types/game';
import { redis } from './redis';

const ROOM_EXPIRY = 60 * 60 * 24; // 24 hours

export class GameManager {
    static async getRoom(roomId: string): Promise<RoomState | null> {
        if (!redis) return null;
        const data = await redis.get(`room:${roomId}`);
        return data ? JSON.parse(data) : null;
    }

    static async saveRoom(roomId: string, state: RoomState): Promise<void> {
        if (!redis) return;
        await redis.set(`room:${roomId}`, JSON.stringify(state), 'EX', ROOM_EXPIRY);
    }

    static async createRoom(roomId: string, host: { id: string, username: string }): Promise<RoomState> {
        const state: RoomState = {
            roomId,
            players: [{
                id: host.id,
                username: host.username,
                isHost: true,
                isAlive: true,
                playerSecret: Math.random().toString(36).substring(2, 15),
            }],
            phase: 'LOBBY',
            timer: 0,
            winner: undefined,
            votes: {},
            logs: [`Room created by ${host.username}`]
        };
        await this.saveRoom(roomId, state);
        return state;
    }

    static async joinRoom(roomId: string, player: { id: string, username: string }): Promise<RoomState | null> {
        const room = await this.getRoom(roomId);
        if (!room || room.phase !== 'LOBBY') return null;

        if (room.players.find(p => p.username.toLowerCase() === player.username.toLowerCase())) {
            throw new Error('An operative with this alias is already in the room.');
        }

        if (room.players.find(p => p.id === player.id)) return room;

        room.players.push({
            id: player.id,
            username: player.username,
            isHost: false,
            isAlive: true,
            playerSecret: Math.random().toString(36).substring(2, 15),
        });

        room.logs.push(`${player.username} joined the lobby`);
        await this.saveRoom(roomId, room);
        return room;
    }

    static async leaveRoom(roomId: string, playerId: string): Promise<RoomState | null> {
        const room = await this.getRoom(roomId);
        if (!room) return null;

        room.players = room.players.filter(p => p.id !== playerId);
        if (room.players.length === 0) {
            if (redis) await redis.del(`room:${roomId}`);
            return null;
        }

        if (!room.players.find(p => p.isHost)) {
            room.players[0].isHost = true;
        }

        if (room.phase !== 'LOBBY') {
            const nextState = this.checkWinCondition(room);
            await this.saveRoom(roomId, nextState || room);
            return nextState || room;
        }

        await this.saveRoom(roomId, room);
        return room;
    }

    static async startGame(roomId: string): Promise<RoomState | null> {
        const room = await this.getRoom(roomId);
        if (!room || room.players.length < 3) return null;

        const shuffled = [...room.players].sort(() => Math.random() - 0.5);
        const mafiaCount = Math.max(1, Math.floor(room.players.length / 3));
        const detectiveCount = 1;

        room.players.forEach(p => {
            const index = shuffled.findIndex(s => s.id === p.id);
            if (index < mafiaCount) p.role = 'MAFIA';
            else if (index < mafiaCount + detectiveCount) p.role = 'DETECTIVE';
            else p.role = 'CIVILIAN';
        });

        room.phase = 'NIGHT';
        room.timer = 60;
        room.phaseEndTime = Date.now() + 60000;
        room.logs.push('Night falls. Eyes closed... except for the infiltration.');

        await this.saveRoom(roomId, room);
        return room;
    }

    static async handleVote(roomId: string, voterId: string, targetId: string): Promise<RoomState | null> {
        const room = await this.getRoom(roomId);
        if (!room || (room.phase !== 'DAY_VOTING' && room.phase !== 'NIGHT')) return null;

        const voter = room.players.find(p => p.id === voterId);
        if (!voter || !voter.isAlive) return null;

        room.votes[voterId] = targetId;
        voter.votedFor = targetId;

        await this.saveRoom(roomId, room);
        return room;
    }

    static async finalizeVotes(roomId: string): Promise<RoomState | null> {
        const room = await this.getRoom(roomId);
        if (!room || room.phase !== 'DAY_VOTING') return null;

        const voteCounts: Record<string, number> = {};
        Object.values(room.votes).forEach(id => {
            voteCounts[id] = (voteCounts[id] || 0) + 1;
        });

        let maxVotes = 0;
        let targetId = null;
        let isTie = false;

        for (const [id, count] of Object.entries(voteCounts)) {
            if (count > maxVotes) {
                maxVotes = count;
                targetId = id;
                isTie = false;
            } else if (count === maxVotes) {
                isTie = true;
            }
        }

        if (targetId && !isTie) {
            const victim = room.players.find(p => p.id === targetId);
            if (victim) {
                victim.isAlive = false;
                room.logs.push(`JUDGMENT: ${victim.username} was exiled by majority vote.`);
            }
        } else {
            room.logs.push("JUDGMENT: Indecision leads to a stalemate. No one was exiled.");
        }

        room.phase = 'NIGHT';
        room.timer = 60;
        room.phaseEndTime = Date.now() + 60000;
        room.votes = {};
        room.players.forEach(p => delete p.votedFor);

        const nextState = this.checkWinCondition(room) || room;
        await this.saveRoom(roomId, nextState);
        return nextState;
    }

    static async processNightActions(roomId: string, mafiaTargetId: string | null): Promise<RoomState | null> {
        const room = await this.getRoom(roomId);
        if (!room || room.phase !== 'NIGHT') return null;

        if (mafiaTargetId) {
            const victim = room.players.find(p => p.id === mafiaTargetId);
            if (victim && victim.isAlive) {
                victim.isAlive = false;
                room.logs.push(`MISSION INTEL: ${victim.username} was permanently removed from the system.`);
            }
        } else {
            room.logs.push("MISSION INTEL: No targets eliminated tonight.");
        }

        room.phase = 'DAY_DISCUSSION';
        room.timer = 120;
        room.phaseEndTime = Date.now() + 120000;
        room.votes = {};

        const nextState = this.checkWinCondition(room) || room;
        await this.saveRoom(roomId, nextState);
        return nextState;
    }

    static checkWinCondition(room: RoomState): RoomState | null {
        const aliveMafia = room.players.filter(p => p.isAlive && p.role === 'MAFIA').length;
        const aliveCivilians = room.players.filter(p => p.isAlive && p.role !== 'MAFIA').length;

        if (aliveMafia === 0) {
            room.phase = 'RESULTS';
            room.winner = 'CIVILIANS';
            room.logs.push("SYSTEM STABILIZED: All infiltration threats removed. Civilians win.");
            return room;
        }

        if (aliveMafia >= aliveCivilians) {
            room.phase = 'RESULTS';
            room.winner = 'MAFIA';
            room.logs.push("SYSTEM OVERRIDE: Mafia has gained control. Operational failure.");
            return room;
        }

        return null;
    }

    static async verifySecret(roomId: string, playerId: string, secret: string): Promise<boolean> {
        const room = await this.getRoom(roomId);
        if (!room) return false;
        const player = room.players.find(p => p.id === playerId);
        return player?.playerSecret === secret;
    }
}
