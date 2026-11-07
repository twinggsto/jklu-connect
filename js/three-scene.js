/* ==========================================================================
   JKLU CONNECT - 3D Global Network Earth Sphere (Three.js)
   Architectural Earth Sphere & Geodesic Network Cage:
     - Translucent 3D Earth Globe with grey continents
     - Full Geodesic Triangular Network Cage with metallic struts
     - Grey chrome beads at network vertices, JKLU-orange beads on the surface
     - Colours follow the site theme (light / dark) and update live when the
       theme toggle is used (listens for the 'themechange' event from theme.js)
     - Studio Specular Lighting for Polished Metallic Reflections
     - Continuous 3D Axial Rotation
     - Smooth Mouse Follow / Cursor Tracing & Click-to-Drag 3D Orbit
   ========================================================================== */

(function initGlobalNetworkSphere() {
  function startScene() {
    const canvas = document.getElementById('threeHeroCanvas');
    if (!canvas) return;

    if (typeof THREE === 'undefined') {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
      script.onload = () => buildScene(canvas);
      document.head.appendChild(script);
    } else {
      buildScene(canvas);
    }
  }

  // Theme-aware colours (grey neutrals from the Bootstrap palette + JKLU orange)
  const PALETTE = {
    light: { texture: 'earth-continents-light.png', struts: 0x6C757D, beads: 0x495057, wire: 0x343A40 },
    dark:  { texture: 'earth-continents-dark.png',  struts: 0xADB5BD, beads: 0xE9ECEF, wire: 0xCED4DA }
  };
  const ACCENT_ORANGE = 0xFF6600;

  function activeThemeName() {
    return (window.AlumniTheme && window.AlumniTheme.get() === 'dark') ? 'dark' : 'light';
  }

  function buildScene(canvas) {
    const heroSection = canvas.closest('.hero-section') || canvas.parentElement;
    if (!heroSection) return;

    let width = heroSection.clientWidth || window.innerWidth;
    let height = heroSection.clientHeight || 560;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 1000);
    camera.position.set(0, 5, 255);

    const renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Studio Specular Lighting setup (neutral daylight & chrome bounce)
    const ambientLight = new THREE.AmbientLight(0xFFFFFF, 0.90);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xFFFFFF, 1.45);
    keyLight.position.set(160, 140, 180);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xE5EBF2, 0.65);
    fillLight.position.set(-160, -90, -110);
    scene.add(fillLight);

    const topRimLight = new THREE.DirectionalLight(0xFFFFFF, 0.85);
    topRimLight.position.set(0, 200, 50);
    scene.add(topRimLight);

    const hemiLight = new THREE.HemisphereLight(0xFFFFFF, 0x9AA6B2, 0.50);
    scene.add(hemiLight);

    // Master Container (Earth's natural ~23.4° axial tilt)
    const masterGroup = new THREE.Group();
    masterGroup.rotation.z = -0.28;
    masterGroup.rotation.x = 0.18;
    scene.add(masterGroup);

    // Rotating Globe Container
    const globeGroup = new THREE.Group();
    masterGroup.add(globeGroup);

    const globeRadius = 88;
    const cageRadius = 104;

    // 1. Translucent Ocean Core Sphere (Dark charcoal-navy in dark mode, frosted ice in light)
    const isDarkInitial = activeThemeName() === 'dark';
    const oceanGeo = new THREE.SphereGeometry(globeRadius * 0.99, 48, 36);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: isDarkInitial ? 0x141820 : 0xF8FAFC,
      transparent: true,
      opacity: isDarkInitial ? 0.32 : 0.12,
      roughness: 0.15,
      metalness: 0.10,
      side: THREE.FrontSide
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    globeGroup.add(oceanMesh);

    // 2. Continents Layer (Slate-Steel double-sided mesh matching user's image)
    const continentGeo = new THREE.SphereGeometry(globeRadius, 64, 48);
    const textureLoader = new THREE.TextureLoader();
    
    // Load the light + dark continent textures (same map, recoloured)
    const continentTextures = {};
    let continentMat = null;

    function ensureContinentMesh() {
      const name = activeThemeName();
      if (continentMat || !continentTextures[name]) return;
      continentMat = new THREE.MeshStandardMaterial({
        map: continentTextures[name],
        transparent: true,
        opacity: 0.96,
        roughness: 0.35,
        metalness: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const continentMesh = new THREE.Mesh(continentGeo, continentMat);
      continentMesh.rotation.y = -Math.PI / 2; // align prime meridian
      globeGroup.add(continentMesh);
    }

    function showFallbackWireframe() {
      if (continentMat) return;
      const fallbackMat = new THREE.MeshStandardMaterial({
        color: PALETTE[activeThemeName()].wire,
        roughness: 0.4,
        metalness: 0.3,
        wireframe: true
      });
      globeGroup.add(new THREE.Mesh(continentGeo, fallbackMat));
    }

    ['light', 'dark'].forEach((name) => {
      textureLoader.load(PALETTE[name].texture, (texture) => {
        texture.anisotropy = 8;
        continentTextures[name] = texture;
        ensureContinentMesh();
        if (continentMat && name === activeThemeName()) {
          continentMat.map = texture;
          continentMat.needsUpdate = true;
        }
      }, undefined, () => {
        if (name === activeThemeName()) showFallbackWireframe();
      });
    });

    // 3. Geodesic Orbital Network Cage (Fibonacci point distribution)
    const cagePointCount = 86;
    const cagePoints = [];
    const phi = Math.PI * (3 - Math.sqrt(5)); // Golden angle

    for (let i = 0; i < cagePointCount; i++) {
      const y = 1 - (i / (cagePointCount - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = phi * i;

      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;

      cagePoints.push(new THREE.Vector3(x * cageRadius, y * cageRadius, z * cageRadius));
    }

    // 4. Full Geodesic Triangular Network Struts (Connecting each node to 4 closest neighbors)
    const linePositions = [];
    const connectedPairs = new Set();

    for (let i = 0; i < cagePointCount; i++) {
      const neighbors = [];
      for (let j = 0; j < cagePointCount; j++) {
        if (i !== j) {
          neighbors.push({ index: j, dist: cagePoints[i].distanceTo(cagePoints[j]) });
        }
      }
      neighbors.sort((a, b) => a.dist - b.dist);

      // Connect to the 4 nearest neighbors on the sphere
      const k = 4;
      for (let n = 0; n < k; n++) {
        const j = neighbors[n].index;
        const key = i < j ? `${i}_${j}` : `${j}_${i}`;
        if (!connectedPairs.has(key)) {
          connectedPairs.add(key);
          linePositions.push(
            cagePoints[i].x, cagePoints[i].y, cagePoints[i].z,
            cagePoints[j].x, cagePoints[j].y, cagePoints[j].z
          );
        }
      }
    }

    // Radial connector struts anchoring cage to globe surface
    const radialAnchors = [];
    for (let i = 0; i < cagePointCount; i += 3) {
      const surfacePt = cagePoints[i].clone().normalize().multiplyScalar(globeRadius);
      radialAnchors.push(surfacePt);
      linePositions.push(
        cagePoints[i].x, cagePoints[i].y, cagePoints[i].z,
        surfacePt.x, surfacePt.y, surfacePt.z
      );
    }

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));

    const lineMat = new THREE.LineBasicMaterial({
      color: PALETTE[activeThemeName()].struts,
      transparent: true,
      opacity: 0.85,
      linewidth: 1.5
    });
    const networkLines = new THREE.LineSegments(lineGeo, lineMat);
    globeGroup.add(networkLines);

    // 5. Beads: grey chrome at cage vertices, JKLU-orange anchors on the surface
    const beadGeo = new THREE.SphereGeometry(1.7, 16, 12);
    const beadMat = new THREE.MeshStandardMaterial({
      color: PALETTE[activeThemeName()].beads,
      metalness: 0.80,
      roughness: 0.20
    });
    const beadInstancedMesh = new THREE.InstancedMesh(beadGeo, beadMat, cagePointCount);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < cagePointCount; i++) {
      dummy.position.copy(cagePoints[i]);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      beadInstancedMesh.setMatrixAt(i, dummy.matrix);
    }

    beadInstancedMesh.instanceMatrix.needsUpdate = true;
    globeGroup.add(beadInstancedMesh);

    // Anchor beads on the globe surface (slightly smaller, brand orange)
    const anchorMat = new THREE.MeshStandardMaterial({
      color: ACCENT_ORANGE,
      metalness: 0.30,
      roughness: 0.45
    });
    const anchorInstancedMesh = new THREE.InstancedMesh(beadGeo, anchorMat, radialAnchors.length);
    for (let i = 0; i < radialAnchors.length; i++) {
      dummy.position.copy(radialAnchors[i]);
      dummy.scale.setScalar(0.9);
      dummy.updateMatrix();
      anchorInstancedMesh.setMatrixAt(i, dummy.matrix);
    }
    anchorInstancedMesh.instanceMatrix.needsUpdate = true;
    globeGroup.add(anchorInstancedMesh);

    // Re-colour live when the theme toggle is used
    window.addEventListener('themechange', () => {
      const name = activeThemeName();
      lineMat.color.setHex(PALETTE[name].struts);
      beadMat.color.setHex(PALETTE[name].beads);
      oceanMat.color.setHex(name === 'dark' ? 0x141820 : 0xF8FAFC);
      oceanMat.opacity = name === 'dark' ? 0.32 : 0.12;
      oceanMat.needsUpdate = true;
      if (continentMat && continentTextures[name]) {
        continentMat.map = continentTextures[name];
        continentMat.needsUpdate = true;
      }
    });

    // Interactive Mouse Tracking, Smooth Inertia Tilt & Drag-to-Orbit
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;
    let dragVelocityX = 0;
    let dragVelocityY = 0;

    let targetTiltX = 0;
    let targetTiltY = 0;
    let currentTiltX = 0;
    let currentTiltY = 0;

    function onPointerDown(e) {
      if (e.target && (e.target.tagName === 'BUTTON' || e.target.tagName === 'A' || e.target.closest('button') || e.target.closest('a'))) {
        return;
      }
      isDragging = true;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      prevMouseX = clientX;
      prevMouseY = clientY;
      dragVelocityX = 0;
      dragVelocityY = 0;
    }

    function onPointerMove(e) {
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      if (isDragging) {
        const deltaX = clientX - prevMouseX;
        const deltaY = clientY - prevMouseY;
        dragVelocityX = deltaX * 0.0055;
        dragVelocityY = deltaY * 0.0055;
        globeGroup.rotation.y += dragVelocityX;
        masterGroup.rotation.x += dragVelocityY;
        prevMouseX = clientX;
        prevMouseY = clientY;
      } else {
        // Trace mouse position across the screen with gentle tilt
        const rect = heroSection.getBoundingClientRect();
        const normX = ((clientX - rect.left) / rect.width) * 2 - 1;
        const normY = -(((clientY - rect.top) / rect.height) * 2 - 1);
        targetTiltY = normX * 0.32;
        targetTiltX = -normY * 0.22;
      }
    }

    function onPointerUp() {
      isDragging = false;
    }

    heroSection.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('mouseup', onPointerUp);

    heroSection.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('touchend', onPointerUp);

    function onResize() {
      width = heroSection.clientWidth || window.innerWidth;
      height = heroSection.clientHeight || 560;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }
    window.addEventListener('resize', onResize);

    const baseRotationSpeed = 0.0030;

    function animate() {
      requestAnimationFrame(animate);

      // Continuous Earth Spin
      if (!isDragging) {
        globeGroup.rotation.y += baseRotationSpeed;

        // Apply drag momentum inertia
        if (Math.abs(dragVelocityX) > 0.0001) {
          globeGroup.rotation.y += dragVelocityX;
          dragVelocityX *= 0.94;
        }
        if (Math.abs(dragVelocityY) > 0.0001) {
          masterGroup.rotation.x += dragVelocityY;
          dragVelocityY *= 0.94;
        }

        // Smoothly trace mouse position
        currentTiltX += (targetTiltX - currentTiltX) * 0.05;
        currentTiltY += (targetTiltY - currentTiltY) * 0.05;

        masterGroup.rotation.y = currentTiltY;
        masterGroup.rotation.x = 0.18 + currentTiltX;
      }

      renderer.render(scene, camera);
    }

    animate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startScene);
  } else {
    startScene();
  }
})();
