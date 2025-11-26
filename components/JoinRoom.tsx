'use client';

import { useState, useEffect } from 'react';
import { Socket } from 'socket.io-client';
import { NetworkPlayer } from '@/types/game';

interface JoinRoomProps {
    socket: Socket;
    onRoomJoined: (code: string, player: NetworkPlayer, players: NetworkPlayer[], hostId: string) => void;
    onBack: () => void;
}

interface RoomInfo {
    code: string;
    hostName: string;
    playerCount: number;
    maxPlayers: number;
}

export default function JoinRoom({ socket, onRoomJoined, onBack }: JoinRoomProps) {
    const [roomCode, setRoomCode] = useState('');
    const [playerName, setPlayerName] = useState('');
    const [isJoining, setIsJoining] = useState(false);
    const [error, setError] = useState('');
    const [rooms, setRooms] = useState<RoomInfo[]>([]);

    // Fetch rooms and listen for updates
    useEffect(() => {
        // Initial fetch
        socket.emit('get-rooms', (activeRooms: RoomInfo[]) => {
            setRooms(activeRooms);
        });

        // Listen for updates
        const handleRoomsUpdate = (updatedRooms: RoomInfo[]) => {
            setRooms(updatedRooms);
        };

        socket.on('rooms-update', handleRoomsUpdate);

        return () => {
            socket.off('rooms-update', handleRoomsUpdate);
        };
    }, [socket]);

    const handleJoin = () => {
        if (!roomCode.trim()) {
            setError('Veuillez entrer un code de partie');
            return;
        }
        if (!playerName.trim()) {
            setError('Veuillez entrer votre nom');
            return;
        }

        setIsJoining(true);
        setError('');

        socket.emit('join-room', {
            roomCode: roomCode.trim().toUpperCase(),
            playerName: playerName.trim()
        }, (response: any) => {
            setIsJoining(false);

            if (response.success) {
                onRoomJoined(roomCode.trim().toUpperCase(), response.player, response.players, response.hostId);
            } else {
                setError(response.error || 'Erreur lors de la connexion');
            }
        });
    };

    return (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-8 p-8">
            <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500">
                REJOINDRE UNE PARTIE
            </h1>

            <div className="w-96 space-y-6">
                <div>
                    <label className="block text-white text-lg mb-2 font-semibold">
                        Code de la partie :
                    </label>
                    <input
                        type="text"
                        value={roomCode}
                        onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                        className="w-full px-4 py-3 bg-gray-900 border-2 border-gray-700 rounded-lg text-white text-2xl font-bold text-center tracking-widest focus:border-blue-400 focus:outline-none transition-colors uppercase"
                        placeholder="ABC123"
                        maxLength={6}
                        autoFocus
                    />
                </div>

                <div>
                    <label className="block text-white text-lg mb-2 font-semibold">
                        Votre nom :
                    </label>
                    <input
                        type="text"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleJoin()}
                        className="w-full px-4 py-3 bg-gray-900 border-2 border-gray-700 rounded-lg text-white text-lg focus:border-blue-400 focus:outline-none transition-colors"
                        placeholder="Entrez votre nom"
                        maxLength={20}
                    />
                </div>

                {error && (
                    <div className="p-3 bg-red-900 border border-red-500 rounded text-red-200 text-sm">
                        {error}
                    </div>
                )}

                <button
                    onClick={handleJoin}
                    disabled={isJoining || !roomCode.trim() || !playerName.trim()}
                    className="w-full px-8 py-4 text-xl font-bold text-white bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg border-2 border-blue-400 shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                    style={{ boxShadow: '0 0 20px rgba(59, 130, 246, 0.5)' }}
                >
                    {isJoining ? '⏳ Connexion...' : '🚀 REJOINDRE'}
                </button>

                <button
                    onClick={onBack}
                    className="w-full px-6 py-3 text-gray-400 hover:text-white border border-gray-600 hover:border-gray-400 rounded-lg transition-all"
                >
                    ← Retour
                </button>
            </div>

            <div className="mt-4 p-4 bg-blue-900 bg-opacity-30 rounded-lg border border-blue-500 max-w-md w-full">
                <h3 className="text-white font-bold mb-3 text-center">Parties en cours ({rooms.length})</h3>

                {rooms.length === 0 ? (
                    <p className="text-blue-200 text-sm text-center italic">
                        Aucune partie en attente. Créez-en une !
                    </p>
                ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                        {rooms.map((room) => (
                            <div
                                key={room.code}
                                onClick={() => setRoomCode(room.code)}
                                className="flex items-center justify-between p-3 bg-gray-800 hover:bg-gray-700 rounded cursor-pointer border border-gray-700 hover:border-blue-400 transition-all group"
                            >
                                <div className="flex flex-col">
                                    <span className="text-blue-400 font-bold group-hover:text-blue-300">{room.code}</span>
                                    <span className="text-gray-400 text-xs">Hôte: {room.hostName}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={`text-sm font-bold ${room.playerCount >= room.maxPlayers ? 'text-red-400' : 'text-green-400'}`}>
                                        {room.playerCount}/{room.maxPlayers}
                                    </span>
                                    <span className="text-xl">👥</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
