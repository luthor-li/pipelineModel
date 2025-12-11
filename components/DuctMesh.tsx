import React, { useMemo } from 'react';
import * as THREE from 'three';
import { DuctType, DuctDimensions } from '../types';
import { createHollowRectShape, createLoftGeometry, createBendGeometry } from '../utils/geometryGenerators';
import { Text } from '@react-three/drei';

// Material preset for Galvanized Steel
const SteelMaterial = () => (
  <meshStandardMaterial
    color="#cfcfcf"
    roughness={0.4}
    metalness={0.6}
    side={THREE.DoubleSide}
  />
);

const DimensionLabel = ({ position, text }: { position: [number, number, number], text: string }) => (
  <Text
    position={position}
    fontSize={40}
    color="#000000"
    anchorX="center"
    anchorY="middle"
    outlineWidth={3}
    outlineColor="#ffffff"
  >
    {text}
  </Text>
);

interface DuctProps {
  params: DuctDimensions;
}

// --- STRAIGHT DUCT ---
export const StraightDuct: React.FC<DuctProps> = ({ params }) => {
  const shape = useMemo(() => {
    return createHollowRectShape(params.a, params.b, params.thickness);
  }, [params.a, params.b, params.thickness]);

  const extrudeSettings = useMemo(() => ({
    steps: 1,
    depth: params.l,
    bevelEnabled: false,
  }), [params.l]);

  return (
    <group>
      <mesh position={[0, 0, -params.l / 2]}>
        <extrudeGeometry args={[shape, extrudeSettings]} />
        <SteelMaterial />
      </mesh>
      <DimensionLabel position={[0, params.b / 2 + 50, 0]} text={`L = ${params.l}`} />
      <DimensionLabel position={[params.a / 2 + 50, 0, 0]} text={`b = ${params.b}`} />
      <DimensionLabel position={[0, -params.b / 2 - 50, params.l/2]} text={`a = ${params.a}`} />
    </group>
  );
};

// --- ELBOW DUCT (Rectangular 90deg) ---
export const ElbowDuct: React.FC<DuctProps> = ({ params }) => {
  const { a, b, radius = 300, thickness } = params;
  
  const geometry = useMemo(() => {
    // Generate Right Turn geometry (Curve +X)
    return createBendGeometry(a, b, radius, Math.PI / 2, thickness, 1);
  }, [a, b, radius, thickness]);

  return (
    <group>
      <mesh geometry={geometry}>
        <SteelMaterial />
      </mesh>
      {/* Label positioned at approximate center of bend */}
      <DimensionLabel position={[radius * 0.5, b/2 + 50, -radius * 0.5]} text={`R = ${radius}`} />
      <DimensionLabel position={[0, 0, 50]} text={`${a}x${b}`} />
    </group>
  );
};

// --- REDUCER DUCT (Concentric/Eccentric with Straights) ---
export const ReducerDuct: React.FC<DuctProps> = ({ params }) => {
  const { 
    a, b, l, 
    a2 = a*0.6, b2 = b*0.6, 
    offsetX = 0, offsetY = 0,
    straight1 = 50, straight2 = 50,
    thickness 
  } = params;

  // Calculate Transition Length
  const safeS1 = Math.max(0, straight1);
  const safeS2 = Math.max(0, straight2);
  const transitionLen = Math.max(10, l - safeS1 - safeS2);

  // 1. Start Straight Geometry (Extrude)
  const startGeo = useMemo(() => {
    if (safeS1 <= 0) return null;
    const shape = createHollowRectShape(a, b, thickness);
    return new THREE.ExtrudeGeometry(shape, { depth: safeS1, bevelEnabled: false });
  }, [a, b, thickness, safeS1]);

  // 2. Transition Geometry (Loft)
  // Constructed "backwards" to align with Start Straight
  const transGeo = useMemo(() => {
    return createLoftGeometry(a2, b2, a, b, transitionLen, -offsetX, -offsetY, thickness);
  }, [a, b, a2, b2, transitionLen, offsetX, offsetY, thickness]);

  // 3. End Straight Geometry
  const endGeo = useMemo(() => {
    if (safeS2 <= 0) return null;
    const shape = createHollowRectShape(a2, b2, thickness);
    return new THREE.ExtrudeGeometry(shape, { depth: safeS2, bevelEnabled: false });
  }, [a2, b2, thickness, safeS2]);

  return (
    <group>
      {/* Start Straight: 0 to -s1 */}
      {startGeo && (
        <mesh position={[0, 0, 0]} rotation={[0, Math.PI, 0]}>
          <primitive object={startGeo} />
          <SteelMaterial />
        </mesh>
      )}

      {/* Transition: -s1 to -s1-TL */}
      <mesh position={[offsetX, offsetY, -safeS1 - transitionLen/2]}>
        <primitive object={transGeo} />
        <SteelMaterial />
      </mesh>

      {/* End Straight: -s1-TL to -L */}
      {endGeo && (
        <mesh position={[offsetX, offsetY, -safeS1 - transitionLen]} rotation={[0, Math.PI, 0]}>
          <primitive object={endGeo} />
          <SteelMaterial />
        </mesh>
      )}

      {/* Dimensions */}
      <DimensionLabel position={[0, b/2 + 50, -safeS1/2]} text={`S1=${safeS1}`} />
      
      <DimensionLabel position={[0, b/2 + 50, -safeS1]} text={`Start ${a}x${b}`} />
      <DimensionLabel position={[offsetX, b2/2 + 50, -safeS1 - transitionLen]} text={`End ${a2}x${b2}`} />
      
      {Math.abs(offsetX) > 0 && <DimensionLabel position={[offsetX/2, -b/2 - 50, -safeS1 - transitionLen/2]} text={`X-Off=${offsetX}`} />}
      {Math.abs(offsetY) > 0 && <DimensionLabel position={[offsetX, -b2/2 - 80, -safeS1 - transitionLen/2]} text={`Y-Off=${offsetY}`} />}
      
      <DimensionLabel position={[offsetX, b2/2 + 50, -safeS1 - transitionLen - safeS2/2]} text={`S2=${safeS2}`} />
      
      <DimensionLabel position={[a/2 + 100, 0, -l/2]} text={`L = ${l}`} />
    </group>
  );
};

// --- OFFSET DUCT (Z-Shape) ---
export const OffsetDuct: React.FC<DuctProps> = ({ params }) => {
  const { 
    a, b, l, 
    a2 = a, b2 = b, 
    offsetX = 200, offsetY = 0, 
    straight1 = 180, straight2 = 300, 
    thickness 
  } = params;

  const safeS1 = Math.max(0, straight1);
  const safeS2 = Math.max(0, straight2);
  const transitionLen = Math.max(10, l - safeS1 - safeS2);

  const startGeo = useMemo(() => {
    if (safeS1 <= 0) return null;
    const shape = createHollowRectShape(a, b, thickness);
    return new THREE.ExtrudeGeometry(shape, { depth: safeS1, bevelEnabled: false });
  }, [a, b, thickness, safeS1]);

  const transGeo = useMemo(() => {
    return createLoftGeometry(a2, b2, a, b, transitionLen, -offsetX, -offsetY, thickness);
  }, [a, b, a2, b2, transitionLen, offsetX, offsetY, thickness]);

  const endGeo = useMemo(() => {
    if (safeS2 <= 0) return null;
    const shape = createHollowRectShape(a2, b2, thickness);
    return new THREE.ExtrudeGeometry(shape, { depth: safeS2, bevelEnabled: false });
  }, [a2, b2, thickness, safeS2]);

  return (
    <group>
      {/* Start Straight */}
      {startGeo && (
        <mesh position={[0, 0, 0]} rotation={[0, Math.PI, 0]}>
          <primitive object={startGeo} />
          <SteelMaterial />
        </mesh>
      )}

      {/* Transition */}
      <mesh position={[offsetX, offsetY, -safeS1 - transitionLen/2]}>
        <primitive object={transGeo} />
        <SteelMaterial />
      </mesh>

      {/* End Straight */}
      {endGeo && (
        <mesh position={[offsetX, offsetY, -safeS1 - transitionLen]} rotation={[0, Math.PI, 0]}>
          <primitive object={endGeo} />
          <SteelMaterial />
        </mesh>
      )}

      <DimensionLabel position={[0, b/2 + 50, -safeS1/2]} text={`S1=${safeS1}`} />
      <DimensionLabel position={[offsetX/2, b/2 + 100, -safeS1 - transitionLen/2]} text={`Offset X=${offsetX}`} />
      <DimensionLabel position={[offsetX, b2/2 + 50, -safeS1 - transitionLen - safeS2/2]} text={`S2=${safeS2}`} />
      <DimensionLabel position={[0, 0, 50]} text={`${a}x${b}`} />
      <DimensionLabel position={[offsetX, 0, -l - 50]} text={`${a2}x${b2}`} />
    </group>
  );
};

// --- JUNCTION DUCT (Diverging Junction / Tee) ---
export const JunctionDuct: React.FC<DuctProps> = ({ params }) => {
  const { 
    a, b, l, 
    a2 = a/2, 
    radius = 300, 
    straight1 = 50, // Inlet straight
    straight2 = 50, // Branch straight extension
    thickness 
  } = params;
  
  const safeS1 = Math.max(0, straight1);
  const safeS2 = Math.max(0, straight2);
  
  // Dimensions based on "Example 26" and "Fig 5.9":
  // The Inlet width (a) splits.
  // The Branch (a2) takes off from the LEFT side.
  // The Straight continuation takes the remaining width on the RIGHT side.
  const branchWidth = a2;
  const straightWidth = Math.max(10, a - branchWidth);
  const straightLength = Math.max(10, l - safeS1);

  // 1. Inlet Straight (Full Width a)
  const inletGeo = useMemo(() => {
    if (safeS1 <= 0) return null;
    const shape = createHollowRectShape(a, b, thickness);
    // Extrude depth s1
    return new THREE.ExtrudeGeometry(shape, { depth: safeS1, bevelEnabled: false });
  }, [a, b, thickness, safeS1]);

  // 2. Straight Continuation (Width = a - a2)
  const straightGeo = useMemo(() => {
    const shape = createHollowRectShape(straightWidth, b, thickness);
    return new THREE.ExtrudeGeometry(shape, { depth: straightLength, bevelEnabled: false });
  }, [straightWidth, b, thickness, straightLength]);

  // 3. Branch Bend (Width = a2, Left Turn)
  const branchBendGeo = useMemo(() => {
    // direction -1 indicates a Left Turn
    return createBendGeometry(branchWidth, b, radius, Math.PI/2, thickness, -1);
  }, [branchWidth, b, radius, thickness]);

  // 4. Branch Extension (Width = a2)
  const branchExtGeo = useMemo(() => {
    if (safeS2 <= 0) return null;
    const shape = createHollowRectShape(branchWidth, b, thickness);
    return new THREE.ExtrudeGeometry(shape, { depth: safeS2, bevelEnabled: false });
  }, [branchWidth, b, thickness, safeS2]);

  // Positioning Calculations:
  // Origin (0,0,0) is Inlet Center. Flow is -Z.
  // Inlet occupies x: [-a/2, a/2].
  
  // Straight Part (Flush Right):
  // Right Edge = a/2.
  // Left Edge = a/2 - straightWidth.
  // Center X = (a/2 + (a/2 - straightWidth)) / 2 = a/2 - straightWidth/2.
  const straightCenterX = a/2 - straightWidth/2;

  // Branch Part (Flush Left):
  // Left Edge = -a/2.
  // Right Edge = -a/2 + branchWidth.
  // Center X (at start) = -a/2 + branchWidth/2.
  const branchStartX = -a/2 + branchWidth/2;

  // Branch Extension Position:
  // A 90deg Left Turn (-X) with Inner Radius R and Width W.
  // The "End" of the turn is shifted by -(R + W/2) in X and -(R + W/2) in Z.
  // Relative to the Branch Start position.
  const bendOffsetX = radius + branchWidth/2;
  const bendOffsetZ = radius + branchWidth/2;

  return (
    <group>
      {/* Inlet Straight */}
      {inletGeo && (
        <mesh position={[0, 0, 0]} rotation={[0, Math.PI, 0]}>
          <primitive object={inletGeo} />
          <SteelMaterial />
        </mesh>
      )}

      {/* Straight Continuation */}
      <mesh position={[straightCenterX, 0, -safeS1]} rotation={[0, Math.PI, 0]}>
         <primitive object={straightGeo} />
         <SteelMaterial />
      </mesh>
      
      {/* Branch Bend (Left) */}
      <mesh position={[branchStartX, 0, -safeS1]}>
        <primitive object={branchBendGeo} />
        <SteelMaterial />
      </mesh>
        
      {/* Branch Extension */}
      {branchExtGeo && (
        <mesh 
          // Position at the exit of the bend
          position={[
            branchStartX - bendOffsetX, 
            0, 
            -safeS1 - bendOffsetZ
          ]} 
          // Rotate -90 Y to face -X (Left)
          rotation={[0, -Math.PI/2, 0]} 
        >
          <primitive object={branchExtGeo} /> 
          <SteelMaterial />
        </mesh>
      )}

      {/* Labels */}
      <DimensionLabel position={[0, b/2 + 50, -safeS1/2]} text={`In: ${a}x${b}`} />
      
      <DimensionLabel position={[straightCenterX, b/2 + 50, -l/2 - safeS1/2]} text={`Str: ${straightWidth}`} />
      
      <DimensionLabel 
        position={[
          branchStartX - bendOffsetX - safeS2/2, 
          b/2 + 50, 
          -safeS1 - bendOffsetZ
        ]} 
        text={`Br: ${branchWidth}`} 
      />
    </group>
  );
};

// --- PANTS DUCT (Asymmetric Diverging) ---
export const PantsDuct: React.FC<DuctProps> = ({ params }) => {
  const { 
    a, b, 
    a2 = a/2, 
    radius = 300, radius2 = 300, 
    straight1 = 50, // Inlet
    straight2 = 50, // Right Ext
    straight3 = 50, // Left Ext
    thickness 
  } = params;
  
  const safeS1 = Math.max(0, straight1);
  const safeS2 = Math.max(0, straight2);
  const safeS3 = Math.max(0, straight3);

  const leftWidth = Math.max(10, a - a2);
  const rightWidth = a2;

  // 1. Inlet
  const inletGeo = useMemo(() => {
    if (safeS1 <= 0) return null;
    const shape = createHollowRectShape(a, b, thickness);
    return new THREE.ExtrudeGeometry(shape, { depth: safeS1, bevelEnabled: false });
  }, [a, b, thickness, safeS1]);

  // 2. Left Bend (Curves Left, Width = leftWidth)
  const leftGeo = useMemo(() => {
    const geo = createBendGeometry(leftWidth, b, radius2 || radius, Math.PI/2, thickness, 1);
    geo.scale(-1, 1, 1); // Flip to curve Left
    return geo;
  }, [leftWidth, b, radius, radius2, thickness]);

  // 3. Right Bend (Curves Right, Width = rightWidth)
  const rightGeo = useMemo(() => {
    return createBendGeometry(rightWidth, b, radius, Math.PI/2, thickness, 1);
  }, [rightWidth, b, radius, thickness]);

  // 4. Extensions
  const leftExtGeo = useMemo(() => {
    if (safeS3 <= 0) return null;
    const shape = createHollowRectShape(leftWidth, b, thickness);
    return new THREE.ExtrudeGeometry(shape, { depth: safeS3, bevelEnabled: false });
  }, [leftWidth, b, thickness, safeS3]);

  const rightExtGeo = useMemo(() => {
    if (safeS2 <= 0) return null;
    const shape = createHollowRectShape(rightWidth, b, thickness);
    return new THREE.ExtrudeGeometry(shape, { depth: safeS2, bevelEnabled: false });
  }, [rightWidth, b, thickness, safeS2]);

  const leftX = -a/2 + leftWidth/2;
  const rightX = -a/2 + leftWidth + rightWidth/2;

  return (
    <group>
      {/* Inlet */}
      {inletGeo && (
        <mesh position={[0, 0, 0]} rotation={[0, Math.PI, 0]}>
          <primitive object={inletGeo} />
          <SteelMaterial />
        </mesh>
      )}

      {/* Left Leg */}
      <group position={[leftX, 0, -safeS1]}>
        <mesh>
          <primitive object={leftGeo} />
          <SteelMaterial />
        </mesh>
        {leftExtGeo && (
          <mesh 
            position={[-(radius2 || radius) - leftWidth/2, 0, -(radius2 || radius) - leftWidth/2]} 
            rotation={[0, -Math.PI/2, 0]} // Rotate to face -X (Outwards)
          >
            <primitive object={leftExtGeo} />
            <SteelMaterial />
          </mesh>
        )}
      </group>

      {/* Right Leg */}
      <group position={[rightX, 0, -safeS1]}>
        <mesh>
          <primitive object={rightGeo} />
          <SteelMaterial />
        </mesh>
        {rightExtGeo && (
          <mesh 
            position={[radius + rightWidth/2, 0, -(radius + rightWidth/2)]} 
            rotation={[0, Math.PI/2, 0]} // Rotate to face +X (Outwards)
          >
            <primitive object={rightExtGeo} />
            <SteelMaterial />
          </mesh>
        )}
      </group>

      <DimensionLabel position={[0, b/2+50, -safeS1/2]} text={`In: ${safeS1}`} />
      <DimensionLabel position={[leftX, b/2+50, -safeS1 - radius/2]} text={`L: ${leftWidth}`} />
      <DimensionLabel position={[rightX, b/2+50, -safeS1 - radius/2]} text={`R: ${rightWidth}`} />
    </group>
  );
};
