import React, { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type CubeRendererHandle = {
  enqueueMove: (move: string) => void;
  reset: () => void;
  applyScramble: (moves: string[]) => void;
  resetView: () => void;
};

type Cubie = {
  mesh: THREE.Mesh;
  coord: { x: number; y: number; z: number };
};

const FACE_COLORS = {
  U: 0xffffff,
  D: 0xffd500,
  F: 0x00a651,
  B: 0x0057b7,
  R: 0xff3b30,
  L: 0xff9500
};

const CUBIE_SIZE = 0.9;
const SPACING = 1;

const createCubieMaterials = (coord: { x: number; y: number; z: number }) => {
  const dark = 0x101010;
  const { x, y, z } = coord;
  return [
    new THREE.MeshStandardMaterial({ color: x === 1 ? FACE_COLORS.R : dark }), // +x
    new THREE.MeshStandardMaterial({ color: x === -1 ? FACE_COLORS.L : dark }), // -x
    new THREE.MeshStandardMaterial({ color: y === 1 ? FACE_COLORS.U : dark }), // +y
    new THREE.MeshStandardMaterial({ color: y === -1 ? FACE_COLORS.D : dark }), // -y
    new THREE.MeshStandardMaterial({ color: z === 1 ? FACE_COLORS.F : dark }), // +z
    new THREE.MeshStandardMaterial({ color: z === -1 ? FACE_COLORS.B : dark }) // -z
  ];
};

const parseMove = (move: string) => {
  const face = move[0] as "U" | "D" | "R" | "L" | "F" | "B";
  const modifier = move.slice(1);
  const turns = modifier.includes("2") ? 2 : 1;
  const prime = modifier.includes("'");
  return { face, turns, prime };
};

const getRotation = (face: string, turns: number, prime: boolean) => {
  let axis: "x" | "y" | "z" = "x";
  let layer = 0;
  let direction = 1;
  switch (face) {
    case "R":
      axis = "x";
      layer = 1;
      direction = -1;
      break;
    case "L":
      axis = "x";
      layer = -1;
      direction = 1;
      break;
    case "U":
      axis = "y";
      layer = 1;
      direction = -1;
      break;
    case "D":
      axis = "y";
      layer = -1;
      direction = 1;
      break;
    case "F":
      axis = "z";
      layer = 1;
      direction = -1;
      break;
    case "B":
      axis = "z";
      layer = -1;
      direction = 1;
      break;
    default:
      break;
  }
  const sign = prime ? -1 : 1;
  const angle = THREE.MathUtils.degToRad(90 * turns * direction * sign);
  return { axis, layer, angle };
};

export const CubeRenderer = forwardRef<CubeRendererHandle>((_, ref) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cubiesRef = useRef<Cubie[]>([]);
  const moveQueueRef = useRef<string[]>([]);
  const activeMoveRef = useRef<{
    group: THREE.Group;
    cubies: Cubie[];
    axis: THREE.Vector3;
    angle: number;
    start: number;
    duration: number;
  } | null>(null);

  const buildCube = () => {
    const scene = sceneRef.current;
    if (!scene) {
      return;
    }
    cubiesRef.current.forEach((cubie) => scene.remove(cubie.mesh));
    cubiesRef.current = [];

    for (let x = -1; x <= 1; x += 1) {
      for (let y = -1; y <= 1; y += 1) {
        for (let z = -1; z <= 1; z += 1) {
          const geometry = new THREE.BoxGeometry(CUBIE_SIZE, CUBIE_SIZE, CUBIE_SIZE);
          const materials = createCubieMaterials({ x, y, z });
          const mesh = new THREE.Mesh(geometry, materials);
          mesh.position.set(x * SPACING, y * SPACING, z * SPACING);
          scene.add(mesh);
          cubiesRef.current.push({ mesh, coord: { x, y, z } });
        }
      }
    }
  };

  const animate = (time: number) => {
    if (!sceneRef.current || !cameraRef.current || !rendererRef.current) {
      return;
    }
    const active = activeMoveRef.current;
    if (!active && moveQueueRef.current.length > 0) {
      const nextMove = moveQueueRef.current.shift();
      if (nextMove) {
        const { face, turns, prime } = parseMove(nextMove);
        const { axis, layer, angle } = getRotation(face, turns, prime);
        const axisVector =
          axis === "x" ? new THREE.Vector3(1, 0, 0) : axis === "y" ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
        const group = new THREE.Group();
        sceneRef.current.add(group);
        const cubies = cubiesRef.current.filter((cubie) => cubie.coord[axis] === layer);
        cubies.forEach((cubie) => {
          group.add(cubie.mesh);
        });
        activeMoveRef.current = {
          group,
          cubies,
          axis: axisVector,
          angle,
          start: time,
          duration: 220
        };
      }
    }

    if (activeMoveRef.current) {
      const { group, cubies, axis, angle, start, duration } = activeMoveRef.current;
      const progress = Math.min((time - start) / duration, 1);
      group.setRotationFromAxisAngle(axis, angle * progress);
      if (progress >= 1) {
        const rotation = new THREE.Matrix4().makeRotationAxis(axis, angle);
        cubies.forEach((cubie) => {
          cubie.mesh.applyMatrix4(rotation);
          cubie.mesh.position.applyMatrix4(rotation);
          cubie.coord = {
            x: Math.round(cubie.mesh.position.x / SPACING),
            y: Math.round(cubie.mesh.position.y / SPACING),
            z: Math.round(cubie.mesh.position.z / SPACING)
          };
          sceneRef.current?.add(cubie.mesh);
        });
        sceneRef.current?.remove(group);
        activeMoveRef.current = null;
      }
    }

    controlsRef.current?.update();
    rendererRef.current.render(sceneRef.current, cameraRef.current);
    requestAnimationFrame(animate);
  };

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f14);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(5, 4, 6);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controlsRef.current = controls;

    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    const directional = new THREE.DirectionalLight(0xffffff, 0.6);
    directional.position.set(6, 8, 6);
    scene.add(ambient, directional);

    buildCube();
    requestAnimationFrame(animate);

    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) {
        return;
      }
      const nextWidth = containerRef.current.clientWidth;
      const nextHeight = containerRef.current.clientHeight;
      cameraRef.current.aspect = nextWidth / nextHeight;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(nextWidth, nextHeight);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      containerRef.current?.removeChild(renderer.domElement);
    };
  }, []);

  useImperativeHandle(ref, () => ({
    enqueueMove: (move: string) => {
      moveQueueRef.current.push(move);
    },
    reset: () => {
      buildCube();
    },
    applyScramble: (moves: string[]) => {
      moves.forEach((move) => moveQueueRef.current.push(move));
    },
    resetView: () => {
      if (cameraRef.current && controlsRef.current) {
        cameraRef.current.position.set(5, 4, 6);
        controlsRef.current.target.set(0, 0, 0);
        controlsRef.current.update();
      }
    }
  }));

  return <div className="cube-canvas" ref={containerRef} />;
});

CubeRenderer.displayName = "CubeRenderer";
