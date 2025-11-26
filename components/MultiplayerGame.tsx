'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import { NetworkPlayer, NetworkGameState, Enemy, Projectile } from '@/types/game';

interface MultiplayerGameProps {
    socket: Socket;
    roomCode: string;
    currentPlayerId: string;
    onGameOver: (teamScore: number, players: NetworkPlayer[]) => void;
}

const PLAYER_SIZE = 30;

// Utility functions
const lerp = (start: number, end: number, t: number) => {
    return start * (1 - t) + end * t;
};

function throttle<T extends (...args: any[]) => any>(func: T, limit: number): T {
    let inThrottle: boolean;
    return function (this: any, ...args: any[]) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => (inThrottle = false), limit);
        }
    } as T;
}

export default function MultiplayerGame({ socket, roomCode, currentPlayerId, onGameOver }: MultiplayerGameProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<NetworkGameState>({
        players: [],
        enemies: [],
        projectiles: [],
        teamScore: 0,
    });
    const [gameStarted, setGameStarted] = useState(true); // Start immediately when component mounts

    // Refs for interpolation
    const targetGameStateRef = useRef<NetworkGameState>(gameState);
    const renderStateRef = useRef<NetworkGameState>(gameState);

    const mousePositionRef = useRef({ x: 400, y: 500 });
    const [ping, setPing] = useState(0);
    const lastPingRef = useRef(Date.now());

    // Update target state when server sends update
    useEffect(() => {
        targetGameStateRef.current = gameState;
        // Initialize render state if empty
        if (renderStateRef.current.players.length === 0 && gameState.players.length > 0) {
            renderStateRef.current = JSON.parse(JSON.stringify(gameState));
        }
    }, [gameState]);

    // Audio context for sounds
    const audioContextRef = useRef<AudioContext | null>(null);

    const playShootSound = () => {
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        const ctx = audioContextRef.current;
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(800, ctx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.1);

        gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.1);
    };

    const playExplosionSound = () => {
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        const ctx = audioContextRef.current;
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(200, ctx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.2);

        gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.2);
    };

    const playHitSound = () => {
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        const ctx = audioContextRef.current;
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(150, ctx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.15);

        gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.15);
    };

    // Socket event listeners (removed game-started listener as game already started)
    useEffect(() => {
        const handleGameStateUpdate = (state: NetworkGameState) => {
            // Play sounds based on state changes
            const prevState = targetGameStateRef.current;

            // Explosion sound when enemies are destroyed
            if (prevState.enemies.length > state.enemies.length) {
                playExplosionSound();
            }

            // Hit sound when current player takes damage
            const prevPlayer = prevState.players.find(p => p.id === currentPlayerId);
            const currPlayer = state.players.find(p => p.id === currentPlayerId);
            if (prevPlayer && currPlayer && prevPlayer.health > currPlayer.health) {
                playHitSound();
            }

            setGameState(state);
            setPing(Date.now() - lastPingRef.current);
            lastPingRef.current = Date.now();
        };

        const handleGameOver = (results: { teamScore: number; players: NetworkPlayer[] }) => {
            onGameOver(results.teamScore, results.players);
        };

        const handlePlayerLeft = (playerId: string) => {
            console.log('Player left:', playerId);
        };

        const handleHostLeft = () => {
            alert('L\'hôte a quitté la partie');
            onGameOver(gameState.teamScore, gameState.players);
        };

        socket.on('game-state-update', handleGameStateUpdate);
        socket.on('game-over', handleGameOver);
        socket.on('player-left', handlePlayerLeft);
        socket.on('host-left', handleHostLeft);

        return () => {
            socket.off('game-state-update', handleGameStateUpdate);
            socket.off('game-over', handleGameOver);
            socket.off('player-left', handlePlayerLeft);
            socket.off('host-left', handleHostLeft);
        };
    }, [socket, onGameOver, currentPlayerId]);

    // Mouse movement with throttling
    useEffect(() => {
        const throttledEmit = throttle((position: { x: number; y: number }) => {
            socket.emit('player-move', {
                roomCode,
                position,
            });
        }, 30); // 30ms throttle = ~33 updates per second

        const handleMouseMove = (e: MouseEvent) => {
            const pos = {
                x: e.clientX,
                y: e.clientY,
            };
            mousePositionRef.current = pos;

            // Update local player immediately in render state for zero latency feel
            const localPlayer = renderStateRef.current.players.find(p => p.id === currentPlayerId);
            if (localPlayer) {
                localPlayer.position = pos;
            }

            throttledEmit(pos);
        };

        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, [socket, roomCode, currentPlayerId]);

    // Mouse click (shoot)
    useEffect(() => {
        const handleClick = () => {
            const currentPlayer = gameState.players.find((p) => p.id === currentPlayerId);
            if (!currentPlayer || !currentPlayer.isAlive) return;

            playShootSound();
            socket.emit('player-shoot', {
                roomCode,
                position: mousePositionRef.current,
            });
        };

        window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, [socket, roomCode, gameState.players, currentPlayerId]);

    // Render
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const render = () => {
            const { width, height } = canvas;

            // Interpolation logic
            const target = targetGameStateRef.current;
            const current = renderStateRef.current;
            const smoothing = 0.15; // Adjustable smoothing factor

            // Interpolate players
            current.players = target.players.map(targetPlayer => {
                // If it's the local player, use mouse position directly (already updated in mousemove)
                if (targetPlayer.id === currentPlayerId) {
                    return {
                        ...targetPlayer,
                        position: mousePositionRef.current
                    };
                }

                const currentPlayer = current.players.find(p => p.id === targetPlayer.id);
                if (!currentPlayer) return targetPlayer;

                return {
                    ...targetPlayer,
                    position: {
                        x: lerp(currentPlayer.position.x, targetPlayer.position.x, smoothing),
                        y: lerp(currentPlayer.position.y, targetPlayer.position.y, smoothing)
                    }
                };
            });

            // Interpolate enemies
            current.enemies = target.enemies.map(targetEnemy => {
                const currentEnemy = current.enemies.find(e => e.id === targetEnemy.id);
                if (!currentEnemy) return targetEnemy;

                return {
                    ...targetEnemy,
                    position: {
                        x: lerp(currentEnemy.position.x, targetEnemy.position.x, smoothing),
                        y: lerp(currentEnemy.position.y, targetEnemy.position.y, smoothing)
                    }
                };
            });

            // Interpolate projectiles (faster smoothing for fast objects)
            current.projectiles = target.projectiles.map(targetProj => {
                const currentProj = current.projectiles.find(p => p.id === targetProj.id);
                if (!currentProj) return targetProj;

                return {
                    ...targetProj,
                    position: {
                        x: lerp(currentProj.position.x, targetProj.position.x, 0.3),
                        y: lerp(currentProj.position.y, targetProj.position.y, 0.3)
                    }
                };
            });

            // Sync other data
            current.teamScore = target.teamScore;

            const state = current;

            // Clear canvas
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, width, height);

            // Draw stars
            ctx.fillStyle = '#ffffff';
            for (let i = 0; i < 50; i++) {
                const x = (i * 123.456) % width;
                const y = (i * 234.567) % height;
                ctx.globalAlpha = 0.3;
                ctx.fillRect(x, y, 1, 1);
            }
            ctx.globalAlpha = 1;

            // Draw players
            state.players.forEach((player) => {
                if (!player.isAlive) return;

                // Draw player (triangle)
                ctx.fillStyle = player.color;
                ctx.beginPath();
                ctx.moveTo(player.position.x, player.position.y - PLAYER_SIZE / 2);
                ctx.lineTo(player.position.x - PLAYER_SIZE / 2, player.position.y + PLAYER_SIZE / 2);
                ctx.lineTo(player.position.x + PLAYER_SIZE / 2, player.position.y + PLAYER_SIZE / 2);
                ctx.closePath();
                ctx.fill();

                // Highlight current player
                if (player.id === currentPlayerId) {
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                }

                // Draw player name
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 14px Inter, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(player.name, player.position.x, player.position.y + PLAYER_SIZE);

                // Draw health bar
                const barWidth = 50;
                const barHeight = 5;
                const barX = player.position.x - barWidth / 2;
                const barY = player.position.y + PLAYER_SIZE + 10;

                ctx.fillStyle = '#333333';
                ctx.fillRect(barX, barY, barWidth, barHeight);

                const healthColor = player.health > 50 ? '#00ff88' : player.health > 25 ? '#ffaa00' : '#ff3366';
                ctx.fillStyle = healthColor;
                ctx.fillRect(barX, barY, (player.health / 100) * barWidth, barHeight);
            });

            // Draw projectiles
            state.projectiles.forEach((projectile) => {
                const player = state.players.find((p) => p.id === projectile.playerId);
                ctx.fillStyle = player?.color || '#00ffff';
                ctx.fillRect(
                    projectile.position.x - projectile.width / 2,
                    projectile.position.y,
                    projectile.width,
                    projectile.height
                );
            });

            // Draw enemies
            ctx.fillStyle = '#ff3366';
            state.enemies.forEach((enemy) => {
                ctx.beginPath();
                ctx.arc(enemy.position.x, enemy.position.y, enemy.size / 2, 0, Math.PI * 2);
                ctx.fill();
            });

            // Draw HUD
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 28px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`SCORE D'ÉQUIPE: ${state.teamScore}`, width / 2, 40);

            // Draw individual scores
            ctx.font = '16px Inter, sans-serif';
            ctx.textAlign = 'right';
            let yOffset = 70;
            state.players.forEach((player) => {
                ctx.fillStyle = player.color;
                ctx.fillText(`${player.name}: ${player.score}`, width - 20, yOffset);
                yOffset += 25;
            });

            // Draw ping
            ctx.fillStyle = ping < 50 ? '#00ff88' : ping < 100 ? '#ffaa00' : '#ff3366';
            ctx.font = '12px Inter, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`Ping: ${ping}ms`, 20, height - 20);

            requestAnimationFrame(render);
        };

        render();
    }, [currentPlayerId, ping]);

    // Handle window resize
    useEffect(() => {
        const handleResize = () => {
            if (canvasRef.current) {
                canvasRef.current.width = window.innerWidth;
                canvasRef.current.height = window.innerHeight;
            }
        };

        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return (
        <canvas
            ref={canvasRef}
            width={typeof window !== 'undefined' ? window.innerWidth : 800}
            height={typeof window !== 'undefined' ? window.innerHeight : 600}
            className="block"
        />
    );
}
