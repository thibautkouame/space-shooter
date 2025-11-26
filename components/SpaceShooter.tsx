'use client';

import { useEffect, useRef, useState } from 'react';
import { GameState, Projectile, Enemy, Position } from '@/types/game';

const CANVAS_WIDTH = typeof window !== 'undefined' ? window.innerWidth : 800;
const CANVAS_HEIGHT = typeof window !== 'undefined' ? window.innerHeight : 600;
const PLAYER_SIZE = 30;
const PROJECTILE_SPEED = 8;
const PROJECTILE_WIDTH = 3;
const PROJECTILE_HEIGHT = 15;
const ENEMY_SPEED = 2;
const ENEMY_SIZE = 30;
const ENEMY_SPAWN_INTERVAL = 1500;

export default function SpaceShooter() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<GameState>({
        playerPosition: { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 },
        projectiles: [],
        enemies: [],
        score: 0,
        health: 100,
        isRunning: true,
    });
    const gameStateRef = useRef(gameState);
    const mousePositionRef = useRef<Position>({ x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 });
    const lastEnemySpawnRef = useRef<number>(Date.now());
    const audioContextRef = useRef<AudioContext | null>(null);

    // Initialize audio context
    useEffect(() => {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        return () => {
            audioContextRef.current?.close();
        };
    }, []);

    // Sound effect functions
    const playShootSound = () => {
        const ctx = audioContextRef.current;
        if (!ctx) return;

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
        const ctx = audioContextRef.current;
        if (!ctx) return;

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
        const ctx = audioContextRef.current;
        if (!ctx) return;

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

    const playGameOverSound = () => {
        const ctx = audioContextRef.current;
        if (!ctx) return;

        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(440, ctx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.5);

        gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.5);
    };

    // Keep gameStateRef in sync
    useEffect(() => {
        gameStateRef.current = gameState;
    }, [gameState]);

    // Mouse move handler
    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            mousePositionRef.current = {
                x: e.clientX,
                y: e.clientY,
            };
        };

        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, []);

    // Mouse click handler (shoot)
    useEffect(() => {
        const handleClick = () => {
            if (gameStateRef.current.health <= 0) return; // Don't shoot if dead

            const newProjectile: Projectile = {
                id: `projectile-${Date.now()}-${Math.random()}`,
                position: { ...mousePositionRef.current },
                velocity: { x: 0, y: -PROJECTILE_SPEED },
                width: PROJECTILE_WIDTH,
                height: PROJECTILE_HEIGHT,
            };

            playShootSound();

            setGameState((prev) => ({
                ...prev,
                projectiles: [...prev.projectiles, newProjectile],
            }));
        };

        window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, []);

    // Game loop
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;

        const gameLoop = () => {
            const currentState = gameStateRef.current;

            // Spawn enemies
            const now = Date.now();
            let enemies = [...currentState.enemies];
            if (now - lastEnemySpawnRef.current > ENEMY_SPAWN_INTERVAL) {
                const newEnemy: Enemy = {
                    id: `enemy-${now}-${Math.random()}`,
                    position: {
                        x: Math.random() * (CANVAS_WIDTH - ENEMY_SIZE) + ENEMY_SIZE / 2,
                        y: -ENEMY_SIZE,
                    },
                    velocity: { x: 0, y: ENEMY_SPEED },
                    size: ENEMY_SIZE,
                };
                enemies.push(newEnemy);
                lastEnemySpawnRef.current = now;
            }

            // Update projectiles
            let projectiles = currentState.projectiles
                .map((p) => ({
                    ...p,
                    position: {
                        x: p.position.x + p.velocity.x,
                        y: p.position.y + p.velocity.y,
                    },
                }))
                .filter((p) => p.position.y > -p.height);

            // Update enemies
            enemies = enemies
                .map((e) => ({
                    ...e,
                    position: {
                        x: e.position.x + e.velocity.x,
                        y: e.position.y + e.velocity.y,
                    },
                }))
                .filter((e) => e.position.y < CANVAS_HEIGHT + e.size);

            // Check collisions (projectiles vs enemies)
            let score = currentState.score;
            let health = currentState.health;
            const projectilesToRemove = new Set<string>();
            const enemiesToRemove = new Set<string>();
            let enemiesDestroyed = 0;

            projectiles.forEach((projectile) => {
                enemies.forEach((enemy) => {
                    const dx = projectile.position.x - enemy.position.x;
                    const dy = projectile.position.y - enemy.position.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < enemy.size / 2 + projectile.width) {
                        projectilesToRemove.add(projectile.id);
                        enemiesToRemove.add(enemy.id);
                        score += 10;
                        enemiesDestroyed++;
                    }
                });
            });

            if (enemiesDestroyed > 0) {
                playExplosionSound();
            }

            projectiles = projectiles.filter((p) => !projectilesToRemove.has(p.id));
            enemies = enemies.filter((e) => !enemiesToRemove.has(e.id));

            // Update player position
            const playerPosition = {
                x: mousePositionRef.current.x,
                y: mousePositionRef.current.y,
            };

            // Check collisions (player vs enemies)
            let playerHit = false;
            let wasGameOver = currentState.health <= 0;
            enemies.forEach((enemy) => {
                const dx = playerPosition.x - enemy.position.x;
                const dy = playerPosition.y - enemy.position.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < enemy.size / 2 + PLAYER_SIZE / 2) {
                    enemiesToRemove.add(enemy.id);
                    health = Math.max(0, health - 10);
                    playerHit = true;
                }
            });

            if (playerHit) {
                playHitSound();
            }

            // Play game over sound when health reaches 0
            if (!wasGameOver && health <= 0) {
                playGameOverSound();
            }

            enemies = enemies.filter((e) => !enemiesToRemove.has(e.id));

            // Update state
            setGameState({
                playerPosition,
                projectiles,
                enemies,
                score,
                health,
                isRunning: health > 0,
            });

            // Render
            render(ctx, canvas.width, canvas.height, playerPosition, projectiles, enemies, score, health);

            animationFrameId = requestAnimationFrame(gameLoop);
        };

        gameLoop();

        return () => {
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    // Render function
    const render = (
        ctx: CanvasRenderingContext2D,
        width: number,
        height: number,
        playerPos: Position,
        projectiles: Projectile[],
        enemies: Enemy[],
        score: number,
        health: number
    ) => {
        // Clear canvas
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);

        // Draw stars (subtle background)
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 50; i++) {
            const x = (i * 123.456) % width;
            const y = (i * 234.567) % height;
            ctx.globalAlpha = 0.3;
            ctx.fillRect(x, y, 1, 1);
        }
        ctx.globalAlpha = 1;

        // Draw player (triangle)
        ctx.fillStyle = '#00ffff';
        ctx.beginPath();
        ctx.moveTo(playerPos.x, playerPos.y - PLAYER_SIZE / 2);
        ctx.lineTo(playerPos.x - PLAYER_SIZE / 2, playerPos.y + PLAYER_SIZE / 2);
        ctx.lineTo(playerPos.x + PLAYER_SIZE / 2, playerPos.y + PLAYER_SIZE / 2);
        ctx.closePath();
        ctx.fill();

        // Draw projectiles
        ctx.fillStyle = '#00ffff';
        projectiles.forEach((projectile) => {
            ctx.fillRect(
                projectile.position.x - projectile.width / 2,
                projectile.position.y,
                projectile.width,
                projectile.height
            );
        });

        // Draw enemies
        ctx.fillStyle = '#ff3366';
        enemies.forEach((enemy) => {
            ctx.beginPath();
            ctx.arc(enemy.position.x, enemy.position.y, enemy.size / 2, 0, Math.PI * 2);
            ctx.fill();
        });

        // Draw score
        ctx.fillStyle = '#ffffff';
        ctx.font = '24px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`Score: ${score}`, 20, 40);

        // Draw health bar
        const healthBarWidth = 200;
        const healthBarHeight = 20;
        const healthBarX = 20;
        const healthBarY = 60;

        // Background (empty health)
        ctx.fillStyle = '#333333';
        ctx.fillRect(healthBarX, healthBarY, healthBarWidth, healthBarHeight);

        // Health (current)
        const healthColor = health > 50 ? '#00ff88' : health > 25 ? '#ffaa00' : '#ff3366';
        ctx.fillStyle = healthColor;
        ctx.fillRect(healthBarX, healthBarY, (health / 100) * healthBarWidth, healthBarHeight);

        // Border
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(healthBarX, healthBarY, healthBarWidth, healthBarHeight);

        // Health text
        ctx.fillStyle = '#ffffff';
        ctx.font = '14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${health} / 100`, healthBarX + healthBarWidth / 2, healthBarY + 15);

        // Game over overlay
        if (health <= 0) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            ctx.fillRect(0, 0, width, height);

            ctx.fillStyle = '#ff3366';
            ctx.font = '48px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('GAME OVER', width / 2, height / 2 - 30);

            ctx.fillStyle = '#ffffff';
            ctx.font = '24px Inter, sans-serif';
            ctx.fillText(`Score Final: ${score}`, width / 2, height / 2 + 20);

            ctx.font = '18px Inter, sans-serif';
            ctx.fillText('Rechargez la page pour rejouer', width / 2, height / 2 + 60);
        }
    };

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
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="block"
        />
    );
}
