'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import Image from 'next/image';

interface HomePageProps {
    onStartGame: () => void;
}

export default function HomePage({ onStartGame }: HomePageProps) {
    const imageRef = useRef<HTMLDivElement>(null);
    const titleRef = useRef<HTMLHeadingElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const particlesRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const ctx = gsap.context(() => {
            // Timeline for entrance animations
            const tl = gsap.timeline();

            // Animate image with scale and rotation
            tl.from(imageRef.current, {
                scale: 0.5,
                opacity: 0,
                rotation: -10,
                duration: 1.2,
                ease: 'power3.out',
            });

            // Animate title
            tl.from(
                titleRef.current,
                {
                    y: -50,
                    opacity: 0,
                    duration: 0.8,
                    ease: 'back.out(1.7)',
                },
                '-=0.6'
            );

            // Animate button
            tl.from(
                buttonRef.current,
                {
                    y: 50,
                    opacity: 0,
                    scale: 0.8,
                    duration: 0.8,
                    ease: 'back.out(1.7)',
                },
                '-=0.4'
            );

            // Continuous floating animation for image
            gsap.to(imageRef.current, {
                y: -20,
                duration: 2,
                ease: 'sine.inOut',
                yoyo: true,
                repeat: -1,
            });

            // Subtle rotation animation
            gsap.to(imageRef.current, {
                rotation: 5,
                duration: 3,
                ease: 'sine.inOut',
                yoyo: true,
                repeat: -1,
            });

            // Pulsing glow effect
            gsap.to(imageRef.current, {
                filter: 'drop-shadow(0 0 30px rgba(255, 100, 100, 0.5))',
                duration: 1.5,
                ease: 'sine.inOut',
                yoyo: true,
                repeat: -1,
            });

            // Button hover animation setup
            if (buttonRef.current) {
                buttonRef.current.addEventListener('mouseenter', () => {
                    gsap.to(buttonRef.current, {
                        scale: 1.1,
                        duration: 0.3,
                        ease: 'power2.out',
                    });
                });

                buttonRef.current.addEventListener('mouseleave', () => {
                    gsap.to(buttonRef.current, {
                        scale: 1,
                        duration: 0.3,
                        ease: 'power2.out',
                    });
                });
            }
        });

        return () => ctx.revert();
    }, []);

    return (
        <div className="relative w-full h-screen bg-black overflow-hidden flex flex-col items-center justify-center">
            {/* Animated background particles */}
            <div ref={particlesRef} className="absolute inset-0 z-0">
                {[...Array(20)].map((_, i) => (
                    <div
                        key={i}
                        className="absolute w-1 h-1 bg-white rounded-full opacity-30"
                        style={{
                            left: `${Math.random() * 100}%`,
                            top: `${Math.random() * 100}%`,
                            animation: `twinkle ${2 + Math.random() * 3}s infinite`,
                            animationDelay: `${Math.random() * 2}s`,
                        }}
                    />
                ))}
            </div>

            {/* Main content */}
            <div className="relative z-10 flex flex-col items-center gap-12">
                {/* Game name hero image */}
                <div>
                    <h1>
                        Space Shooter
                    </h1>
                </div>
                {/* Animated hero image */}
                <div ref={imageRef} className="relative">
                    <Image
                        src="/spacecraft.png"
                        alt="Space Shooter Hero"
                        width={700}
                        height={350}
                        priority
                        className="rounded-lg"
                        style={{
                            filter: 'drop-shadow(0 0 20px rgba(255, 100, 100, 0.3))'
                        }}
                    />
                </div>

                {/* Title */}
                <h1
                    ref={titleRef}
                    className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500"
                    style={{
                        textShadow: '0 0 20px rgba(0, 255, 255, 0.5)',
                    }}
                >
                    SPACE SHOOTER
                </h1>

                {/* Start button */}
                <button
                    ref={buttonRef}
                    onClick={onStartGame}
                    className="px-12 py-4 text-2xl font-bold text-white bg-gradient-to-r from-cyan-500 to-purple-600 rounded-lg border-2 border-cyan-400 shadow-lg transition-all"
                    style={{
                        boxShadow: '0 0 20px rgba(0, 255, 255, 0.5)',
                    }}
                >
                    COMMENCER
                </button>
            </div>

            {/* CSS animations */}
            <style jsx>{`
        @keyframes twinkle {
          0%, 100% {
            opacity: 0.3;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.5);
          }
        }
      `}</style>
        </div>
    );
}
