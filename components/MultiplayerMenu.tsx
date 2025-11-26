'use client';

interface MultiplayerMenuProps {
    onCreateRoom: () => void;
    onJoinRoom: () => void;
    onBack: () => void;
}

export default function MultiplayerMenu({ onCreateRoom, onJoinRoom, onBack }: MultiplayerMenuProps) {
    return (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-12 p-8">
            <h1
                className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500"
                style={{ textShadow: '0 0 20px rgba(168, 85, 247, 0.5)' }}
            >
                MODE MULTIJOUEUR
            </h1>

            <div className="flex flex-col gap-6 w-96">
                <button
                    onClick={onCreateRoom}
                    className="px-12 py-6 text-2xl font-bold text-white bg-gradient-to-r from-green-500 to-emerald-600 rounded-lg border-2 border-green-400 shadow-lg hover:scale-105 transition-all"
                    style={{ boxShadow: '0 0 20px rgba(34, 197, 94, 0.5)' }}
                >
                    🎮 CRÉER UNE PARTIE
                </button>

                <button
                    onClick={onJoinRoom}
                    className="px-12 py-6 text-2xl font-bold text-white bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg border-2 border-blue-400 shadow-lg hover:scale-105 transition-all"
                    style={{ boxShadow: '0 0 20px rgba(59, 130, 246, 0.5)' }}
                >
                    🚀 REJOINDRE UNE PARTIE
                </button>

                <button
                    onClick={onBack}
                    className="px-8 py-3 text-lg text-gray-400 hover:text-white border border-gray-600 hover:border-gray-400 rounded-lg transition-all mt-4"
                >
                    ← Retour
                </button>
            </div>

            <div className="mt-8 p-6 bg-gray-900 rounded-lg border border-gray-700 max-w-md">
                <h3 className="text-xl font-bold text-cyan-400 mb-3">💡 Comment ça marche ?</h3>
                <ul className="text-sm text-gray-300 space-y-2">
                    <li><strong>Créer</strong> : Vous hébergez la partie et recevez un code</li>
                    <li><strong>Rejoindre</strong> : Entrez le code reçu d'un ami</li>
                    <li>Jouez jusqu'à 5 joueurs sur le même réseau local</li>
                </ul>
            </div>
        </div>
    );
}
