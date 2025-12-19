import React from 'react';
import { AppState } from '../types';

interface OverlayProps {
  appState: AppState;
  onEnter: () => void;
  onEnterGesture: () => void;
  isMuted: boolean;
  toggleMute: () => void;
}

export const Overlay: React.FC<OverlayProps> = ({ 
  appState, 
  onEnter, 
  onEnterGesture,
  isMuted,
  toggleMute
}) => {
  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-8">
      
      {/* Header */}
      <header className="flex justify-between items-start pointer-events-auto">
        <div>
           <h1 className="text-4xl md:text-5xl text-white font-serif tracking-tighter drop-shadow-[0_0_10px_rgba(255,105,180,0.8)]">
             DREAMY XMAS
           </h1>
           <p className="text-pink-300 text-sm mt-2 tracking-widest font-light opacity-80">
           </p>
        </div>
        
        {/* Audio Toggle (Visible after Intro) */}
        {appState !== AppState.INTRO && (
            <button 
                onClick={toggleMute}
                className="p-2 rounded-full border border-pink-500/30 text-pink-200 hover:bg-pink-500/10 hover:text-white transition-colors"
            >
                {isMuted ? (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 9.75L19.5 12m0 0l2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
                    </svg>
                ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
                    </svg>
                )}
            </button>
        )}
      </header>

      {/* Intro Modal */}
      {appState === AppState.INTRO && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-md z-20 pointer-events-auto transition-opacity duration-1000">
           <div className="max-w-md w-full text-center space-y-8 p-6">
              <div className="space-y-2">
                <h2 className="text-3xl text-pink-100 font-serif">DREAMY XMAS</h2>
                <p className="text-pink-200/60 font-light">Merry Xmas!</p>
              </div>

              <div className="flex flex-col gap-4">
                 <button 
                   onClick={onEnter}
                   className="group relative px-8 py-4 bg-transparent border border-pink-500/50 hover:bg-pink-500/10 transition-all duration-300 rounded-lg overflow-hidden"
                 >
                   <span className="relative z-10 text-white font-serif tracking-widest group-hover:tracking-[0.2em] transition-all">ENTER EXPERIENCE</span>
                   <div className="absolute inset-0 bg-gradient-to-r from-transparent via-pink-500/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                 </button>

                 <button 
                   onClick={onEnterGesture}
                   className="group relative px-8 py-4 bg-white/5 border border-white/10 hover:bg-white/10 transition-all duration-300 rounded-lg"
                 >
                   <span className="flex items-center justify-center gap-2 text-pink-200 text-sm font-light tracking-wide">
                     <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                     </svg>
                     ENABLE CAMERA GESTURE MODE
                   </span>
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* Instructions */}
      {appState !== AppState.INTRO && (
         <div className="pointer-events-none text-center md:text-left">
            {appState === AppState.GESTURE_MODE ? (
                <div className="space-y-1 text-pink-200/70 text-sm">
                    <p><strong className="text-white">PINCH</strong> to Gather Tree</p>
                    <p><strong className="text-white">OPEN HAND</strong> to Explode</p>
                    <p><strong className="text-white">MOVE OPEN HAND</strong> to Rotate</p>
                </div>
            ) : (
                <div className="text-pink-200/70 text-sm">
                    Click anywhere to Toggle Form
                </div>
            )}
         </div>
      )}
    </div>
  );
};