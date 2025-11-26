'use client';

import { useState } from 'react';
import { Socket } from 'socket.io-client';
import { NetworkPlayer } from '@/types/game';

interface CreateRoomProps {
    socket: Socket;
    onRoomCreated: (code: string, player: NetworkPlayer) => void;
    onBack: () => void;
}

export default function CreateRoom({ socket, onRoomCreated, onBack }: CreateRoomProps) {
    const [playerName, setPlayerName] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [error, setError] = useState('');

    const handleCreate = () => {
        if (!playerName.trim()) {
            setError('Veuillez entrer votre nom');
            return;
        }

        setIsCreating(true);
        setError('');

        socket.emit('create-room', playerName.trim(), (response: any) => {
            setIsCreating(false);

            if (response.success) {
                onRoomCreated(response.code, response.player);
            } else {
                setError(response.error || 'Erreur lors de la création');
            }
        });
    };

    return (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-8 p-8">
            <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-500">
                CRÉER UNE PARTIE
            </h1>

            <div className="w-96 space-y-6">
                <div>
                    <label className="block text-white text-lg mb-2 font-semibold">
                        Votre nom :
                    </label>
                    <input
                        type="text"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleCreate()}
                        className="w-full px-4 py-3 bg-gray-900 border-2 border-gray-700 rounded-lg text-white text-lg focus:border-green-400 focus:outline-none transition-colors"
                        placeholder="Entrez votre nom"
                        maxLength={20}
                        autoFocus
                    />
                </div>

                {error && (
                    <div className="p-3 bg-red-900 border border-red-500 rounded text-red-200 text-sm">
                        {error}
                    </div>
                )}

                <button
                    onClick={handleCreate}
                    disabled={isCreating || !playerName.trim()}
                    className="w-full px-8 py-4 text-xl font-bold text-white bg-gradient-to-r from-green-500 to-emerald-600 rounded-lg border-2 border-green-400 shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                    style={{ boxShadow: '0 0 20px rgba(34, 197, 94, 0.5)' }}
                >
                    {isCreating ? '⏳ Création...' : '✨ CRÉER LA PARTIE'}
                </button>

                <button
                    onClick={onBack}
                    className="w-full px-6 py-3 text-gray-400 hover:text-white border border-gray-600 hover:border-gray-400 rounded-lg transition-all"
                >
                    ← Retour
                </button>
            </div>

            <div className="mt-4 p-4 bg-blue-900 bg-opacity-30 rounded-lg border border-blue-500 max-w-md">
                <p className="text-blue-200 text-sm text-center">
                    💡 Un code de partie sera généré automatiquement. Partagez-le avec vos amis pour qu'ils puissent vous rejoindre !
                </p>
            </div>
        </div>
    );
}
