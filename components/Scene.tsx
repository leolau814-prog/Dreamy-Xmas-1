/// <reference types="@react-three/fiber" />
import React from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, ContactShadows, PerspectiveCamera, GradientTexture, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { DreamTree } from './DreamTree';
import { Star } from './Star';
import { TreeState, AppState } from '../types';
import { COLORS } from '../constants';

interface SceneProps {
  treeState: TreeState;
  appState: AppState;
  rotationOffset: number;
  handleCanvasClick: () => void;
}

// A seamless backdrop plane that sits behind the tree to create a studio-like radial glow
const Backdrop = () => {
  return (
    <mesh position={[0, 0, -15]} scale={[50, 50, 1]}>
      <planeGeometry />
      <meshBasicMaterial depthWrite={false}>
        <GradientTexture
          stops={[0, 0.5, 1]} // Center, Mid, Outer
          colors={['#2a0a1a', '#0a0205', '#000000']} // Glowing center -> Dark -> Pitch Black
          type={"radial" as any}
          innerCircleRadius={0}
          outerCircleRadius="auto"
        />
      </meshBasicMaterial>
    </mesh>
  );
};

export const Scene: React.FC<SceneProps> = ({ treeState, appState, rotationOffset, handleCanvasClick }) => {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: false, toneMappingExposure: 1.5 }}
      onClick={handleCanvasClick}
      className="w-full h-full block"
    >
      <PerspectiveCamera makeDefault position={[0, 2, 18]} fov={45} />
      
      {/* 1. Base Background Color (matches the outer edge of our gradient) */}
      <color attach="background" args={['#000000']} />
      
      {/* 2. Exponential Fog to blend geometry into the void seamlessly */}
      <fogExp2 attach="fog" args={['#050103', 0.03]} />

      {/* 3. Backdrop Glow Plane (Replaces the sphere for a cleaner look) */}
      <Backdrop />
      
      {/* 4. Ambient Background Particles (Dust/Stars) */}
      <Sparkles 
        count={200} 
        scale={[30, 30, 20]} 
        size={4} 
        speed={0.2} 
        opacity={0.3} 
        color={COLORS.purple} 
      />

      {/* Lighting */}
      <ambientLight intensity={0.5} />
      <spotLight 
        position={[10, 10, 10]} 
        angle={0.5} 
        penumbra={1} 
        intensity={2} 
        color={COLORS.pinkDark} 
      />
      <spotLight 
        position={[-10, 10, -5]} 
        angle={0.5} 
        penumbra={1} 
        intensity={2} 
        color="#8A2BE2" 
      />
      {/* Backlight to separate tree from dark background */}
      <pointLight position={[0, 5, -5]} intensity={1} color={COLORS.pinkDark} distance={20} />
      <pointLight position={[0, -2, 5]} intensity={1} color={COLORS.pinkLight} />

      {/* Main Content */}
      <group position={[0, -2, 0]}>
        <DreamTree treeState={treeState} rotationOffset={rotationOffset} />
        <Star />
      </group>

      <ContactShadows 
        resolution={1024} 
        scale={20} 
        blur={2.5} 
        opacity={0.4} 
        far={10} 
        color="#000000" 
      />

      {/* Environment for reflections (gems/metal) */}
      <Environment preset="city" />

      {/* Post Processing */}
      <EffectComposer enableNormalPass={false}>
        <Bloom 
            luminanceThreshold={1} 
            mipmapBlur 
            intensity={1.5} 
            radius={0.6}
        />
        <Vignette eskil={false} offset={0.1} darkness={0.6} />
      </EffectComposer>
    </Canvas>
  );
};