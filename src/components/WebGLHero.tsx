"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { gsap } from "gsap";

export default function WebGLHero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Detectar si es dispositivo móvil para simplificar/desactivar WebGL
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      return mobile;
    };
    
    const mobileDevice = checkMobile();
    window.addEventListener("resize", checkMobile);

    if (mobileDevice) {
      setIsLoaded(true);
      return () => window.removeEventListener("resize", checkMobile);
    }

    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    // --- Configuración Básica de Three.js ---
    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();
    
    // Cámara ortográfica para plano a pantalla completa
    const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 1, 1000);
    camera.position.z = 1;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);

    // --- Carga de Texturas ---
    const textureLoader = new THREE.TextureLoader();
    let texturesLoadedCount = 0;
    const checkAllLoaded = () => {
      texturesLoadedCount++;
      if (texturesLoadedCount === 3) {
        setIsLoaded(true);
      }
    };

    const texture1 = textureLoader.load("/trabajos/unas-5.jpeg", checkAllLoaded);
    const texture2 = textureLoader.load("/trabajos/unas-6.jpeg", checkAllLoaded);
    const displacement = textureLoader.load("/displacement.png", checkAllLoaded);

    // Configuración para repetición y filtrado óptimo de texturas
    texture1.minFilter = THREE.LinearFilter;
    texture2.minFilter = THREE.LinearFilter;
    displacement.wrapS = THREE.RepeatWrapping;
    displacement.wrapT = THREE.RepeatWrapping;
    displacement.minFilter = THREE.LinearFilter;

    // --- Shaders y Material ---
    const vertexShader = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;

    const fragmentShader = `
      varying vec2 vUv;
      uniform sampler2D u_texture1;
      uniform sampler2D u_texture2;
      uniform sampler2D u_displacement;
      
      uniform float u_dispFactor;
      uniform float u_intensity;
      uniform vec2 u_mouse;
      uniform float u_time;
      uniform float u_hoverStrength;
      uniform vec2 u_resolution;
      uniform vec2 u_imageResolution;
      
      vec2 getCoverUv(vec2 uv, vec2 resolution, vec2 imageResolution) {
        float screenAspect = resolution.x / resolution.y;
        float imageAspect = imageResolution.x / imageResolution.y;
        vec2 newUv = uv;
        if (screenAspect > imageAspect) {
          float scale = screenAspect / imageAspect;
          newUv.y = (uv.y - 0.5) / scale + 0.5;
        } else {
          float scale = imageAspect / screenAspect;
          newUv.x = (uv.x - 0.5) / scale + 0.5;
        }
        return newUv;
      }
      
      void main() {
        // Adaptar UVs a modo 'cover' similar a CSS background-size
        vec2 uv = getCoverUv(vUv, u_resolution, u_imageResolution);
        
        // 1. Movimiento orgánico líquido continuo mediante desplazamiento
        vec4 dispTex = texture2D(u_displacement, uv + vec2(u_time * 0.015, u_time * 0.008));
        
        // 2. Distorsión local por posición del mouse
        float dist = distance(uv, u_mouse);
        float ripple = smoothstep(0.35, 0.0, dist) * u_hoverStrength;
        
        // Calcular la distorsión combinando la transición y la onda del cursor
        vec2 distortion = dispTex.rg * u_intensity * (u_dispFactor * 0.7 + ripple * 1.2);
        
        // Modificar coordenadas de texturas
        vec2 uv1 = uv + distortion * u_dispFactor;
        vec2 uv2 = uv - distortion * (1.0 - u_dispFactor);
        
        vec4 tex1 = texture2D(u_texture1, uv1);
        vec4 tex2 = texture2D(u_texture2, uv2);
        
        // Mezclar las texturas según el factor de transición
        vec4 finalColor = mix(tex1, tex2, u_dispFactor);
        
        gl_FragColor = finalColor;
      }
    `;

    const uniforms = {
      u_texture1: { value: texture1 },
      u_texture2: { value: texture2 },
      u_displacement: { value: displacement },
      u_dispFactor: { value: 0.0 },
      u_intensity: { value: 0.25 },
      u_mouse: { value: new THREE.Vector2(0.5, 0.5) },
      u_time: { value: 0.0 },
      u_hoverStrength: { value: 0.0 },
      u_resolution: { value: new THREE.Vector2(width, height) },
      u_imageResolution: { value: new THREE.Vector2(1000, 1000) }, // Supone texturas cuadradas
    };

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
    });

    const geometry = new THREE.PlaneGeometry(1, 1);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    // --- Variables de Interacción ---
    const mouse = new THREE.Vector2(0.5, 0.5);
    const targetMouse = new THREE.Vector2(0.5, 0.5);
    let isMouseIn = false;
    let idleTimer: NodeJS.Timeout;

    // --- Manejadores de Eventos ---
    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      // Mapear coordenadas a [0, 1] compatibles con UVs de Three.js (0,0 es abajo a la izquierda, 1,1 arriba a la derecha)
      const x = (e.clientX - rect.left) / rect.width;
      const y = 1.0 - (e.clientY - rect.top) / rect.height;
      
      targetMouse.set(x, y);

      if (!isMouseIn) {
        isMouseIn = true;
        gsap.to(uniforms.u_hoverStrength, { value: 0.4, duration: 0.5, ease: "power2.out" });
      }

      // Animación suave de la mezcla según posición X (desplazando izquierda-derecha)
      // Mapeamos el eje X directamente al factor de transición entre imágenes
      gsap.to(uniforms.u_dispFactor, {
        value: x,
        duration: 1.5,
        ease: "power2.out",
        overwrite: "auto",
      });

      // Resetear timer de inactividad
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        gsap.to(uniforms.u_hoverStrength, { value: 0.0, duration: 1.2, ease: "power2.out" });
      }, 300);
    };

    const handleMouseEnter = () => {
      isMouseIn = true;
      gsap.to(uniforms.u_hoverStrength, { value: 0.4, duration: 0.5, ease: "power2.out" });
    };

    const handleMouseLeave = () => {
      isMouseIn = false;
      clearTimeout(idleTimer);
      // Retornar la transición suavemente al centro (0.5) al salir
      gsap.to(uniforms.u_dispFactor, { value: 0.5, duration: 2.0, ease: "power2.out", overwrite: "auto" });
      gsap.to(uniforms.u_hoverStrength, { value: 0.0, duration: 1.5, ease: "power2.out" });
    };

    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mouseenter", handleMouseEnter);
    container.addEventListener("mouseleave", handleMouseLeave);

    // Control de Resize
    const handleResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      renderer.setSize(w, h);
      uniforms.u_resolution.value.set(w, h);
    };
    window.addEventListener("resize", handleResize);

    // --- Loop de Animación ---
    const clock = new THREE.Clock();
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      // Incrementar tiempo para el oleaje
      uniforms.u_time.value = clock.getElapsedTime();

      // Suavizar movimiento del ratón para el shader
      mouse.x += (targetMouse.x - mouse.x) * 0.08;
      mouse.y += (targetMouse.y - mouse.y) * 0.08;
      uniforms.u_mouse.value.copy(mouse);

      renderer.render(scene, camera);
    };

    animate();

    // Limpieza
    return () => {
      window.removeEventListener("resize", checkMobile);
      window.removeEventListener("resize", handleResize);
      if (container) {
        container.removeEventListener("mousemove", handleMouseMove);
        container.removeEventListener("mouseenter", handleMouseEnter);
        container.removeEventListener("mouseleave", handleMouseLeave);
      }
      cancelAnimationFrame(animationFrameId);
      clearTimeout(idleTimer);
      
      // Liberar recursos
      geometry.dispose();
      material.dispose();
      texture1.dispose();
      texture2.dispose();
      displacement.dispose();
      renderer.dispose();
    };
  }, []);

  if (isMobile) {
    return (
      <div className="absolute inset-0 w-full h-full bg-[#1C1B19]">
        {/* En móvil mostramos una transición o imagen estática premium para asegurar 60fps */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-65 transition-opacity duration-1000"
          style={{ backgroundImage: "url('/trabajos/unas-5.jpeg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#F9F6F0] via-transparent to-[#F9F6F0]/20 pointer-events-none" />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="absolute inset-0 w-full h-full bg-[#1C1B19] overflow-hidden select-none">
      {/* Canvas de renderizado WebGL */}
      <canvas
        ref={canvasRef}
        className={`w-full h-full transition-opacity duration-1000 ease-out ${
          isLoaded ? "opacity-75" : "opacity-0"
        }`}
      />
      {/* Overlay para suavizar los bordes e integrar el canvas al fondo crema del sitio */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#F9F6F0]/30 via-transparent to-[#F9F6F0] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#F9F6F0]/20 via-transparent to-[#F9F6F0]/20 pointer-events-none" />
      
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#F9F6F0] transition-opacity duration-500">
          <div className="flex flex-col items-center gap-3">
            <span className="font-serif italic text-2xl tracking-widest text-[#C5A880] animate-pulse">MANICURA & MIRADA</span>
            <div className="w-16 h-[1px] bg-[#C5A880]/30 overflow-hidden">
              <div className="w-8 h-full bg-[#C5A880] animate-[loading_1.5s_infinite_linear]" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
