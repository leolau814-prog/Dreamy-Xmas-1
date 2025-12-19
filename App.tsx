import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Scene } from './components/Scene';
import { Overlay } from './components/Overlay';
import { GestureController } from './components/GestureController';
import { AppState, TreeState } from './types';
import { AUDIO_URL } from './constants';

export default function App() {
  const [appState, setAppState] = useState<AppState>(AppState.INTRO);
  const [treeState, setTreeState] = useState<TreeState>(TreeState.TREE);
  const [rotationOffset, setRotationOffset] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement>(null);
  
  // Custom cursor for gesture mode
  const [cursorPos, setCursorPos] = useState({ x: -100, y: -100 });

  const startExperience = (mode: AppState) => {
    setAppState(mode);
    // Attempt to play audio on user interaction
    if (audioRef.current) {
        audioRef.current.volume = 0.4;
        audioRef.current.play().catch(err => {
            console.warn("Audio autoplay blocked:", err);
        });
    }
  };

  const toggleMute = () => {
    setIsMuted(prev => !prev);
  };

  // Sync mute state with audio element
  useEffect(() => {
    if (audioRef.current) {
        audioRef.current.muted = isMuted;
        if (!isMuted && appState !== AppState.INTRO) {
             audioRef.current.play().catch(() => {});
        }
    }
  }, [isMuted, appState]);

  const handleCanvasClick = useCallback(() => {
    if (appState === AppState.EXPERIENCE) {
      setTreeState(prev => prev === TreeState.TREE ? TreeState.EXPLODE : TreeState.TREE);
    }
  }, [appState]);

  return (
    <div className="relative w-screen h-screen bg-[#050103] overflow-hidden">
      
      {/* Background Audio */}
      <audio ref={audioRef} src={AUDIO_URL} loop />

      {/* 3D Scene */}
      <Scene 
        treeState={treeState} 
        appState={appState} 
        rotationOffset={rotationOffset}
        handleCanvasClick={handleCanvasClick}
      />

      {/* UI Overlay */}
      <Overlay 
        appState={appState}
        onEnter={() => startExperience(AppState.EXPERIENCE)}
        onEnterGesture={() => startExperience(AppState.GESTURE_MODE)}
        isMuted={isMuted}
        toggleMute={toggleMute}
      />

      {/* Gesture Control Logic */}
      {appState === AppState.GESTURE_MODE && (
        <>
            <GestureController 
                onStateChange={setTreeState}
                onRotationChange={setRotationOffset}
                onCursorMove={(x, y) => setCursorPos({ x, y })}
            />
            {/* Gesture Cursor */}
            <div 
                className="fixed w-8 h-8 rounded-full border-2 border-white mix-blend-difference pointer-events-none z-50 transition-transform duration-75"
                style={{ 
                    left: 0, 
                    top: 0, 
                    transform: `translate(${cursorPos.x}px, ${cursorPos.y}px)` 
                }}
            >
                <div className="absolute inset-0 bg-pink-500 opacity-30 rounded-full animate-ping" />
            </div>
        </>
      )}
    </div>
  );
}