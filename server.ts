import { createServer } from 'http';
import { Server } from 'socket.io';
import next from 'next';
import { GameManager } from './lib/game-manager';

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

const port = process.env.PORT ? parseInt(process.env.PORT) : 3000;

app.prepare().then(() => {
    const httpServer = createServer((req, res) => {
        handle(req, res);
    });

    const io = new Server(httpServer, {
        cors: {
            origin: '*',
            methods: ['GET', 'POST']
        }
    });

    const socketToRoom = new Map<string, string>();

    io.on('connection', (socket) => {
        console.log('AGENT CONNECTED:', socket.id);

        socket.on('create-room', async ({ username }: { username: string }) => {
            try {
                const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
                const state = await GameManager.createRoom(roomId, { id: socket.id, username });
                socket.join(roomId);
                socketToRoom.set(socket.id, roomId);
                socket.emit('room-update', state);
            } catch (error: any) {
                socket.emit('error', error.message);
            }
        });

        socket.on('join-room', async ({ roomId, username }: { roomId: string, username: string }) => {
            try {
                const state = await GameManager.joinRoom(roomId, { id: socket.id, username });
                if (state) {
                    socket.join(roomId);
                    socketToRoom.set(socket.id, roomId);
                    io.to(roomId).emit('room-update', state);
                } else {
                    socket.emit('error', 'SQUAD NOT FOUND or MISSION STARTED.');
                }
            } catch (error: any) {
                socket.emit('error', error.message);
            }
        });

        socket.on('start-game', async ({ roomId }: { roomId: string }) => {
            const state = await GameManager.startGame(roomId);
            if (state) {
                io.to(roomId).emit('room-update', state);
                io.to(roomId).emit('game-started');

                // Start Phase Timer
                const interval = setInterval(async () => {
                    const room = await GameManager.getRoom(roomId);
                    if (!room || room.phase === 'RESULTS') {
                        clearInterval(interval);
                        return;
                    }

                    if (Date.now() >= (room.phaseEndTime || 0)) {
                        let nextState;
                        if (room.phase === 'NIGHT') {
                            const mafiaTargetId = Object.values(room.votes)[0] || null; // Simplified for 1 mafia
                            nextState = await GameManager.processNightActions(roomId, mafiaTargetId);
                        } else if (room.phase === 'DAY_VOTING') {
                            nextState = await GameManager.finalizeVotes(roomId);
                        } else if (room.phase === 'DAY_DISCUSSION') {
                            // Move to voting
                            room.phase = 'DAY_VOTING';
                            room.timer = 30;
                            room.phaseEndTime = Date.now() + 30000;
                            room.logs.push("TIME'S UP: Discussion over. Cast your votes.");
                            await GameManager.saveRoom(roomId, room);
                            nextState = room;
                        }

                        if (nextState) {
                            io.to(roomId).emit('room-update', nextState);
                        }
                    }
                }, 1000);
            }
        });

        socket.on('vote', async ({ roomId, targetId }: { roomId: string, targetId: string }) => {
            const state = await GameManager.handleVote(roomId, socket.id, targetId);
            if (state) {
                io.to(roomId).emit('room-update', state);
            }
        });

        socket.on('disconnect', async () => {
            const roomId = socketToRoom.get(socket.id);
            if (roomId) {
                const state = await GameManager.leaveRoom(roomId, socket.id);
                if (state) {
                    io.to(roomId).emit('room-update', state);
                }
                socketToRoom.delete(socket.id);
            }
            console.log('AGENT DISCONNECTED:', socket.id);
        });
    });

    httpServer.listen(port, () => {
        console.log(`> Ready on http://localhost:${port}`);
    });
});
