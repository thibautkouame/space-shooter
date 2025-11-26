export interface Position {
    x: number;
    y: number;
}

export interface Velocity {
    x: number;
    y: number;
}

export interface Projectile {
    id: string;
    position: Position;
    velocity: Velocity;
    width: number;
    height: number;
}

export interface Enemy {
    id: string;
    position: Position;
    velocity: Velocity;
    size: number;
}

export interface GameState {
    playerPosition: Position;
    projectiles: Projectile[];
    enemies: Enemy[];
    score: number;
    health: number;
    isRunning: boolean;
}

export interface GameConfig {
    canvasWidth: number;
    canvasHeight: number;
    playerSize: number;
    projectileSpeed: number;
    projectileWidth: number;
    projectileHeight: number;
    enemySpeed: number;
    enemySize: number;
    enemySpawnInterval: number;
}

// Network Multiplayer Types
export interface NetworkPlayer {
    id: string;
    name: string;
    position: Position;
    health: number;
    score: number;
    color: string;
    isAlive: boolean;
}

export interface RoomInfo {
    code: string;
    hostId: string;
    players: NetworkPlayer[];
    gameState: 'waiting' | 'playing' | 'ended';
    teamScore: number;
}

export interface NetworkGameState {
    players: NetworkPlayer[];
    enemies: Enemy[];
    projectiles: (Projectile & { playerId: string })[];
    teamScore: number;
}
