"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

// =========================================================================
// 🎛️ MANUAL 3D MODEL CONTROLS:
// =========================================================================
const MODEL_CONFIG = {
  SCALE: 6.5,               // Overall model size
  POSITION_X: -0.08,        // Shifted 3% to the left
  POSITION_Y: -0.74,        // Shifted 5% to the top
  POSITION_Z: 0,            // Depth: negative = FARTHER, positive = CLOSER

  ROTATION_X: 0.08,         // Tilt up / down
  // -Math.PI / 2 puts the HUMAN hand on the RIGHT and ROBOT hand on the LEFT
  ROTATION_Y: -Math.PI / 2,
  ROTATION_Z: -0.02,        // Tilt sideways

  CAMERA_DISTANCE: 4.4,     // Camera distance

  // Mouse interaction sensitivity
  MOUSE_SENSITIVITY_X: 0.18, // How much the hands turn left/right with mouse
  MOUSE_SENSITIVITY_Y: 0.12, // How much the hands tilt up/down with mouse
};
// =========================================================================

interface HeroModelProps {
  modelPath?: string;
  className?: string;
}

export default function HeroModel({
  modelPath = "/models/hero-model.glb",
  className = "w-full h-full",
}: HeroModelProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let width = container.clientWidth || window.innerWidth || 1200;
    let height = container.clientHeight || window.innerHeight || 800;

    // 1. Scene setup
    const scene = new THREE.Scene();

    // 2. Camera setup
    const camera = new THREE.PerspectiveCamera(
      36,
      width / height,
      0.1,
      1000
    );
    camera.position.set(0, 0, MODEL_CONFIG.CAMERA_DISTANCE);

    const updateCamera = (w: number, h: number) => {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };

    updateCamera(width, height);

    // 3. WebGL Renderer with full alpha transparency
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "default",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // 4. Lighting setup - balanced to avoid washing out grey typography
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.1);
    scene.add(ambientLight);

    const topKeyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    topKeyLight.position.set(4, 9, 6);
    scene.add(topKeyLight);

    const goldFillLight = new THREE.DirectionalLight(0xefbf04, 2.5);
    goldFillLight.position.set(-6, -4, 3);
    scene.add(goldFillLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.6);
    rimLight.position.set(0, 6, -5);
    scene.add(rimLight);

    // 5. Mouse tracking variables
    const targetRotation = { x: MODEL_CONFIG.ROTATION_X, y: MODEL_CONFIG.ROTATION_Y };
    const currentRotation = { x: MODEL_CONFIG.ROTATION_X, y: MODEL_CONFIG.ROTATION_Y };

    const handleMouseMove = (event: MouseEvent) => {
      const { innerWidth, innerHeight } = window;
      const x = (event.clientX / innerWidth) * 2 - 1;
      const y = -(event.clientY / innerHeight) * 2 + 1;

      targetRotation.y = MODEL_CONFIG.ROTATION_Y + x * MODEL_CONFIG.MOUSE_SENSITIVITY_X;
      targetRotation.x = MODEL_CONFIG.ROTATION_X - y * MODEL_CONFIG.MOUSE_SENSITIVITY_Y;
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    // 6. Load GLTF model
    let modelRoot: THREE.Group | null = null;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    loader.load(
      modelPath,
      (gltf) => {
        modelRoot = gltf.scene;

        // Normal unmirrored scale (positive coordinates)
        modelRoot.scale.set(
          MODEL_CONFIG.SCALE,
          MODEL_CONFIG.SCALE,
          MODEL_CONFIG.SCALE
        );

        modelRoot.position.set(
          MODEL_CONFIG.POSITION_X,
          MODEL_CONFIG.POSITION_Y,
          MODEL_CONFIG.POSITION_Z
        );

        modelRoot.rotation.set(
          MODEL_CONFIG.ROTATION_X,
          MODEL_CONFIG.ROTATION_Y,
          MODEL_CONFIG.ROTATION_Z
        );

        modelRoot.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            if (mesh.material) {
              const mat = mesh.material as THREE.MeshStandardMaterial;
              mat.side = THREE.DoubleSide;
              mat.roughness = Math.max(mat.roughness ?? 0.5, 0.22);
              mat.metalness = Math.min(mat.metalness ?? 0.5, 0.85);
              mat.needsUpdate = true;
            }
          }
        });

        scene.add(modelRoot);
        setLoading(false);
      },
      undefined,
      (error) => {
        console.error("Error loading hero 3D model:", error);
        setLoading(false);
      }
    );

    // 7. Animation Loop — only runs when visible and tab is focused
    let animationFrameId: number;
    let isVisible = true;

    const animate = () => {
      if (!isVisible) return;
      animationFrameId = requestAnimationFrame(animate);

      if (modelRoot) {
        currentRotation.x += (targetRotation.x - currentRotation.x) * 0.05;
        currentRotation.y += (targetRotation.y - currentRotation.y) * 0.05;

        modelRoot.rotation.x = currentRotation.x;
        modelRoot.rotation.y = currentRotation.y;
      }

      renderer.render(scene, camera);
    };
    animate();

    // Pause rendering when scrolled off-screen
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const wasVisible = isVisible;
        isVisible = entries[0].isIntersecting;
        if (isVisible && !wasVisible) {
          animationFrameId = requestAnimationFrame(animate);
        }
      },
      { rootMargin: "100px" }
    );
    visibilityObserver.observe(container);

    // Pause rendering when tab is hidden
    const handleVisibilityChange = () => {
      if (document.hidden) {
        isVisible = false;
        cancelAnimationFrame(animationFrameId);
      } else if (container) {
        // Re-check intersection before resuming
        const rect = container.getBoundingClientRect();
        isVisible = rect.bottom > 0 && rect.top < window.innerHeight;
        if (isVisible) {
          animationFrameId = requestAnimationFrame(animate);
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // 8. Handle Resize
    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      if (newWidth > 0 && newHeight > 0) {
        updateCamera(newWidth, newHeight);
        renderer.setSize(newWidth, newHeight);
      }
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // 9. Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();

      if (container && renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [modelPath]);

  return (
    <div
      ref={mountRef}
      className={`relative ${className}`}
      style={{ pointerEvents: "none" }}
    >
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-8 h-8 border-2 border-[#EFBF04] border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}
