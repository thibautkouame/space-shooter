const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = parseInt(process.env.PORT || '4000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Game rooms storage
const rooms = new Map();

// Player colors
const PLAYER_COLORS = ['#00ffff', '#a855f7', '#22c55e', '#fbbf24', '#f97316'];

// Generate random room code
function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

// Initialize room
function createRoom(hostSocketId, hostName) {
    let code;
    do {
        code = generateRoomCode();
    } while (rooms.has(code));

    const room = {
        code,
        hostId: hostSocketId,
        players: new Map(),
        gameState: 'waiting',
        enemies: [],
        projectiles: [],
        teamScore: 0,
        gameLoopInterval: null,
    };

    // Add host as first player
    room.players.set(hostSocketId, {
        id: hostSocketId,
        name: hostName,
        position: { x: 400, y: 500 },
        health: 100,
        score: 0,
        color: PLAYER_COLORS[0],
        isAlive: true,
    });

    rooms.set(code, room);
    return { code, room };
}

// Game loop for a room
function startGameLoop(roomCode, io) {
    const room = rooms.get(roomCode);
    if (!room || room.gameLoopInterval) return;

    const ENEMY_SPAWN_INTERVAL = 1500;
    const ENEMY_SPEED = 2;
    const PROJECTILE_SPEED = 8;
    let lastEnemySpawn = Date.now();

    let tick = 0;
    room.gameLoopInterval = setInterval(() => {
        if (room.gameState !== 'playing') {
            clearInterval(room.gameLoopInterval);
            room.gameLoopInterval = null;
            return;
        }

        const now = Date.now();
        tick++;

        // Spawn enemies
        if (now - lastEnemySpawn > ENEMY_SPAWN_INTERVAL) {
            const enemy = {
                id: `enemy-${now}-${Math.random()}`,
                position: {
                    x: Math.random() * 960 + 30,
                    y: -30,
                },
                velocity: { x: 0, y: ENEMY_SPEED },
                size: 30,
            };
            room.enemies.push(enemy);
            lastEnemySpawn = now;
        }

        // Update projectiles
        room.projectiles = room.projectiles
            .map((p) => ({
                ...p,
                position: {
                    x: p.position.x + p.velocity.x,
                    y: p.position.y + p.velocity.y,
                },
            }))
            .filter((p) => p.position.y > -p.height);

        // Update enemies
        room.enemies = room.enemies
            .map((e) => ({
                ...e,
                position: {
                    x: e.position.x + e.velocity.x,
                    y: e.position.y + e.velocity.y,
                },
            }))
            .filter((e) => e.position.y < 720);

        // Check collisions (projectiles vs enemies)
        const projectilesToRemove = new Set();
        const enemiesToRemove = new Set();

        room.projectiles.forEach((projectile) => {
            room.enemies.forEach((enemy) => {
                const dx = projectile.position.x - enemy.position.x;
                const dy = projectile.position.y - enemy.position.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < enemy.size / 2 + projectile.width) {
                    projectilesToRemove.add(projectile.id);
                    enemiesToRemove.add(enemy.id);

                    // Award score to shooter
                    const player = room.players.get(projectile.playerId);
                    if (player) {
                        player.score += 10;
                        room.teamScore += 10;
                    }
                }
            });
        });

        room.projectiles = room.projectiles.filter((p) => !projectilesToRemove.has(p.id));
        room.enemies = room.enemies.filter((e) => !enemiesToRemove.has(e.id));

        // Check collisions (players vs enemies)
        room.players.forEach((player) => {
            if (!player.isAlive) return;

            room.enemies.forEach((enemy) => {
                const dx = player.position.x - enemy.position.x;
                const dy = player.position.y - enemy.position.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < enemy.size / 2 + 15) {
                    enemiesToRemove.add(enemy.id);
                    player.health = Math.max(0, player.health - 10);
                    if (player.health <= 0) {
                        player.isAlive = false;
                    }
                }
            });
        });

        room.enemies = room.enemies.filter((e) => !enemiesToRemove.has(e.id));

        // Check if all players dead
        const allDead = Array.from(room.players.values()).every((p) => !p.isAlive);
        if (allDead) {
            room.gameState = 'ended';
            io.to(roomCode).emit('game-over', {
                teamScore: room.teamScore,
                players: Array.from(room.players.values()),
            });
            clearInterval(room.gameLoopInterval);
            room.gameLoopInterval = null;
            return;
        }

        // Broadcast game state (only every 2nd tick = 30 FPS)
        if (tick % 2 === 0) {
            io.to(roomCode).emit('game-state-update', {
                players: Array.from(room.players.values()),
                enemies: room.enemies,
                projectiles: room.projectiles,
                teamScore: room.teamScore,
            });
        }
    }, 1000 / 60);
}

app.prepare().then(() => {
    const httpServer = createServer(async (req, res) => {
        try {
            const parsedUrl = parse(req.url, true);
            await handle(req, res, parsedUrl);
        } catch (err) {
            console.error('Error occurred handling', req.url, err);
            res.statusCode = 500;
            res.end('internal server error');
        }
    });

    const io = new Server(httpServer, {
        cors: {
            origin: '*',
        },
    });

    // Helper to get public rooms
    const getPublicRooms = () => {
        const publicRooms = [];
        rooms.forEach((room) => {
            if (room.gameState === 'waiting') {
                // Get host name
                const host = room.players.get(room.hostId);
                publicRooms.push({
                    code: room.code,
                    hostName: host ? host.name : 'Unknown',
                    playerCount: room.players.size,
                    maxPlayers: 5
                });
            }
        });
        console.log('[SERVER] getPublicRooms returning:', publicRooms);
        return publicRooms;
    };

    io.on('connection', (socket) => {
        console.log(`Client connected: ${socket.id}`);

        // Get rooms list
        socket.on('get-rooms', (callback) => {
            console.log(`[SERVER] Client ${socket.id} requested rooms`);
            callback(getPublicRooms());
        });

        // Create room
        socket.on('create-room', (playerName, callback) => {
            const { code, room } = createRoom(socket.id, playerName);
            socket.join(code);
            console.log(`Room created: ${code} by ${playerName}`);

            // Broadcast room update
            io.emit('rooms-update', getPublicRooms());

            callback({ success: true, code, player: room.players.get(socket.id) });
        });

        // Join room
        socket.on('join-room', (data, callback) => {
            const { roomCode, playerName } = data;
            const room = rooms.get(roomCode);

            if (!room) {
                callback({ success: false, error: 'Room not found' });
                return;
            }

            if (room.gameState !== 'waiting') {
                callback({ success: false, error: 'Game already started' });
                return;
            }

            if (room.players.size >= 5) {
                callback({ success: false, error: 'Room is full' });
                return;
            }

            const colorIndex = room.players.size;
            const player = {
                id: socket.id,
                name: playerName,
                position: { x: 400, y: 500 },
                health: 100,
                score: 0,
                color: PLAYER_COLORS[colorIndex],
                isAlive: true,
            };

            room.players.set(socket.id, player);
            socket.join(roomCode);

            console.log(`${playerName} joined room ${roomCode}`);

            // Notify others
            socket.to(roomCode).emit('player-joined', player);

            // Broadcast room update
            io.emit('rooms-update', getPublicRooms());

            callback({
                success: true,
                player,
                players: Array.from(room.players.values()),
                hostId: room.hostId
            });
        });

        // Start game
        socket.on('start-game', (roomCode, callback) => {
            const room = rooms.get(roomCode);

            if (!room) {
                callback({ success: false, error: 'Room not found' });
                return;
            }

            if (room.hostId !== socket.id) {
                callback({ success: false, error: 'Only host can start' });
                return;
            }

            room.gameState = 'playing';

            // Broadcast room update (remove from waiting list)
            io.emit('rooms-update', getPublicRooms());

            // Position players
            const playerArray = Array.from(room.players.values());
            playerArray.forEach((player, index) => {
                const spacing = 800 / (playerArray.length + 1);
                player.position = {
                    x: spacing * (index + 1) + 100,
                    y: 550,
                };
            });

            console.log(`[SERVER] Emitting game-started to room ${roomCode} with ${playerArray.length} players`);
            io.to(roomCode).emit('game-started', {
                players: playerArray,
            });

            startGameLoop(roomCode, io);
            console.log(`[SERVER] Game loop started for room ${roomCode}`);
            callback({ success: true });
        });

        // Player move
        socket.on('player-move', (data) => {
            const { roomCode, position } = data;
            const room = rooms.get(roomCode);
            if (!room) return;

            const player = room.players.get(socket.id);
            if (player && player.isAlive) {
                player.position = position;
            }
        });

        // Player shoot
        socket.on('player-shoot', (data) => {
            const { roomCode, position } = data;
            const room = rooms.get(roomCode);
            if (!room) return;

            const player = room.players.get(socket.id);
            if (!player || !player.isAlive) return;

            const projectile = {
                id: `projectile-${Date.now()}-${Math.random()}`,
                playerId: socket.id,
                position: { ...position },
                velocity: { x: 0, y: -8 },
                width: 3,
                height: 15,
            };

            room.projectiles.push(projectile);
        });

        // Disconnect
        socket.on('disconnect', () => {
            console.log(`Client disconnected: ${socket.id}`);

            // Remove from all rooms
            rooms.forEach((room, code) => {
                if (room.players.has(socket.id)) {
                    room.players.delete(socket.id);

                    // Notify others
                    io.to(code).emit('player-left', socket.id);

                    // If host left, end game
                    if (room.hostId === socket.id) {
                        room.gameState = 'ended';
                        if (room.gameLoopInterval) {
                            clearInterval(room.gameLoopInterval);
                        }
                        io.to(code).emit('host-left');
                        rooms.delete(code);
                    }

                    // If room empty, delete it
                    if (room.players.size === 0) {
                        if (room.gameLoopInterval) {
                            clearInterval(room.gameLoopInterval);
                        }
                        rooms.delete(code);
                    }

                    // Broadcast room update
                    io.emit('rooms-update', getPublicRooms());
                }
            });
        });
    });

    httpServer
        .once('error', (err) => {
            console.error(err);
            process.exit(1);
        })
        .listen(port, () => {
            console.log(`> Ready on http://${hostname}:${port}`);
        });
});
