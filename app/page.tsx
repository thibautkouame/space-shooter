'use client';

import { useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import HomePage from '@/components/HomePage';
import ModeSelection from '@/components/ModeSelection';
import MultiplayerMenu from '@/components/MultiplayerMenu';
import CreateRoom from '@/components/CreateRoom';
import JoinRoom from '@/components/JoinRoom';
import WaitingRoom from '@/components/WaitingRoom';
import MultiplayerGame from '@/components/MultiplayerGame';
import GameOver from '@/components/GameOver';
import SpaceShooter from '@/components/SpaceShooter';
import { NetworkPlayer } from '@/types/game';

type Screen =
  | 'home'
  | 'mode-selection'
  | 'multiplayer-menu'
  | 'create-room'
  | 'join-room'
  | 'waiting-room'
  | 'game-solo'
  | 'game-multiplayer'
  | 'game-over';

export default function Home() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const [socket, setSocket] = useState<Socket | null>(null);
  const [roomCode, setRoomCode] = useState('');
  const [currentPlayer, setCurrentPlayer] = useState<NetworkPlayer | null>(null);
  const [players, setPlayers] = useState<NetworkPlayer[]>([]);
  const [hostId, setHostId] = useState('');
  const [gameOverData, setGameOverData] = useState<{ teamScore: number; players: NetworkPlayer[] } | null>(null);

  // Initialize Socket.io
  useEffect(() => {
    const socketInstance = io();
    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  const resetToHome = () => {
    setCurrentScreen('home');
    setRoomCode('');
    setCurrentPlayer(null);
    setPlayers([]);
    setHostId('');
    setGameOverData(null);
  };

  const handleRoomCreated = (code: string, player: NetworkPlayer) => {
    setRoomCode(code);
    setCurrentPlayer(player);
    setPlayers([player]);
    setHostId(player.id);
    setCurrentScreen('waiting-room');
  };

  const handleRoomJoined = (code: string, player: NetworkPlayer, allPlayers: NetworkPlayer[], host: string) => {
    setRoomCode(code);
    setCurrentPlayer(player);
    setPlayers(allPlayers);
    setHostId(host);
    setCurrentScreen('waiting-room');
  };

  const handleStartGame = () => {
    // Don't transition yet - wait for game-started event
    console.log('[App] Start game clicked, waiting for server confirmation...');
  };

  // Listen for game-started event
  useEffect(() => {
    if (!socket) return;

    const handleGameStarted = () => {
      console.log('[App] Game started event received, transitioning to game screen');
      setCurrentScreen('game-multiplayer');
    };

    socket.on('game-started', handleGameStarted);

    return () => {
      socket.off('game-started', handleGameStarted);
    };
  }, [socket]);

  const handleGameOver = (teamScore: number, finalPlayers: NetworkPlayer[]) => {
    setGameOverData({ teamScore, players: finalPlayers });
    setCurrentScreen('game-over');
  };

  if (!socket) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-2xl font-bold text-cyan-400">Connexion au serveur...</div>
      </div>
    );
  }

  switch (currentScreen) {
    case 'home':
      return <HomePage onStartGame={() => setCurrentScreen('mode-selection')} />;

    case 'mode-selection':
      return (
        <ModeSelection
          onSelectSolo={() => setCurrentScreen('game-solo')}
          onSelectMulti={() => setCurrentScreen('multiplayer-menu')}
        />
      );

    case 'multiplayer-menu':
      return (
        <MultiplayerMenu
          onCreateRoom={() => setCurrentScreen('create-room')}
          onJoinRoom={() => setCurrentScreen('join-room')}
          onBack={() => setCurrentScreen('mode-selection')}
        />
      );

    case 'create-room':
      return (
        <CreateRoom
          socket={socket}
          onRoomCreated={handleRoomCreated}
          onBack={() => setCurrentScreen('multiplayer-menu')}
        />
      );

    case 'join-room':
      return (
        <JoinRoom
          socket={socket}
          onRoomJoined={handleRoomJoined}
          onBack={() => setCurrentScreen('multiplayer-menu')}
        />
      );

    case 'waiting-room':
      return currentPlayer ? (
        <WaitingRoom
          socket={socket}
          roomCode={roomCode}
          players={players}
          currentPlayerId={currentPlayer.id}
          hostId={hostId}
          onStartGame={handleStartGame}
          onLeave={resetToHome}
        />
      ) : null;

    case 'game-solo':
      return <SpaceShooter />;

    case 'game-multiplayer':
      return currentPlayer ? (
        <MultiplayerGame
          socket={socket}
          roomCode={roomCode}
          currentPlayerId={currentPlayer.id}
          onGameOver={handleGameOver}
        />
      ) : null;

    case 'game-over':
      return gameOverData ? (
        <GameOver
          teamScore={gameOverData.teamScore}
          players={gameOverData.players}
          onBackToHome={resetToHome}
        />
      ) : null;

    default:
      return <div>Error: Unknown screen</div>;
  }
}
