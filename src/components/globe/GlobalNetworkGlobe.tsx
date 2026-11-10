import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { supabase } from '@/lib/supabase';

interface GlobalNetworkGlobeProps {
  className?: string;
  height?: number;
}

interface HubCity {
  name: string;
  region: string;
  lat: number;
  lon: number;
  isPrimary?: boolean;
  alumniCount: number;
}

const CANONICAL_HUBS: HubCity[] = [
  { name: 'JKLU Jaipur', region: 'Main Campus', lat: 26.9124, lon: 75.7873, isPrimary: true, alumniCount: 19 },
  { name: 'Bengaluru', region: 'India Tech Hub', lat: 12.9716, lon: 77.5946, alumniCount: 8 },
  { name: 'Delhi NCR', region: 'National Capital', lat: 28.6139, lon: 77.2090, alumniCount: 6 },
  { name: 'Hyderabad', region: 'Cyberabad Hub', lat: 17.3850, lon: 78.4867, alumniCount: 5 },
  { name: 'Pune', region: 'Maharashtra Hub', lat: 18.5204, lon: 73.8567, alumniCount: 4 },
  { name: 'Toronto', region: 'North America', lat: 43.6532, lon: -79.3832, alumniCount: 3 },
  { name: 'Singapore', region: 'Southeast Asia', lat: 1.3521, lon: 103.8198, alumniCount: 2 },
];

/**
 * GlobalNetworkGlobe — Light Theme 3D Earth Network Visualization
 *
 * Implements the aesthetic requirements:
 * - Crisp white space / transparent canvas composition
 * - Elegant soft light-blue landmasses (#60A5FA / #7DD3FC)
 * - Clean soft white ocean base
 * - Warm orange concentric target markers with animated ripple/pulse (#FF6600 / #D94E28)
 * - Subtle dashed network paths with computeLineDistances
 * - Data-driven chapter hubs based on verified JKLU alumni locations (Jaipur, Bengaluru, Delhi, Hyderabad, Pune, Toronto, Singapore)
 * - Touch, mouse drag damping, and prefers-reduced-motion support
 * - Complete WebGL disposal and graceful fallback
 */
// City-level coordinate lookup dictionary supporting dynamic Alumni locations
const CITY_COORDINATES: Record<string, { lat: number; lon: number; region: string }> = {
  'jaipur': { lat: 26.9124, lon: 75.7873, region: 'Main Campus' },
  'bengaluru': { lat: 12.9716, lon: 77.5946, region: 'India Tech Hub' },
  'bangalore': { lat: 12.9716, lon: 77.5946, region: 'India Tech Hub' },
  'delhi': { lat: 28.6139, lon: 77.2090, region: 'National Capital' },
  'delhi ncr': { lat: 28.6139, lon: 77.2090, region: 'National Capital' },
  'hyderabad': { lat: 17.3850, lon: 78.4867, region: 'Cyberabad Hub' },
  'pune': { lat: 18.5204, lon: 73.8567, region: 'Maharashtra Hub' },
  'toronto': { lat: 43.6532, lon: -79.3832, region: 'North America' },
  'singapore': { lat: 1.3521, lon: 103.8198, region: 'Southeast Asia' },
  'mumbai': { lat: 19.0760, lon: 72.8777, region: 'Financial Capital' },
  'chennai': { lat: 13.0827, lon: 80.2707, region: 'South India Hub' },
  'kolkata': { lat: 22.5726, lon: 88.3639, region: 'East India Hub' },
  'san francisco': { lat: 37.7749, lon: -122.4194, region: 'Silicon Valley' },
  'seattle': { lat: 47.6062, lon: -122.3321, region: 'Pacific Northwest' },
  'new york': { lat: 40.7128, lon: -74.0060, region: 'East Coast US' },
  'london': { lat: 51.5074, lon: -0.1278, region: 'United Kingdom' },
  'berlin': { lat: 52.5200, lon: 13.4050, region: 'Europe' },
  'sydney': { lat: -33.8688, lon: 151.2093, region: 'Australia' },
  'tokyo': { lat: 35.6762, lon: 139.6503, region: 'Japan' },
  'dubai': { lat: 25.2048, lon: 55.2708, region: 'Middle East' },
};

export const GlobalNetworkGlobe: React.FC<GlobalNetworkGlobeProps> = ({ className, height }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglError, setWebglError] = useState(false);
  const [hubs, setHubs] = useState<HubCity[]>(CANONICAL_HUBS);

  // Fetch dynamic location distribution from hosted Supabase
  const fetchDistribution = useCallback(async () => {
    try {
      const { data, error } = await (supabase.rpc as any)('get_network_city_distribution');
      if (!error && Array.isArray(data) && data.length > 0) {
        setHubs(() => {
          const updated = [...CANONICAL_HUBS];
          data.forEach((item: { city_name: string; alumni_count: number }) => {
            if (!item.city_name) return;
            const normName = item.city_name.toLowerCase().trim();
            const foundIdx = updated.findIndex(
              (h) => h.name.toLowerCase().includes(normName) || normName.includes(h.name.toLowerCase())
            );
            if (foundIdx >= 0) {
              updated[foundIdx] = {
                ...updated[foundIdx],
                alumniCount: Math.max(updated[foundIdx].alumniCount, Number(item.alumni_count)),
              };
            } else if (CITY_COORDINATES[normName]) {
              const coords = CITY_COORDINATES[normName];
              updated.push({
                name: item.city_name,
                region: coords.region,
                lat: coords.lat,
                lon: coords.lon,
                alumniCount: Number(item.alumni_count),
              });
            }
          });
          return updated;
        });
      }
    } catch {
      // Graceful fallback to canonical demonstration hubs
    }
  }, []);

  useEffect(() => {
    fetchDistribution();

    // Listen to realtime changes on users table for dynamic updates when alumni update city
    const channel = supabase
      .channel('globe-network-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'users' },
        () => {
          fetchDistribution();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchDistribution]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let animationFrameId: number;
    let width = container.clientWidth || 560;
    let heightVal = container.clientHeight || (height ?? 500);

    const isMobile = window.innerWidth < 768;
    const isTablet = window.innerWidth >= 768 && window.innerWidth < 1024;

    const globeRadius = isMobile ? 62 : isTablet ? 72 : 82;
    const cameraDistance = isMobile ? 240 : isTablet ? 250 : 265;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / heightVal, 0.1, 1000);
    camera.position.set(0, 0, cameraDistance);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, heightVal);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    } catch (err) {
      console.warn('WebGL initialization failed, rendering fallback:', err);
      setWebglError(true);
      return;
    }

    // 2. High-Key Bright Studio Lighting for Clean White Composition
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.25);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.3);
    sunLight.position.set(160, 160, 200);
    scene.add(sunLight);

    const softFillLight = new THREE.DirectionalLight(0xe0f2fe, 0.8);
    softFillLight.position.set(-160, -80, -120);
    scene.add(softFillLight);

    // 3. Earth Group & Axial Tilt (~23.4°)
    const masterGroup = new THREE.Group();
    masterGroup.rotation.z = -0.38;
    masterGroup.rotation.x = 0.14;
    scene.add(masterGroup);

    const globeGroup = new THREE.Group();
    masterGroup.add(globeGroup);

    const disposables: { dispose: () => void }[] = [];

    // 4. Clean Soft Pale Ocean Sphere (Pure white / pale ivory base)
    const oceanGeo = new THREE.SphereGeometry(globeRadius * 0.995, 64, 48);
    disposables.push(oceanGeo);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0xfcfcfd, // Crisp, clean off-white
      roughness: 0.85,
      metalness: 0.02,
    });
    disposables.push(oceanMat);
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    globeGroup.add(oceanMesh);

    // 5. Continents Layer — Soft Light-Blue Landmasses
    const textureLoader = new THREE.TextureLoader();
    const continentTexture = textureLoader.load(
      '/assets/globe/earth-continents-light.png',
      () => renderer.render(scene, camera)
    );
    disposables.push(continentTexture);

    const continentGeo = new THREE.SphereGeometry(globeRadius, 64, 48);
    disposables.push(continentGeo);
    const continentMat = new THREE.MeshStandardMaterial({
      map: continentTexture,
      color: 0x60a5fa, // Soft, vibrant sky/cornflower blue
      transparent: true,
      opacity: 0.92,
      roughness: 0.65,
      metalness: 0.05,
    });
    disposables.push(continentMat);
    const continentMesh = new THREE.Mesh(continentGeo, continentMat);
    globeGroup.add(continentMesh);

    // 6. Subtle Cartographic Meridian Grid Lines
    const graticuleGeo = new THREE.SphereGeometry(globeRadius * 1.002, 24, 16);
    disposables.push(graticuleGeo);
    const graticuleMat = new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      wireframe: true,
      transparent: true,
      opacity: 0.12,
    });
    disposables.push(graticuleMat);
    const graticuleMesh = new THREE.Mesh(graticuleGeo, graticuleMat);
    globeGroup.add(graticuleMesh);

    // 7. Geographic Coordinate Math
    const latLongToVector3 = (lat: number, lon: number, radius: number): THREE.Vector3 => {
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lon + 180) * (Math.PI / 180);
      const x = -(radius * Math.sin(phi) * Math.cos(theta));
      const z = radius * Math.sin(phi) * Math.sin(theta);
      const y = radius * Math.cos(phi);
      return new THREE.Vector3(x, y, z);
    };

    // 8. Verified & Demonstration Chapter Locations
    const activeHubs = hubs;
    const jaipurHub = activeHubs.find(h => h.isPrimary) || CANONICAL_HUBS[0];
    const jaipurPos = latLongToVector3(jaipurHub.lat, jaipurHub.lon, globeRadius);

    // 9. Warm Orange Concentric Target Markers with Pulsing Ripples
    interface RippleRing {
      mesh: THREE.Mesh;
      baseScale: number;
      phase: number;
    }
    const rippleRings: RippleRing[] = [];

    // Inner center dot geometry & materials
    const primaryDotGeo = new THREE.SphereGeometry(isMobile ? 1.8 : 2.4, 16, 16);
    disposables.push(primaryDotGeo);
    const standardDotGeo = new THREE.SphereGeometry(isMobile ? 1.2 : 1.6, 14, 14);
    disposables.push(standardDotGeo);

    const orangeCoreMat = new THREE.MeshBasicMaterial({ color: 0xff6600 });
    disposables.push(orangeCoreMat);
    const terracottaCoreMat = new THREE.MeshBasicMaterial({ color: 0xd94e28 });
    disposables.push(terracottaCoreMat);

    activeHubs.forEach((hub, idx) => {
      const pos = latLongToVector3(hub.lat, hub.lon, globeRadius);
      const isPrimary = hub.isPrimary;

      // Solid central core pin
      const coreDot = new THREE.Mesh(
        isPrimary ? primaryDotGeo : standardDotGeo,
        isPrimary ? terracottaCoreMat : orangeCoreMat
      );
      coreDot.position.copy(pos);
      globeGroup.add(coreDot);

      // Target ring 1: Static inner concentric target ring
      const innerTargetGeo = new THREE.RingGeometry(
        isPrimary ? 2.5 : 1.6,
        isPrimary ? 3.4 : 2.2,
        32
      );
      disposables.push(innerTargetGeo);
      const innerTargetMat = new THREE.MeshBasicMaterial({
        color: 0xff6600,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: isPrimary ? 0.85 : 0.65,
      });
      disposables.push(innerTargetMat);
      const innerTargetMesh = new THREE.Mesh(innerTargetGeo, innerTargetMat);
      innerTargetMesh.position.copy(pos.clone().multiplyScalar(1.008));
      innerTargetMesh.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(innerTargetMesh);

      // Target ring 2 & 3: Dynamic Expanding Ripple Rings
      const rippleGeo = new THREE.RingGeometry(
        isPrimary ? 3.2 : 2.0,
        isPrimary ? 4.2 : 2.7,
        32
      );
      disposables.push(rippleGeo);
      const rippleMat = new THREE.MeshBasicMaterial({
        color: 0xff6600,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7,
      });
      disposables.push(rippleMat);
      const rippleMesh = new THREE.Mesh(rippleGeo, rippleMat);
      rippleMesh.position.copy(pos.clone().multiplyScalar(1.01));
      rippleMesh.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(rippleMesh);

      rippleRings.push({
        mesh: rippleMesh,
        baseScale: 1,
        phase: (idx * 0.15) % 1,
      });
    });

    // 10. Subtle Dashed Geodesic Network Paths from Jaipur to Global Hubs
    const arcDestinations = activeHubs.filter(h => !h.isPrimary);
    const curves: THREE.QuadraticBezierCurve3[] = [];
    const pulseMeshes: THREE.Mesh[] = [];

    const pulseGeo = new THREE.SphereGeometry(isMobile ? 0.9 : 1.2, 8, 8);
    disposables.push(pulseGeo);
    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0xffedd5, // Warm radiant beacon pulse
      transparent: true,
      opacity: 0.95,
    });
    disposables.push(pulseMat);

    arcDestinations.forEach(hub => {
      const destPos = latLongToVector3(hub.lat, hub.lon, globeRadius);

      const midPoint = new THREE.Vector3()
        .addVectors(jaipurPos, destPos)
        .multiplyScalar(0.5);

      const distance = jaipurPos.distanceTo(destPos);
      const elevationFactor = 1 + Math.min(distance / (globeRadius * 2), 0.42);
      midPoint.normalize().multiplyScalar(globeRadius * elevationFactor);

      const curve = new THREE.QuadraticBezierCurve3(jaipurPos, midPoint, destPos);
      curves.push(curve);

      // 50 segments along curve for smooth dashed line calculation
      const curvePoints = curve.getPoints(50);
      const curveGeo = new THREE.BufferGeometry().setFromPoints(curvePoints);
      disposables.push(curveGeo);

      // LineDashedMaterial requires computeLineDistances()
      const dashedArcMat = new THREE.LineDashedMaterial({
        color: 0xd94e28, // Signature terracotta/orange
        dashSize: isMobile ? 3 : 4,
        gapSize: isMobile ? 2 : 2.5,
        transparent: true,
        opacity: 0.75,
      });
      disposables.push(dashedArcMat);

      const dashedLine = new THREE.Line(curveGeo, dashedArcMat);
      dashedLine.computeLineDistances();
      globeGroup.add(dashedLine);

      // Traveling pulse along arc
      const pulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
      pulseMesh.position.copy(jaipurPos);
      globeGroup.add(pulseMesh);
      pulseMeshes.push(pulseMesh);
    });

    // 11. Interactive Drag & Touch Controls
    let isDragging = false;
    let previousX = 0;
    let previousY = 0;
    let targetRotationX = 0;
    let targetRotationY = 0;

    const onPointerDown = (clientX: number, clientY: number) => {
      isDragging = true;
      previousX = clientX;
      previousY = clientY;
    };

    const onPointerMove = (clientX: number, clientY: number) => {
      if (!isDragging) return;
      const deltaX = clientX - previousX;
      const deltaY = clientY - previousY;

      targetRotationY += deltaX * 0.005;
      targetRotationX += deltaY * 0.003;

      previousX = clientX;
      previousY = clientY;
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const handleMouseDown = (e: MouseEvent) => onPointerDown(e.clientX, e.clientY);
    const handleMouseMove = (e: MouseEvent) => onPointerMove(e.clientX, e.clientY);
    const handleMouseUp = () => onPointerUp();

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        onPointerDown(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const handleTouchEnd = () => onPointerUp();

    container.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);

    // 12. Resize Observer
    const resizeObserver = new ResizeObserver(entries => {
      for (const entry of entries) {
        width = entry.contentRect.width;
        heightVal = entry.contentRect.height || (height ?? (window.innerWidth < 768 ? 360 : window.innerWidth < 1024 ? 420 : 480));
        if (width > 0 && heightVal > 0) {
          const aspect = width / heightVal;
          camera.aspect = aspect;
          const isMob = width < 500;
          const isTab = width >= 500 && width < 900;
          const dist = isMob ? (aspect < 1 ? 250 : 240) : isTab ? 250 : 265;
          camera.position.set(0, 0, dist);
          camera.updateProjectionMatrix();
          renderer.setSize(width, heightVal);
        }
      }
    });
    resizeObserver.observe(container);

    // 13. Animation Loop (Smooth Rotation, Concentric Target Ripples & Traveling Pulses)
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
    let pulseT = 0;
    let rippleClock = 0;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      if (!prefersReducedMotion) {
        // Continuous smooth rotation
        globeGroup.rotation.y += 0.0012;

        // Concentric target ring ripple pulsation
        rippleClock += 0.018;
        rippleRings.forEach(item => {
          const progress = (rippleClock + item.phase) % 1;
          const currentScale = 1 + progress * 1.6;
          item.mesh.scale.set(currentScale, currentScale, 1);
          const mat = item.mesh.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, 0.75 * (1 - progress));
        });

        // Animate traveling pulses along dashed networking arcs
        pulseT = (pulseT + 0.004) % 1;
        curves.forEach((curve, i) => {
          if (pulseMeshes[i]) {
            const offsetT = (pulseT + (i * 0.12)) % 1;
            const pt = curve.getPoint(offsetT);
            pulseMeshes[i].position.copy(pt);
          }
        });
      }

      // Smooth drag damping
      globeGroup.rotation.y += targetRotationY * 0.05;
      targetRotationY *= 0.92;

      globeGroup.rotation.x += targetRotationX * 0.05;
      targetRotationX *= 0.92;
      globeGroup.rotation.x = Math.max(-0.6, Math.min(0.6, globeGroup.rotation.x));

      renderer.render(scene, camera);
    };

    animate();

    // 14. Comprehensive Resource Disposal
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();

      container.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);

      container.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);

      disposables.forEach(item => {
        try {
          item.dispose();
        } catch {
          // ignore
        }
      });

      scene.clear();
      renderer.dispose();
    };
  }, [height, hubs]);

  if (webglError) {
    return (
      <div
        style={height ? { height: `${height}px` } : undefined}
        className={`flex flex-col items-center justify-center p-6 bg-white/60 border border-zinc-200 rounded-2xl text-center ${
          height ? '' : 'h-[360px] sm:h-[440px]'
        } ${className || ''}`}
      >
        <div className="w-16 h-16 rounded-full bg-orange-50 text-[#D94E28] flex items-center justify-center mb-3">
          <span className="text-2xl">🌍</span>
        </div>
        <h4 className="font-heading font-semibold text-zinc-900 text-sm">Global Alumni Network</h4>
        <p className="text-xs text-zinc-500 mt-1 max-w-xs font-sans">
          Connecting verified JKLU alumni and students across global disciplines and industry domains.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={height ? { height: `${height}px` } : undefined}
      className={`relative flex items-center justify-center w-full select-none touch-none ${
        height ? '' : 'h-[360px] sm:h-[420px] lg:h-[480px]'
      } ${className || ''}`}
    >
      {/* Soft Ambient Radial Backdrop Lighting for White Space Integration */}
      <div
        className="absolute inset-0 pointer-events-none -z-10 flex items-center justify-center"
        aria-hidden="true"
      >
        <div className="w-[300px] h-[300px] sm:w-[420px] sm:h-[420px] lg:w-[480px] lg:h-[480px] rounded-full bg-radial from-[#FF6600]/[0.08] via-sky-400/[0.04] to-transparent blur-3xl" />
      </div>

      <canvas
        ref={canvasRef}
        className="max-w-full max-h-full cursor-grab active:cursor-grabbing outline-none drop-shadow-[0_20px_35px_rgba(217,78,40,0.08)] block"
        aria-label="Interactive 3D Earth Network Globe showing JKLU Jaipur campus and global alumni network"
      />
    </div>
  );
};

export default GlobalNetworkGlobe;
