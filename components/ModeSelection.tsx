'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

interface ModeSelectionProps {
    onSelectSolo: () => void;
    onSelectMulti: () => void;
}

export default function ModeSelection({ onSelectSolo, onSelectMulti }: ModeSelectionProps) {
    const titleRef = useRef<HTMLHeadingElement>(null);
    const soloRef = useRef<HTMLButtonElement>(null);
    const multiRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        // Simple fade-in without GSAP to avoid rendering issues
        if (titleRef.current) titleRef.current.style.opacity = '1';
        if (soloRef.current) soloRef.current.style.opacity = '1';
        if (multiRef.current) multiRef.current.style.opacity = '1';
    }, []);

    return (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-12 p-8">
            <h1
                ref={titleRef}
                className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500"
                style={{ textShadow: '0 0 20px rgba(0, 255, 255, 0.5)' }}
            >
                CHOISISSEZ VOTRE MODE
            </h1>

            <div className="flex gap-8">
                <button
                    ref={soloRef}
                    onClick={onSelectSolo}
                    className="group relative px-16 py-8 text-3xl font-bold text-white bg-gradient-to-r from-cyan-500 to-blue-600 rounded-lg border-2 border-cyan-400 shadow-lg hover:scale-105 transition-all"
                    style={{ boxShadow: '0 0 20px rgba(0, 255, 255, 0.5)' }}
                >
                    <span className="relative z-10">SOLO</span>
                    <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-lg opacity-0 group-hover:opacity-20 transition-opacity" />
                </button>

                <button
                    ref={multiRef}
                    onClick={onSelectMulti}
                    className="group relative px-16 py-8 text-3xl font-bold text-white bg-gradient-to-r from-purple-500 to-pink-600 rounded-lg border-2 border-purple-400 shadow-lg hover:scale-105 transition-all"
                    style={{ boxShadow: '0 0 20px rgba(168, 85, 247, 0.5)' }}
                >
                    <span className="relative z-10">MULTIJOUEUR</span>
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-pink-500 rounded-lg opacity-0 group-hover:opacity-20 transition-opacity" />
                </button>
            </div>
            <p className="text-gray-400 text-sm mt-8">
                Solo : Jeu classique | Multijoueur : Jouez avec vos amis sur réseau local
            </p>
        </div>
    );
}
