'use client';

import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

export default function ServerTest() {
    const [status, setStatus] = useState('Connecting...');
    const [socket, setSocket] = useState<Socket | null>(null);
    const [roomCode, setRoomCode] = useState('');
    const [playerName, setPlayerName] = useState('');
    const [testResult, setTestResult] = useState<any>(null);

    useEffect(() => {
        const socketInstance = io();

        socketInstance.on('connect', () => {
            setStatus('✅ Connected to server! Socket ID: ' + socketInstance.id);
            console.log('Connected:', socketInstance.id);
        });

        socketInstance.on('disconnect', () => {
            setStatus('❌ Disconnected from server');
        });

        setSocket(socketInstance);

        return () => {
            socketInstance.disconnect();
        };
    }, []);

    const testCreateRoom = () => {
        if (!socket) return;

        socket.emit('create-room', playerName || 'TestPlayer', (response: any) => {
            console.log('Create room response:', response);
            setTestResult(response);
            if (response.success) {
                setRoomCode(response.code);
            }
        });
    };

    const testJoinRoom = () => {
        if (!socket || !roomCode) return;

        socket.emit('join-room', {
            roomCode,
            playerName: playerName || 'TestPlayer2'
        }, (response: any) => {
            console.log('Join room response:', response);
            setTestResult(response);
        });
    };

    return (
        <div className="min-h-screen bg-black text-white p-8">
            <h1 className="text-4xl font-bold mb-8">🧪 Socket.io Server Test</h1>

            <div className="mb-8 p-4 bg-gray-900 rounded">
                <h2 className="text-xl font-bold mb-2">Connection Status:</h2>
                <p className="text-lg">{status}</p>
            </div>

            <div className="space-y-4 mb-8">
                <div>
                    <label className="block mb-2">Player Name:</label>
                    <input
                        type="text"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        className="px-4 py-2 bg-gray-800 rounded w-64"
                        placeholder="Enter player name"
                    />
                </div>

                <button
                    onClick={testCreateRoom}
                    className="px-6 py-3 bg-cyan-500 hover:bg-cyan-600 rounded font-bold"
                    disabled={!socket}
                >
                    Test Create Room
                </button>

                {roomCode && (
                    <div className="mt-4 p-4 bg-green-900 rounded">
                        <p className="text-xl font-bold">Room Code: {roomCode}</p>
                    </div>
                )}
            </div>

            <div className="space-y-4 mb-8">
                <div>
                    <label className="block mb-2">Room Code (to join):</label>
                    <input
                        type="text"
                        value={roomCode}
                        onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                        className="px-4 py-2 bg-gray-800 rounded w-64"
                        placeholder="Enter room code"
                        maxLength={6}
                    />
                </div>

                <button
                    onClick={testJoinRoom}
                    className="px-6 py-3 bg-purple-500 hover:bg-purple-600 rounded font-bold"
                    disabled={!socket || !roomCode}
                >
                    Test Join Room
                </button>
            </div>

            {testResult && (
                <div className="p-4 bg-gray-900 rounded">
                    <h2 className="text-xl font-bold mb-2">Last Test Result:</h2>
                    <pre className="text-sm overflow-auto">
                        {JSON.stringify(testResult, null, 2)}
                    </pre>
                </div>
            )}

            <div className="mt-8 p-4 bg-blue-900 rounded">
                <h3 className="font-bold mb-2">Next Steps:</h3>
                <ol className="list-decimal list-inside space-y-1">
                    <li>Verify connection status shows green checkmark</li>
                    <li>Test "Create Room" - should generate a 6-char code</li>
                    <li>Open another browser tab/window</li>
                    <li>Use the room code to test "Join Room"</li>
                    <li>Check console for detailed logs</li>
                </ol>
            </div>
        </div>
    );
}
