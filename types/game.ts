export type Role = 'MAFIA' | 'DETECTIVE' | 'CIVILIAN';
export type Phase = 'LOBBY' | 'NIGHT' | 'DAY_DISCUSSION' | 'DAY_VOTING' | 'RESULTS';

export interface Player {
    id: string;
    username: string;
    role?: Role;
    isAlive: boolean;
    isHost: boolean;
    votedFor?: string;
    playerSecret?: string; // Secure token for action verification
}

export interface RoomState {
    roomId: string;
    players: Player[];
    phase: Phase;
    winner?: 'MAFIA' | 'CIVILIANS';
    timer: number;
    phaseEndTime?: number; // Server-side timestamp
    logs: string[];
    votes: Record<string, string>; // voterId -> targetId
}

export interface GameAction {
    type: 'KILL' | 'INVESTIGATE' | 'VOTE';
    playerId: string;
    targetId: string;
}
