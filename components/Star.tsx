/// <reference types="@react-three/fiber" />
import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles, Float, Center } from '@react-three/drei';
import * as THREE from 'three';
import { COLORS } from '../constants';

export const Star: React.FC = () => {
  const meshRef = useRef<THREE.Mesh>(null);

  // Create a 5-pointed star shape
  const starGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const sides = 5;
    const innerRadius = 0.4;
    const outerRadius = 0.9;
    
    // Start at top center
    shape.moveTo(0, outerRadius);

    for (let i = 1; i < sides * 2; i++) {
      const angle = (i / (sides * 2)) * Math.PI * 2;
      const r = i % 2 !== 0 ? innerRadius : outerRadius;
      shape.lineTo(Math.sin(angle) * r, Math.cos(angle) * r);
    }
    
    shape.closePath();

    return shape;
  }, []);

  const extrudeSettings = useMemo(() => ({
    steps: 1,
    depth: 0.2, // Thickness of the star
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.05,
    bevelSegments: 4
  }), []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (meshRef.current) {
      meshRef.current.rotation.y = -t * 0.5;
      meshRef.current.rotation.z = Math.sin(t) * 0.1;
    }
  });

  return (
    // Raised Position from 6.5 to 7.8 to clear the top leaves
    <group position={[0, 7.8, 0]}>
        <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
            {/* Core Star */}
            <Center>
                <mesh ref={meshRef}>
                    <extrudeGeometry args={[starGeo, extrudeSettings]} />
                    <meshStandardMaterial 
                        color="#FFF" 
                        emissive={COLORS.accent}
                        emissiveIntensity={2}
                        toneMapped={false}
                        roughness={0.1}
                        metalness={0.9}
                    />
                </mesh>
            </Center>
            
            {/* Halo Ring */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[1.5, 0.05, 16, 100]} />
                <meshBasicMaterial color={COLORS.pinkLight} transparent opacity={0.3} />
            </mesh>

            {/* Sparkles - Adjusted for "Glow" feel (Slower, Larger, Fewer) */}
            <Sparkles 
                count={15} 
                scale={6} 
                size={15} 
                speed={0.2} 
                opacity={0.6} 
                color={COLORS.white} 
            />
      </Float>
      {/* Point Light for the Star */}
      <pointLight distance={10} intensity={2} color={COLORS.pinkDark} />
    </group>
  );
};