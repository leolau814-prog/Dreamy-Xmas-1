import React, { useEffect, useRef, useState } from 'react';
import { GestureService } from '../services/mediapipe';
import { HandLandmarkerResult } from '@mediapipe/tasks-vision';
import { TreeState } from '../types';

interface GestureControllerProps {
  onStateChange: (state: TreeState) => void;
  onRotationChange: (rotation: number) => void;
  onCursorMove: (x: number, y: number) => void;
}

export const GestureController: React.FC<GestureControllerProps> = ({ 
  onStateChange, 
  onRotationChange,
  onCursorMove
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const serviceRef = useRef<GestureService | null>(null);

  // Smooth rotation
  const targetRotation = useRef(0);
  
  useEffect(() => {
    const handleResult = (result: HandLandmarkerResult) => {
      if (result.landmarks && result.landmarks.length > 0) {
        const landmarks = result.landmarks[0];
        
        // 1. Gesture Detection: Pinch vs Open
        // Thumb Tip: 4, Index Tip: 8
        const thumbTip = landmarks[4];
        const indexTip = landmarks[8];
        const wrist = landmarks[0];

        // Calculate distance between thumb and index (simple Euclidean 2D approximation is enough)
        const distance = Math.sqrt(
          Math.pow(thumbTip.x - indexTip.x, 2) + Math.pow(thumbTip.y - indexTip.y, 2)
        );

        // Normalize coordinates for UI cursor (Mirror X)
        // MediaPipe x is 0 (left) to 1 (right). We want to mirror it.
        const cursorX = (1 - indexTip.x) * window.innerWidth;
        const cursorY = indexTip.y * window.innerHeight;
        onCursorMove(cursorX, cursorY);

        // Threshold for Pinch (Closed) vs Open
        // Values usually range 0.05 (pinch) to 0.2+ (open)
        if (distance < 0.1) {
            onStateChange(TreeState.TREE);
        } else {
            onStateChange(TreeState.EXPLODE);
            
            // 2. Rotation Control (Only when open hand)
            // Map wrist X position to rotation angle
            // Center (0.5) is 0 rotation.
            // 1.0 (Right) -> Rotate Right, 0.0 (Left) -> Rotate Left
            const panFactor = (0.5 - wrist.x) * 10; // Sensitivity 
            targetRotation.current = targetRotation.current + panFactor * 0.05;
            onRotationChange(targetRotation.current);
        }
      }
    };

    serviceRef.current = new GestureService(handleResult);
    serviceRef.current.initialize()
      .then(() => {
        setIsLoaded(true);
        if (videoRef.current && canvasRef.current) {
            return serviceRef.current?.startWebcam(videoRef.current, canvasRef.current);
        }
      })
      .catch((err) => {
          console.error("Gesture Controller Init Error:", err);
          setError("Camera access failed. Please ensure permission is granted and a camera is available.");
      });

    // Cleanup not strictly necessary for singleton/ref pattern in this scope, 
    // but good practice if component unmounts.
    return () => {
        // Stop streams if implemented
    };
  }, [onStateChange, onRotationChange, onCursorMove]);

  if (error) {
      return (
          <div className="absolute bottom-4 right-4 z-50 p-4 bg-red-900/80 backdrop-blur-sm border border-red-500 rounded-lg max-w-xs text-center">
              <p className="text-white text-sm font-bold mb-1">Camera Error</p>
              <p className="text-red-200 text-xs">{error}</p>
          </div>
      );
  }

  return (
    <div className="absolute bottom-4 right-4 z-50 flex flex-col items-center pointer-events-none">
      <div className="relative rounded-lg overflow-hidden border-2 border-pink-500 shadow-[0_0_20px_rgba(255,105,180,0.5)] bg-black/50 backdrop-blur-sm">
        <video 
            ref={videoRef} 
            className="w-48 h-36 object-cover transform -scale-x-100" 
            autoPlay 
            playsInline 
            muted 
        />
        <canvas 
            ref={canvasRef} 
            className="absolute top-0 left-0 w-full h-full transform -scale-x-100" 
        />
        {!isLoaded && (
            <div className="absolute inset-0 flex items-center justify-center text-pink-300 text-xs font-bold">
                Loading Model...
            </div>
        )}
      </div>
      <div className="mt-2 text-pink-200 text-xs font-serif tracking-widest bg-black/60 px-2 py-1 rounded">
        AI VISION ACTIVE
      </div>
    </div>
  );
};