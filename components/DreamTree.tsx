/// <reference types="@react-three/fiber" />
import React, { useRef, useMemo, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState, ParticleData } from '../types';
import { COLORS, COUNTS, PARTICLE_SETTINGS } from '../constants';

const tempObject = new THREE.Object3D();
const tempColor = new THREE.Color();
const vecTree = new THREE.Vector3();
const vecExplode = new THREE.Vector3();

// --- Math Helpers ---

const TIERS = 8;
const TREE_HEIGHT = 14;
const BASE_RADIUS = 6.5; 

// Helper to calculate the maximum radius boundary at a given height ratio (0 to 1)
const getTierRadius = (ratio: number, radiusBase: number) => {
  // 1. Overall Shape: Use a power curve to keep the bottom wider for longer (Fat Fir Tree)
  const mainTaper = Math.pow(1 - ratio, 0.6); 
  
  // 2. Tier Logic: Sawtooth wave
  const tierProgress = (ratio * TIERS) % 1; 
  
  // Create a sharp shelf: 
  // At progress 0 (bottom of tier section), value is high. 
  // At progress 1 (top of tier section), value is low.
  const tierCurve = Math.pow(1 - tierProgress, 0.5);

  return radiusBase * mainTaper * (0.5 + 0.5 * tierCurve);
};

// Ornament placement helper
const getOrnamentPosition = (index: number, total: number, radiusBase: number, height: number): [number, number, number] => {
  const tierIndex = Math.floor(Math.random() * TIERS); 
  const safeTierIndex = Math.min(tierIndex, TIERS - 2); 
  const tierHeight = 1 / TIERS;
  const tierStartRatio = safeTierIndex * tierHeight;
  
  const localOffset = Math.random() * 0.15; 
  const ratio = tierStartRatio + localOffset;
  const maxR = getTierRadius(ratio, radiusBase);
  const r = maxR * (0.95 + Math.random() * 0.15);
  const theta = Math.random() * Math.PI * 2;
  const y = (ratio * height) - 0.4 - (Math.random() * 0.2); 

  return [r * Math.cos(theta), y - height / 2, r * Math.sin(theta)];
}

const getRibbonPosition = (ratio: number, radiusBase: number, height: number, turns: number): [number, number, number] => {
  const y = ratio * height;
  const taper = Math.pow(1 - ratio, 0.6);
  const r = (taper * radiusBase) + 0.8; 
  const theta = ratio * Math.PI * 2 * turns;
  return [r * Math.cos(theta), y - height / 2, r * Math.sin(theta)];
};

const getExplosionVector = (type: string): [number, number, number] => {
  if (type === 'trunk' || type === 'branch') {
      // Trunk/Branches explodes mostly horizontally
      const theta = Math.random() * Math.PI * 2;
      const r = 5 + Math.random() * 5;
      return [r * Math.cos(theta), (Math.random() - 0.5) * 10, r * Math.sin(theta)];
  }
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  const r = 15 + Math.random() * 10;
  return [
    r * Math.sin(phi) * Math.cos(theta),
    r * Math.sin(phi) * Math.sin(theta),
    r * Math.cos(phi)
  ];
};

interface DreamTreeProps {
  treeState: TreeState;
  rotationOffset: number;
}

export const DreamTree: React.FC<DreamTreeProps> = ({ treeState, rotationOffset }) => {
  const leavesRef = useRef<THREE.InstancedMesh>(null);
  const ornamentsRef = useRef<THREE.InstancedMesh>(null);
  const ribbonRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const branchRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  // --- Data Generation ---
  const { leavesData, ornamentsData, ribbonData, trunkData, branchesData } = useMemo(() => {
    const generate = (count: number, type: 'leaf' | 'ornament' | 'ribbon' | 'trunk' | 'branch') => {
      const data: ParticleData[] = [];
      
      // Special generation logic for branches to make them structural
      if (type === 'branch') {
        let segmentIndex = 0;
        
        // Iterate through tiers to create structure
        for (let t = 0; t < TIERS; t++) {
            // More branches at bottom tiers, fewer at top
            // Top tier (7) has fewer branches, Bottom tier (0) has more
            // Note: Our math below uses t=0 as bottom usually in loops, but here loop order doesn't matter much
            // Let's define height fraction:
            const heightFraction = t / TIERS; // 0 to 1
            const numBranchesInTier = Math.floor(10 + (1 - heightFraction) * 15); // 10 at top, 25 at bottom
            const tierBaseY = heightFraction * TREE_HEIGHT - TREE_HEIGHT / 2;
            const maxR = getTierRadius(heightFraction, BASE_RADIUS);
            
            for (let b = 0; b < numBranchesInTier; b++) {
                const angle = (b / numBranchesInTier) * Math.PI * 2 + (Math.random() * 0.5); // Radial angle
                // Branch length is mostly the max radius
                const branchLength = maxR * 0.9; 
                const segmentsPerBranch = Math.max(3, Math.floor(branchLength / PARTICLE_SETTINGS.branch.segmentLength));
                
                let currentR = 0.2; // Start slightly off center (trunk radius)
                let currentY = tierBaseY;

                for (let s = 0; s < segmentsPerBranch; s++) {
                    if (segmentIndex >= count) break;

                    const segmentLen = PARTICLE_SETTINGS.branch.segmentLength;
                    
                    // Curve Logic: Fir branches curve up slightly then flatten or droop
                    // Simple quadratic curve: y increases with r
                    // Add some noise to angle to make it "not straight"
                    
                    const progress = s / segmentsPerBranch;
                    // Upward slope that decreases as we go out
                    const slope = 0.4 * (1 - progress); 
                    
                    const nextR = currentR + segmentLen;
                    const nextY = currentY + (slope * segmentLen) + (Math.random() * 0.05 - 0.025);

                    // Midpoint for the segment
                    const midR = (currentR + nextR) / 2;
                    const midY = (currentY + nextY) / 2;

                    const pos: [number, number, number] = [
                        midR * Math.cos(angle),
                        midY,
                        midR * Math.sin(angle)
                    ];

                    // Rotation: Align cylinder with the vector (next - current)
                    // The vector in 2D (r, y) space has angle atan2(dy, dr)
                    // Then rotate around Y axis by 'angle'
                    const dy = nextY - currentY;
                    const dr = nextR - currentR;
                    const pitch = -Math.atan2(dy, dr); // Negative because geometry defaults to vertical? No, see useFrame logic.
                    // Actually, easiest to store Euler angles: [0, angle, pitch]
                    // We will handle specific orientation in useFrame using rotation logic
                    
                    // Storing rotation: X=Pitch (Vertical angle), Y=Yaw (Radial angle), Z=Roll (Random)
                    const rot: [number, number, number] = [0, -angle, Math.PI / 2 - pitch]; 
                    // Note: Cylinder geometry defaults to vertical (Y-axis). 
                    // To point along Z, we rotate X 90. 
                    // Here we will use specific math in useFrame. Let's just store the directional angles.

                    data.push({
                        position: pos,
                        rotation: rot,
                        scale: 1 - (progress * 0.6), // Taper: Thicker near trunk, thinner near tip
                        color: COLORS.trunk,
                        type: 'branch',
                        speed: 0,
                        explodeDir: getExplosionVector('branch')
                    });
                    
                    currentR = nextR;
                    currentY = nextY;
                    segmentIndex++;
                }
            }
        }
        // Fill remaining if any (shouldn't be many if logic is right, or clip if over)
        return data;
      }

      // Default Generation for other types
      for (let i = 0; i < count; i++) {
        const linearRatio = i / count;
        
        let pos: [number, number, number] = [0, 0, 0];
        let color = COLORS.pinkLight;
        let scale = 1;
        let rotation: [number, number, number] = [Math.random() * Math.PI, Math.random() * Math.PI, 0];
        let explodeDir = getExplosionVector(type);

        if (type === 'leaf') {
            const h = Math.random(); 
            const maxR = getTierRadius(h, BASE_RADIUS);
            const tierProgress = (h * TIERS) % 1; 
            const isWideSection = tierProgress < 0.35; 
            let r;
            if (isWideSection && Math.random() > 0.3) {
                r = maxR * (0.8 + Math.random() * 0.3);
            } else {
                r = maxR * Math.sqrt(Math.random());
            }
            const theta = Math.random() * Math.PI * 2;
            pos = [r * Math.cos(theta), h * TREE_HEIGHT - TREE_HEIGHT / 2, r * Math.sin(theta)];
            scale = PARTICLE_SETTINGS.leaf.base + Math.random() * PARTICLE_SETTINGS.leaf.variation;
            
            const distRatio = r / (maxR || 1);
            if (distRatio < 0.4) {
                 color = '#4A0E2E'; 
            } else {
                 color = Math.random() > 0.4 ? COLORS.pinkDark : COLORS.pinkLight;
            }

        } else if (type === 'ornament') {
            pos = getOrnamentPosition(i, count, BASE_RADIUS, TREE_HEIGHT);
            scale = PARTICLE_SETTINGS.ornament.base + Math.random() * PARTICLE_SETTINGS.ornament.variation;
            color = Math.random() > 0.5 ? COLORS.white : COLORS.purple;

        } else if (type === 'ribbon') {
            pos = getRibbonPosition(linearRatio, BASE_RADIUS, TREE_HEIGHT, 4.0);
            scale = PARTICLE_SETTINGS.ribbon.scale;
            color = COLORS.white;

        } else if (type === 'trunk') {
            const h = i / count; 
            pos = [0, h * TREE_HEIGHT - TREE_HEIGHT/2, 0];
            scale = 1;
            color = COLORS.trunk;
            rotation = [0, 0, 0];
        }

        data.push({
          position: pos,
          rotation,
          scale,
          color,
          type,
          speed: 0.5 + Math.random(),
          explodeDir
        });
      }
      return data;
    };

    return {
      leavesData: generate(COUNTS.leaves, 'leaf'),
      ornamentsData: generate(COUNTS.ornaments, 'ornament'),
      ribbonData: generate(COUNTS.ribbon, 'ribbon'),
      trunkData: generate(COUNTS.trunk, 'trunk'),
      branchesData: generate(COUNTS.branches, 'branch')
    };
  }, []);

  // --- Animation Loop ---
  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    const targetFactor = treeState === TreeState.EXPLODE ? 1 : 0;
    
    if (!groupRef.current) return;
    
    const currentFactor = THREE.MathUtils.lerp(
      groupRef.current.userData.factor || 0, 
      targetFactor, 
      0.05
    );
    groupRef.current.userData.factor = currentFactor;

    const autoSpin = time * 0.1;
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, rotationOffset + autoSpin, 0.1);

    const updateMesh = (mesh: THREE.InstancedMesh, data: ParticleData[]) => {
      for (let i = 0; i < data.length; i++) {
        const p = data[i];
        
        vecTree.set(p.position[0], p.position[1], p.position[2]);
        vecExplode.set(p.explodeDir[0], p.explodeDir[1], p.explodeDir[2]);
        
        if (p.type === 'ornament') {
             vecTree.x += Math.cos(time * 2 + i) * 0.02;
             vecTree.z += Math.sin(time * 2 + i) * 0.02;
        } else if (p.type === 'leaf') {
             vecTree.y += Math.sin(time * p.speed + i) * 0.1;
        }

        vecTree.lerp(vecExplode, currentFactor);

        // Rotation Logic
        if (p.type === 'trunk') {
            tempObject.rotation.set(0, 0, 0);
        } else if (p.type === 'branch') {
             // Branch rotation is calculated during generation (stored in p.rotation)
             // Y: Yaw (radial direction), Z: Pitch (up/down slope)
             // To align cylinder (Y-axis default) to branch:
             // Rotate Z by PI/2 (points X), then Rotate Y by Yaw, then Rotate Z by Pitch...
             // Simplified:
             // 1. Point it along Z axis: Rotate X 90deg? No.
             // Cylinder is Y-up.
             // Rotate Z = p.rotation[2] (Tilt)
             // Rotate Y = p.rotation[1] (Radial Direction)
             tempObject.rotation.set(0, p.rotation[1], p.rotation[2]);
             
             // Add explosion rotation
             if (currentFactor > 0.01) {
                 tempObject.rotation.x += time * currentFactor;
                 tempObject.rotation.z += time * currentFactor;
             }
        } else {
            tempObject.rotation.set(
              p.rotation[0] + time * 0.5 * currentFactor, 
              p.rotation[1] + time * 0.2,
              p.rotation[2]
            );
        }
        
        tempObject.position.copy(vecTree);
        
        // Scale logic: Trunk and Branches vanish on explode
        let currentScale = p.scale;
        if (p.type === 'trunk' || p.type === 'branch') {
            currentScale = THREE.MathUtils.lerp(p.scale, 0, currentFactor);
        }
        
        tempObject.scale.setScalar(currentScale);
        tempObject.updateMatrix();
        mesh.setMatrixAt(i, tempObject.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    if (leavesRef.current) updateMesh(leavesRef.current, leavesData);
    if (ornamentsRef.current) updateMesh(ornamentsRef.current, ornamentsData);
    if (ribbonRef.current) updateMesh(ribbonRef.current, ribbonData);
    if (trunkRef.current) updateMesh(trunkRef.current, trunkData);
    if (branchRef.current) updateMesh(branchRef.current, branchesData);
  });

  // --- Initial Color Setup ---
  useLayoutEffect(() => {
    const applyColors = (mesh: THREE.InstancedMesh, data: ParticleData[]) => {
      for (let i = 0; i < data.length; i++) {
        tempColor.set(data[i].color);
        mesh.setColorAt(i, tempColor);
      }
      mesh.instanceColor!.needsUpdate = true;
    };
    if (leavesRef.current) applyColors(leavesRef.current, leavesData);
    if (ornamentsRef.current) applyColors(ornamentsRef.current, ornamentsData);
    if (ribbonRef.current) applyColors(ribbonRef.current, ribbonData);
    if (trunkRef.current) applyColors(trunkRef.current, trunkData);
    if (branchRef.current) applyColors(branchRef.current, branchesData);
  }, [leavesData, ornamentsData, ribbonData, trunkData, branchesData]);

  return (
    <group ref={groupRef}>
      {/* Trunk - Cylinder Segments */}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, COUNTS.trunk]}>
        <cylinderGeometry args={[0.3, 0.5, PARTICLE_SETTINGS.trunk.heightStep, 8]} />
        <meshStandardMaterial 
            color={COLORS.trunk} 
            roughness={0.8} 
            transparent 
            opacity={0.5} 
            depthWrite={false} 
        />
      </instancedMesh>
      
      {/* Branches - Thinner Cylinders, same material as trunk */}
      <instancedMesh ref={branchRef} args={[undefined, undefined, branchesData.length]}>
        {/* Thin cylinder, slightly tapered (tip 0.05, base 0.08) */}
        <cylinderGeometry args={[0.04, 0.08, PARTICLE_SETTINGS.branch.segmentLength, 5]} />
        <meshStandardMaterial 
            color={COLORS.trunk} 
            roughness={0.8} 
            transparent 
            opacity={0.5} 
            depthWrite={false} 
        />
      </instancedMesh>

      {/* Leaves - Octahedron */}
      <instancedMesh ref={leavesRef} args={[undefined, undefined, COUNTS.leaves]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.4} metalness={0.6} flatShading />
      </instancedMesh>

      {/* Ornaments - Sphere */}
      <instancedMesh ref={ornamentsRef} args={[undefined, undefined, COUNTS.ornaments]}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshStandardMaterial roughness={0.1} metalness={0.9} emissive={COLORS.purple} emissiveIntensity={0.2} />
      </instancedMesh>

      {/* Ribbon - Tetrahedron */}
      <instancedMesh ref={ribbonRef} args={[undefined, undefined, COUNTS.ribbon]}>
        <tetrahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={COLORS.white} toneMapped={false} />
      </instancedMesh>
    </group>
  );
};