'use client';

import { useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';
import { NetworkPlayer } from '@/types/game';

interface WaitingRoomProps {
    socket: Socket;
    roomCode: string;
    players: NetworkPlayer[];
    currentPlayerId: string;
    hostId: string;
    onStartGame: () => void;
    onLeave: () => void;
}

export default function WaitingRoom({
    socket,
    roomCode,
    players: initialPlayers,
    currentPlayerId,
    hostId,
    onStartGame,
    onLeave
}: WaitingRoomProps) {
    const [players, setPlayers] = useState<NetworkPlayer[]>(initialPlayers);
    const [localIP, setLocalIP] = useState('localhost');
    const isHost = currentPlayerId === hostId;

    useEffect(() => {
        // Fetch local IP
        fetch('/api/local-ip')
            .then(res => res.json())
            .then(data => setLocalIP(data.ip))
            .catch(() => { });
    }, []);

    useEffect(() => {
        const handlePlayerJoined = (player: NetworkPlayer) => {
            setPlayers((prev) => [...prev, player]);
        };

        const handlePlayerLeft = (playerId: string) => {
            setPlayers((prev) => prev.filter((p) => p.id !== playerId));
        };

        const handleHostLeft = () => {
            alert('L\'hôte a quitté la partie');
            onLeave();
        };

        socket.on('player-joined', handlePlayerJoined);
        socket.on('player-left', handlePlayerLeft);
        socket.on('host-left', handleHostLeft);

        return () => {
            socket.off('player-joined', handlePlayerJoined);
            socket.off('player-left', handlePlayerLeft);
            socket.off('host-left', handleHostLeft);
        };
    }, [socket, onLeave]);

    const handleStart = () => {
        socket.emit('start-game', roomCode, (response: any) => {
            if (response.success) {
                onStartGame();
            } else {
                alert(response.error || 'Erreur lors du démarrage');
            }
        });
    };

    return (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-8 p-8">
            <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
                SALLE D'ATTENTE
            </h1>

            <div
                className="p-8 bg-gradient-to-br from-purple-900 to-pink-900 rounded-xl border-2 border-purple-400 shadow-2xl"
                style={{ boxShadow: '0 0 40px rgba(168, 85, 247, 0.6)' }}
            >
                <p className="text-sm text-purple-200 mb-2 text-center">Code de la partie :</p>
                <div className="text-6xl font-bold text-white tracking-widest text-center">
                    {roomCode}
                </div>
                <p className="text-xs text-purple-300 mt-3 text-center">
                    Partagez ce code avec vos amis !
                </p>
            </div>

            {isHost && (
                <div className="p-4 bg-blue-900 bg-opacity-30 rounded-lg border border-blue-500 max-w-md">
                    <p className="text-blue-200 text-sm text-center">
                        Vos amis peuvent vous rejoindre sur : <br />
                        <span className="font-mono font-bold text-cyan-400">
                            http://{localIP}:4000
                        </span>
                    </p>
                </div>
            )}

            <div className="w-full max-w-2xl">
                <h2 className="text-2xl font-bold text-white mb-4 text-center">
                    Joueurs ({players.length}/5)
                </h2>

                <div className="space-y-3">
                    {players.map((player) => (
                        <div
                            key={player.id}
                            className="flex items-center gap-4 p-4 bg-gray-900 rounded-lg border-2 transition-all"
                            style={{
                                borderColor: player.color,
                                boxShadow: `0 0 15px ${player.color}40`
                            }}
                        >
                            <div
                                className="w-6 h-6 rounded-full"
                                style={{ backgroundColor: player.color }}
                            />
                            <span className="text-xl font-bold text-white flex-1">
                                {player.name}
                            </span>
                            {player.id === hostId && (
                                <span className="px-3 py-1 bg-yellow-500 text-black text-xs font-bold rounded-full">
                                    👑 HOST
                                </span>
                            )}
                            {player.id === currentPlayerId && (
                                <span className="px-3 py-1 bg-cyan-500 text-black text-xs font-bold rounded-full">
                                    VOUS
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex gap-4 mt-8">
                {isHost ? (
                    <button
                        onClick={handleStart}
                        disabled={players.length < 1}
                        className="px-12 py-4 text-2xl font-bold text-white bg-gradient-to-r from-green-500 to-emerald-600 rounded-lg border-2 border-green-400 shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        style={{ boxShadow: '0 0 20px rgba(34, 197, 94, 0.5)' }}
                    >
                        🚀 LANCER LA PARTIE
                    </button>
                ) : (
                    <div className="px-12 py-4 text-xl text-gray-400 bg-gray-900 rounded-lg border border-gray-700">
                        En attente de l'hôte...
                    </div>
                )}

                <button
                    onClick={onLeave}
                    className="px-8 py-4 text-lg text-red-400 hover:text-white border-2 border-red-600 hover:border-red-400 rounded-lg transition-all"
                >
                    Quitter
                </button>
            </div>
        </div>
    );
}
