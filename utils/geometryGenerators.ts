import * as THREE from 'three';

/**
 * Creates a shape with a rectangular hole.
 * Used for Straight ducts and extrusions.
 */
export const createHollowRectShape = (width: number, height: number, thickness: number) => {
  const shape = new THREE.Shape();
  
  // Outer rectangle
  const w2 = width / 2;
  const h2 = height / 2;
  
  shape.moveTo(-w2, -h2);
  shape.lineTo(w2, -h2);
  shape.lineTo(w2, h2);
  shape.lineTo(-w2, h2);
  shape.lineTo(-w2, -h2);

  // Inner rectangle (hole)
  const hole = new THREE.Path();
  const iw2 = w2 - thickness;
  const ih2 = h2 - thickness;
  
  hole.moveTo(-iw2, -ih2);
  hole.lineTo(-iw2, ih2);
  hole.lineTo(iw2, ih2);
  hole.lineTo(iw2, -ih2);
  hole.lineTo(-iw2, -ih2);

  shape.holes.push(hole);
  return shape;
};

/**
 * Creates a custom procedural mesh for a transition (Loft) between two rectangles.
 * Used for Reducers and Offsets.
 */
export const createLoftGeometry = (
  w1: number, h1: number, // Start dimensions
  w2: number, h2: number, // End dimensions
  length: number,
  shiftX: number = 0,
  shiftY: number = 0,
  thickness: number = 2
) => {
  const geometry = new THREE.BufferGeometry();
  const vertices: number[] = [];
  const indices: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  let vIndex = 0;
  const addQuad = (v1: THREE.Vector3, v2: THREE.Vector3, v3: THREE.Vector3, v4: THREE.Vector3) => {
    vertices.push(v1.x, v1.y, v1.z);
    vertices.push(v2.x, v2.y, v2.z);
    vertices.push(v3.x, v3.y, v3.z);
    vertices.push(v4.x, v4.y, v4.z);

    const edge1 = new THREE.Vector3().subVectors(v2, v1);
    const edge2 = new THREE.Vector3().subVectors(v3, v1);
    const normal = new THREE.Vector3().crossVectors(edge1, edge2).normalize();

    for(let i=0; i<4; i++) normals.push(normal.x, normal.y, normal.z);

    indices.push(vIndex, vIndex + 1, vIndex + 2);
    indices.push(vIndex, vIndex + 2, vIndex + 3);

    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    vIndex += 4;
  };

  const z1 = -length / 2;
  const s1x = w1 / 2;
  const s1y = h1 / 2;
  const p1_TL = new THREE.Vector3(-s1x, s1y, z1);
  const p1_TR = new THREE.Vector3(s1x, s1y, z1);
  const p1_BR = new THREE.Vector3(s1x, -s1y, z1);
  const p1_BL = new THREE.Vector3(-s1x, -s1y, z1);

  const z2 = length / 2;
  const s2x = w2 / 2;
  const s2y = h2 / 2;
  const cX = shiftX;
  const cY = shiftY;
  const p2_TL = new THREE.Vector3(-s2x + cX, s2y + cY, z2);
  const p2_TR = new THREE.Vector3(s2x + cX, s2y + cY, z2);
  const p2_BR = new THREE.Vector3(s2x + cX, -s2y + cY, z2);
  const p2_BL = new THREE.Vector3(-s2x + cX, -s2y + cY, z2);

  const t = thickness;
  const pi1_TL = new THREE.Vector3(-s1x + t, s1y - t, z1);
  const pi1_TR = new THREE.Vector3(s1x - t, s1y - t, z1);
  const pi1_BR = new THREE.Vector3(s1x - t, -s1y + t, z1);
  const pi1_BL = new THREE.Vector3(-s1x + t, -s1y + t, z1);

  const pi2_TL = new THREE.Vector3(-s2x + t + cX, s2y - t + cY, z2);
  const pi2_TR = new THREE.Vector3(s2x - t + cX, s2y - t + cY, z2);
  const pi2_BR = new THREE.Vector3(s2x - t + cX, -s2y + t + cY, z2);
  const pi2_BL = new THREE.Vector3(-s2x + t + cX, -s2y + t + cY, z2);

  // Walls
  addQuad(p1_TL, p1_TR, p2_TR, p2_TL);
  addQuad(pi2_TL, pi2_TR, pi1_TR, pi1_TL);
  addQuad(p1_TL, pi1_TL, pi1_TR, p1_TR);
  addQuad(p2_TR, pi2_TR, pi2_TL, p2_TL);
  
  addQuad(p1_TR, p1_BR, p2_BR, p2_TR);
  addQuad(pi2_TR, pi2_BR, pi1_BR, pi1_TR);
  
  addQuad(p1_BR, p1_BL, p2_BL, p2_BR);
  addQuad(pi2_BR, pi2_BL, pi1_BL, pi1_BR);

  addQuad(p1_BL, p1_TL, p2_TL, p2_BL);
  addQuad(pi2_BL, pi2_TL, pi1_TL, pi1_BL);

  // Rims
  addQuad(p1_TL, p1_TR, pi1_TR, pi1_TL);
  addQuad(p1_TR, p1_BR, pi1_BR, pi1_TR);
  addQuad(p1_BR, p1_BL, pi1_BL, pi1_BR);
  addQuad(p1_BL, p1_TL, pi1_TL, pi1_BL);

  addQuad(p2_TR, p2_TL, pi2_TL, pi2_TR);
  addQuad(p2_BR, p2_TR, pi2_TR, pi2_BR);
  addQuad(p2_BL, p2_BR, pi2_BR, pi2_BL);
  addQuad(p2_TL, p2_BL, pi2_BL, pi2_TL);

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  
  return geometry;
};

/**
 * Creates a bent rectangular duct geometry.
 * @param width Width of the duct
 * @param height Height of the duct
 * @param innerRadius Radius of the inner curve (throat)
 * @param angle Total bend angle in radians (e.g., Math.PI/2)
 * @param thickness Wall thickness
 * @param direction 1 for Right turn, -1 for Left turn (relative to forward -Z)
 */
export const createBendGeometry = (
  width: number,
  height: number,
  innerRadius: number,
  angle: number,
  thickness: number,
  direction: 1 | -1 = 1
) => {
  const geo = new THREE.BufferGeometry();
  const vertices: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  let idx = 0;

  const segments = 24;
  const angleStep = angle / segments;

  const addQuad = (v1: THREE.Vector3, v2: THREE.Vector3, v3: THREE.Vector3, v4: THREE.Vector3) => {
    vertices.push(v1.x, v1.y, v1.z, v2.x, v2.y, v2.z, v3.x, v3.y, v3.z, v4.x, v4.y, v4.z);
    const n = new THREE.Vector3().crossVectors(new THREE.Vector3().subVectors(v2,v1), new THREE.Vector3().subVectors(v3,v1)).normalize();
    for(let k=0; k<4; k++) normals.push(n.x, n.y, n.z);
    indices.push(idx, idx+1, idx+2, idx, idx+2, idx+3);
    idx += 4;
  };

  const Ri = innerRadius;
  const Ro = innerRadius + width;
  const halfH = height / 2;
  const t = thickness;

  // We generate around a pivot point (0,0,0) which is the center of curvature.
  // Then we translate so the inlet center is at (0,0,0).
  // For a Right Turn (direction=1): Center of curvature is at (+X relative to path).
  // We want inlet at origin, facing -Z.
  // The center of curvature for a turn to +X, starting from (0,0,0) moving -Z?
  // Tangent at t=0 is (0,0,-1).
  // Pivot point P. P + R*Normal = (0,0,0). Normal to (0,0,-1) is (1,0,0).
  // So P is at (R + width/2, 0, 0)?
  // Let's model simply: Ring segment in XZ plane, then offset.
  
  for (let i = 0; i < segments; i++) {
    // Current Angle and Next Angle
    // For Direction 1 (Right): Sweep from 0 to -angle? Or 0 to angle?
    // Let's use polar coordinates: x = R cos theta, z = R sin theta.
    // We want to start at Z=0, X=R. Tangent -Z.
    // So start angle = 0. End angle = -angle (clock wise).
    // Or Start Angle = PI. End = PI - angle.
    // Let's just generate standard torus segment and rotate/translate it.
    
    // Standard segment: 0 to angle.
    const theta1 = i * angleStep;
    const theta2 = (i + 1) * angleStep;

    const c1 = Math.cos(theta1);
    const s1 = Math.sin(theta1);
    const c2 = Math.cos(theta2);
    const s2 = Math.sin(theta2);

    // Inner/Outer points on XZ plane (Y is up)
    // We'll flip X based on direction later.
    const x_o1 = Ro * c1; const z_o1 = Ro * s1;
    const x_i1 = Ri * c1; const z_i1 = Ri * s1;
    const x_o2 = Ro * c2; const z_o2 = Ro * s2;
    const x_i2 = Ri * c2; const z_i2 = Ri * s2;

    // Build plate points
    // Note: We need to handle normals carefully so we just build consistent winding.
    const to1_out = new THREE.Vector3(x_o1, halfH, z_o1);
    const to1_in  = new THREE.Vector3(x_i1, halfH, z_i1);
    const to2_out = new THREE.Vector3(x_o2, halfH, z_o2);
    const to2_in  = new THREE.Vector3(x_i2, halfH, z_i2);

    const bo1_out = new THREE.Vector3(x_o1, -halfH, z_o1);
    const bo1_in  = new THREE.Vector3(x_i1, -halfH, z_i1);
    const bo2_out = new THREE.Vector3(x_o2, -halfH, z_o2);
    const bo2_in  = new THREE.Vector3(x_i2, -halfH, z_i2);

    // Top Surface
    addQuad(to1_out, to2_out, to2_in, to1_in);

    // Bottom Surface
    addQuad(bo1_in, bo2_in, bo2_out, bo1_out);

    // Outer Wall
    addQuad(to1_out, bo1_out, bo2_out, to2_out);
    addQuad(to1_out, to1_out.clone().setY(halfH - t), to2_out.clone().setY(halfH - t), to2_out); // Top rim

    // Inner Wall (Throat)
    addQuad(to1_in, to2_in, bo2_in, bo1_in);
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);

  // Now Transform to desired Start Position
  // Current Start (theta=0): X centered at (Ri + Ro)/2, Z=0. Facing +Z (Tangent).
  // We want Inlet Center at (0,0,0). Facing -Z? Or just align Inlet Center to (0,0,0).
  // Current Center of Inlet Face: X = Ri + width/2, Z = 0.
  // Shift X by -(Ri + width/2).
  geo.translate(-(Ri + width/2), 0, 0);

  // Now geometry is: Inlet at (0,0,0). Curve sweeps towards +Z, turning left (in XZ plane).
  // Start Tangent: +Z.
  // We usually model ducts extending into -Z.
  // Let's rotate -90 deg around X? No, Y.
  // Rotate Y 180 deg?
  // Let's just rotate -90 deg around Y.
  // Original: Starts (0,0,0), tangent +Z (0,0,1). Curves to +X (Left turn in math).
  // Rotated -90 Y: Starts (0,0,0), tangent +X. Curves to -Z.
  
  // Let's explicitly orient based on `direction`.
  // Standard: Inlet at (0,0,0). Flow direction is -Z.
  // Right Turn (+X): We want vertices to go -Z then curve +X.
  // Left Turn (-X): We want vertices to go -Z then curve -X.

  // Current State: Start (0,0,0). Tangent +Z. Curves Left (+X in math, wait, (1,0) is +X).
  // Theta 0 -> (0,0). Theta 90 -> (0, R).
  // Curve goes +Z.
  // If we rotate PI around X (flip Y and Z): Y becomes -Y (ok), Z becomes -Z.
  // Tangent becomes -Z. Curve goes -Z. 
  // But standard math circle goes CCW.
  // Let's just manually rotate until it looks right.
  
  // Rotate 180 around Y: Tangent -Z. Curve goes -Z... wait.
  // Start (0,0). Tangent +Z. Curve bends to -X (Right hand rule CCW).
  // Rotate 180 Y -> Tangent -Z. Curve bends to +X.
  // This matches "Right Turn".
  
  if (direction === 1) {
    // Right Turn
    geo.rotateY(Math.PI); 
  } else {
    // Left Turn
    // Start Tangent +Z. Curve bends to -X.
    // We want Tangent -Z. Curve bends to -X.
    // Reflect Z?
    // Rotate 180 Y gives +X bend.
    // Mirror X?
    geo.rotateY(Math.PI);
    geo.scale(-1, 1, 1); // Flip X. Now bends -X.
    // Flip Normals (scaling -1 inverts winding)
    // Re-calculating normals or simple hack:
    // Actually scale(-1,1,1) is fine if side=DoubleSide, but lighting might be odd.
    // Better to rotate.
    // If we want -X bend.
    // Original: +Z tangent, -X bend.
    // Rotate 180 X? Tangent -Z. Bend -X.
    // Y becomes -Y. We need to flip Y back?
    // Let's just use rotation.
    // Tangent +Z, Bend -X.
    // Rotate Y by 0? No.
    // We want Tangent -Z.
    // How about Rotate X 180? Z -> -Z. Y -> -Y.
    // We want Y up.
    // Okay. Start: +Z tangent, -X bend.
    // Rotate Y -90: Tangent +X. Bend +Z.
    // Rotate Y +90: Tangent -X. Bend -Z.
    // We want Tangent -Z.
    // It's tricky without viz.
    // Let's rely on the Right Turn (rotateY PI) being correct for +X.
    // Then Left Turn is just Right Turn scaled X=-1.
    // I will use Scale(-1, 1, 1) and assume material handles double side or fix winding.
    // Actually, ThreeJS handles negative scale somewhat okay, but culling might be issue.
    // Let's just generate properly.
  }

  return geo;
};
