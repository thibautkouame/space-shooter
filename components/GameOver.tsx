'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { NetworkPlayer } from '@/types/game';

interface GameOverProps {
    teamScore: number;
    players: NetworkPlayer[];
    onBackToHome: () => void;
}

export default function GameOver({ teamScore, players, onBackToHome }: GameOverProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const scoreRef = useRef<HTMLDivElement>(null);
    const playersRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const tl = gsap.timeline();

        tl.from(containerRef.current, {
            scale: 0.5,
            opacity: 0,
            duration: 1,
            ease: 'back.out(1.7)',
        });

        tl.from(
            scoreRef.current,
            {
                y: -50,
                opacity: 0,
                duration: 0.8,
            },
            '-=0.5'
        );

        tl.from(
            playersRef.current,
            {
                y: 50,
                opacity: 0,
                duration: 0.8,
            },
            '-=0.5'
        );
    }, []);

    const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

    return (
        <div className="min-h-screen bg-black flex items-center justify-center p-8">
            <div ref={containerRef} className="max-w-2xl w-full">
                <div className="text-center mb-12">
                    <h1 className="text-7xl font-bold text-red-500 mb-4" style={{ textShadow: '0 0 30px rgba(255, 51, 102, 0.8)' }}>
                        GAME OVER
                    </h1>

                    <div ref={scoreRef} className="mt-8 p-6 bg-gradient-to-br from-purple-900 to-pink-900 rounded-xl border-2 border-purple-400">
                        <p className="text-2xl text-purple-200 mb-2">Score d'Équipe Final</p>
                        <p className="text-6xl font-bold text-white">{teamScore}</p>
                    </div>
                </div>

                <div ref={playersRef}>
                    <h2 className="text-3xl font-bold text-white mb-6 text-center">🏆 Classement des Joueurs</h2>

                    <div className="space-y-3">
                        {sortedPlayers.map((player, index) => (
                            <div
                                key={player.id}
                                className="flex items-center gap-4 p-4 bg-gray-900 rounded-lg border-2 transition-all"
                                style={{
                                    borderColor: player.color,
                                    boxShadow: `0 0 15px ${player.color}40`,
                                }}
                            >
                                <div className="text-4xl font-bold text-white w-12 text-center">
                                    {index === 0 && '🥇'}
                                    {index === 1 && '🥈'}
                                    {index === 2 && '🥉'}
                                    {index > 2 && `#${index + 1}`}
                                </div>

                                <div
                                    className="w-6 h-6 rounded-full"
                                    style={{ backgroundColor: player.color }}
                                />

                                <span className="text-2xl font-bold text-white flex-1">
                                    {player.name}
                                </span>

                                <div className="text-right">
                                    <div className="text-3xl font-bold text-cyan-400">{player.score}</div>
                                    <div className="text-xs text-gray-400">points</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mt-12 flex justify-center gap-4">
                    <button
                        onClick={onBackToHome}
                        className="px-12 py-4 text-2xl font-bold text-white bg-gradient-to-r from-cyan-500 to-purple-600 rounded-lg border-2 border-cyan-400 shadow-lg hover:scale-105 transition-all"
                        style={{ boxShadow: '0 0 20px rgba(0, 255, 255, 0.5)' }}
                    >
                        🏠 RETOUR À L'ACCUEIL
                    </button>
                </div>
            </div>
        </div>
    );
}
