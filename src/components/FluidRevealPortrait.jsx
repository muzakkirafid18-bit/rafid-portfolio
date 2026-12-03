import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Shared 2D simplex-style value noise & curl helpers
const NOISE_GLSL = /* glsl */ `
  vec2 hash22(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = dot(hash22(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0));
    float b = dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
    float c = dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
    float d = dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  vec2 curlNoise(vec2 p) {
    float e = 0.015;
    float n1 = vnoise(p + vec2(0.0, e));
    float n2 = vnoise(p - vec2(0.0, e));
    float n3 = vnoise(p + vec2(e, 0.0));
    float n4 = vnoise(p - vec2(e, 0.0));
    return vec2((n1 - n2) / (2.0 * e), -(n3 - n4) / (2.0 * e));
  }

  // Shortest distance from point p to line segment a-b (for continuous fluid ribbons)
  float distToSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    return length(pa - ba * h);
  }
`;

// Pass 1: 2D Fluid Velocity Advection + Vorticity Confinement + Cursor Impulse
const VELOCITY_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uVel;
  uniform vec2 uTexel;
  uniform float uAspect;
  uniform float uDt;
  uniform float uTime;
  uniform float uBias;
  uniform float uScale;
  uniform vec2 uMouse;
  uniform vec2 uPrevMouse;
  uniform vec2 uMouseVel;
  uniform float uActive;
  uniform float uRadius;
  uniform float uVorticity;

  ${NOISE_GLSL}

  vec2 decodeVel(vec2 raw) {
    return (raw - uBias) * uScale;
  }

  vec2 encodeVel(vec2 v) {
    return clamp(v / uScale + uBias, 0.0, 1.0);
  }

  float sampleCurl(vec2 uv) {
    vec2 vL = decodeVel(texture2D(uVel, uv - vec2(uTexel.x, 0.0)).xy);
    vec2 vR = decodeVel(texture2D(uVel, uv + vec2(uTexel.x, 0.0)).xy);
    vec2 vB = decodeVel(texture2D(uVel, uv - vec2(0.0, uTexel.y)).xy);
    vec2 vT = decodeVel(texture2D(uVel, uv + vec2(0.0, uTexel.y)).xy);
    return 0.5 * ((vR.y - vL.y) - (vT.x - vB.x));
  }

  void main() {
    vec2 vel = decodeVel(texture2D(uVel, vUv).xy);

    // Semi-Lagrangian self-advection
    vec2 prevUv = clamp(vUv - vel * uDt * 0.45, uTexel, 1.0 - uTexel);
    vec2 advVel = decodeVel(texture2D(uVel, prevUv).xy);

    // Vorticity confinement for authentic swirling ribbons & vortex curls
    float cL = sampleCurl(vUv - vec2(uTexel.x, 0.0));
    float cR = sampleCurl(vUv + vec2(uTexel.x, 0.0));
    float cB = sampleCurl(vUv - vec2(0.0, uTexel.y));
    float cT = sampleCurl(vUv + vec2(0.0, uTexel.y));
    float cC = sampleCurl(vUv);

    vec2 grad = vec2(abs(cT) - abs(cB), abs(cL) - abs(cR));
    grad /= (length(grad) + 1e-4);
    advVel += grad * cC * uVorticity * uDt;

    // Gentle organic curl turbulence so strokes swirl smoothly
    advVel += curlNoise(vUv * 4.5 + uTime * 0.28) * 0.018 * uDt;

    // Frame-rate independent viscous damping
    advVel *= pow(0.955, uDt * 60.0);

    // Cursor velocity impulse along previous -> current pointer segment
    if (uActive > 0.5) {
      vec2 p = vec2(vUv.x * uAspect, vUv.y);
      vec2 a = vec2(uPrevMouse.x * uAspect, uPrevMouse.y);
      vec2 b = vec2(uMouse.x * uAspect, uMouse.y);
      float d = distToSegment(p, a, b);
      float splat = exp(-(d * d) / max(uRadius * uRadius, 1e-4));
      advVel += uMouseVel * splat * 1.15;
    }

    // Clamp max velocity for numerical stability
    float mag = length(advVel);
    if (mag > 2.4) {
      advVel = (advVel / mag) * 2.4;
    }

    vec2 outVel = uBias > 0.0 ? encodeVel(advVel) : advVel;
    gl_FragColor = vec4(outVel, 0.0, 1.0);
  }
`;

// Pass 2: Fluid Density / Mask Advection + Organic Erosion + Splat
const DENSITY_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uDen;
  uniform sampler2D uVel;
  uniform vec2 uTexel;
  uniform float uAspect;
  uniform float uDt;
  uniform float uTime;
  uniform float uBias;
  uniform float uScale;
  uniform vec2 uMouse;
  uniform vec2 uPrevMouse;
  uniform float uActive;
  uniform float uSplatStrength;
  uniform float uRadius;

  ${NOISE_GLSL}

  vec2 decodeVel(vec2 raw) {
    return (raw - uBias) * uScale;
  }

  void main() {
    vec2 vel = decodeVel(texture2D(uVel, vUv).xy);

    // Advect mask field along fluid velocity + subtle organic curl drift
    vec2 drift = curlNoise(vUv * 5.2 + uTime * 0.35) * 0.036;
    vec2 prevUv = clamp(vUv - (vel * 0.58 + drift) * uDt, uTexel, 1.0 - uTexel);

    // Slight 5-tap blur during advection keeps fluid silhouette silky & cohesive
    float dC = texture2D(uDen, prevUv).r;
    float dL = texture2D(uDen, clamp(prevUv - vec2(uTexel.x, 0.0), 0.0, 1.0)).r;
    float dR = texture2D(uDen, clamp(prevUv + vec2(uTexel.x, 0.0), 0.0, 1.0)).r;
    float dB = texture2D(uDen, clamp(prevUv - vec2(0.0, uTexel.y), 0.0, 1.0)).r;
    float dT = texture2D(uDen, clamp(prevUv + vec2(0.0, uTexel.y), 0.0, 1.0)).r;
    float d = dC * 0.72 + (dL + dR + dB + dT) * 0.07;

    // Frame-rate independent decay + linear erosion so swirling ribbons hold then dissolve in ~0.95s
    float frameScale = uDt * 60.0;
    d *= pow(0.966, frameScale);
    d = max(0.0, d - 0.0030 * frameScale);

    // Paint fluid mask ribbon along cursor segment
    if (uActive > 0.5) {
      vec2 p = vec2(vUv.x * uAspect, vUv.y);
      vec2 a = vec2(uPrevMouse.x * uAspect, uPrevMouse.y);
      vec2 b = vec2(uMouse.x * uAspect, uMouse.y);
      float dist = distToSegment(p, a, b);
      float splat = exp(-(dist * dist) / max(uRadius * uRadius, 1e-4));
      d = max(d, splat * uSplatStrength);
      d = min(1.35, d + splat * 0.32 * uSplatStrength);
    }

    gl_FragColor = vec4(clamp(d, 0.0, 1.4), 0.0, 0.0, 1.0);
  }
`;

// Pass 3: Sharp-Edged Liquid X-Ray Compositor (Normal PNG <-> Spider-Man PNG)
const DISPLAY_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uNormalTex;
  uniform sampler2D uSpiderTex;
  uniform sampler2D uDen;
  uniform sampler2D uVel;
  uniform float uTime;
  uniform float uBias;
  uniform float uScale;
  uniform vec2 uImageScale;

  ${NOISE_GLSL}

  vec2 decodeVel(vec2 raw) {
    return (raw - uBias) * uScale;
  }

  void main() {
    // Object-cover UV transform so 896x1200 fits container cleanly without distortion
    vec2 coverUv = (vUv - 0.5) * uImageScale + 0.5;

    float d = texture2D(uDen, vUv).r;
    vec2 vel = decodeVel(texture2D(uVel, vUv).xy);

    // Subtle organic liquid wobble on threshold boundary
    float edgeNoise = vnoise(vUv * 10.5 + uTime * 0.45) * 0.032;
    float field = d + edgeNoise * smoothstep(0.06, 0.36, d);

    // Signature Lando Norris sharp liquid cutout edge (crisp AA transition, NOT soft radial blur)
    float mask = smoothstep(0.24, 0.285, field);

    // Subtle liquid rim band right along the cutout edge
    float rim = smoothstep(0.19, 0.265, field) * (1.0 - smoothstep(0.265, 0.35, field));

    // Tiny liquid UV refraction ONLY along moving cutout border for tactile fluid feel
    vec2 refractedUv = clamp(coverUv - vel * 0.0085 * rim, 0.001, 0.999);

    vec4 normalSample = texture2D(uNormalTex, coverUv);
    vec4 spiderSample = texture2D(uSpiderTex, refractedUv);

    // Composite normal portrait and Spider-Man portrait seamlessly
    float portraitAlpha = mix(normalSample.a, spiderSample.a, mask);
    vec3 portraitColor = mix(normalSample.rgb, spiderSample.rgb, mask);

    // Subtle crimson-amber rim glint along the liquid reveal boundary (Ayanokoji palette)
    vec3 rimColor = mix(vec3(0.92, 0.18, 0.28), vec3(0.98, 0.72, 0.25), 0.35);
    portraitColor += rimColor * rim * 0.11 * smoothstep(0.1, 0.5, portraitAlpha);

    // Smooth bottom fade into cosmic background so legs/hips never have a hard cut
    float bottomFade = smoothstep(0.0, 0.14, vUv.y);
    float finalPortraitAlpha = portraitAlpha * bottomFade;

    // Subtle translucent cosmic fluid wake visible outside portrait silhouette (like landonorris.com)
    // Clipped inside an elliptical vignette so it NEVER shows a rectangular box border!
    vec2 centerDist = (vUv - vec2(0.5, 0.52)) * vec2(2.15, 2.05);
    float radialKeep = 1.0 - smoothstep(0.55, 0.98, length(centerDist));
    float wakeMask = smoothstep(0.25, 0.31, field) * radialKeep * bottomFade;
    vec3 wakeColor = mix(vec3(0.35, 0.55, 0.95), vec3(0.92, 0.22, 0.32), 0.45);
    float wakeAlpha = wakeMask * 0.085 * (1.0 - finalPortraitAlpha);

    float outAlpha = clamp(finalPortraitAlpha + wakeAlpha, 0.0, 1.0);
    vec3 outColor = finalPortraitAlpha > 0.001
      ? mix(wakeColor, portraitColor, finalPortraitAlpha / max(outAlpha, 0.001))
      : wakeColor;

    gl_FragColor = vec4(outColor, outAlpha);
  }
`;

export default function FluidRevealPortrait({
  normalSrc = '/about-frog-normal.png',
  revealSrc = '/about-frog-ayanokoji.png',
  onActivityChange,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [webglReady, setWebglReady] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [cursorDot, setCursorDot] = useState({ x: 50, y: 50, visible: false });
  const onActivityRef = useRef(onActivityChange);
  onActivityRef.current = onActivityChange;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        premultipliedAlpha: true,
      });
    } catch {
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const gl = renderer.getContext();
    const hasHalfFloatRT = renderer.capabilities.isWebGL2
      ? Boolean(
          gl.getExtension('EXT_color_buffer_float') ||
            gl.getExtension('EXT_color_buffer_half_float')
        )
      : Boolean(
          gl.getExtension('OES_texture_half_float') &&
            gl.getExtension('EXT_color_buffer_half_float')
        );

    const rtType = hasHalfFloatRT ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const velBias = hasHalfFloatRT ? 0.0 : 128.0 / 255.0;
    const velScale = hasHalfFloatRT ? 1.0 : 4.0;

    // 256x340 simulation grid (matches 3:4 portrait aspect ratio, <0.4ms/frame)
    const SIM_W = 256;
    const SIM_H = 340;
    const rtOpts = {
      type: rtType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
    };

    let velA = new THREE.WebGLRenderTarget(SIM_W, SIM_H, rtOpts);
    let velB = new THREE.WebGLRenderTarget(SIM_W, SIM_H, rtOpts);
    let denA = new THREE.WebGLRenderTarget(SIM_W, SIM_H, rtOpts);
    let denB = new THREE.WebGLRenderTarget(SIM_W, SIM_H, rtOpts);

    // Initialize velocity targets to neutral zero-velocity value
    const clearScene = new THREE.Scene();
    const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);

    const initVelMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(velBias, velBias, 0),
    });
    const clearMesh = new THREE.Mesh(quadGeo, initVelMat);
    clearScene.add(clearMesh);
    renderer.setRenderTarget(velA);
    renderer.render(clearScene, orthoCam);
    renderer.setRenderTarget(velB);
    renderer.render(clearScene, orthoCam);
    renderer.setRenderTarget(denA);
    renderer.clearColor();
    renderer.setRenderTarget(denB);
    renderer.clearColor();
    renderer.setRenderTarget(null);
    initVelMat.dispose();

    // Load both transparent PNG textures
    const loader = new THREE.TextureLoader();
    let loadedCount = 0;
    let isDisposed = false;
    const imgAspect = { value: 896 / 1200 };

    const onTexLoaded = (tex) => {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.generateMipmaps = false;
      if (tex.image?.width && tex.image?.height) {
        imgAspect.value = tex.image.width / tex.image.height;
      }
      loadedCount += 1;
      if (loadedCount === 2 && !isDisposed) {
        updateSize();
        setWebglReady(true);
      }
    };

    const normalTex = loader.load(normalSrc, onTexLoaded);
    const spiderTex = loader.load(revealSrc, onTexLoaded);

    // Simulation & display materials
    const simAspect = SIM_W / SIM_H;

    const velMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: VELOCITY_FRAG,
      uniforms: {
        uVel: { value: velA.texture },
        uTexel: { value: new THREE.Vector2(1 / SIM_W, 1 / SIM_H) },
        uAspect: { value: simAspect },
        uDt: { value: 0.016 },
        uTime: { value: 0 },
        uBias: { value: velBias },
        uScale: { value: velScale },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uPrevMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uMouseVel: { value: new THREE.Vector2(0, 0) },
        uActive: { value: 0 },
        uRadius: { value: 0.085 },
        uVorticity: { value: 14.0 },
      },
      depthTest: false,
      depthWrite: false,
    });

    const denMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: DENSITY_FRAG,
      uniforms: {
        uDen: { value: denA.texture },
        uVel: { value: velA.texture },
        uTexel: { value: new THREE.Vector2(1 / SIM_W, 1 / SIM_H) },
        uAspect: { value: simAspect },
        uDt: { value: 0.016 },
        uTime: { value: 0 },
        uBias: { value: velBias },
        uScale: { value: velScale },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uPrevMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uActive: { value: 0 },
        uSplatStrength: { value: 1.0 },
        uRadius: { value: 0.095 },
      },
      depthTest: false,
      depthWrite: false,
    });

    const displayMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: DISPLAY_FRAG,
      uniforms: {
        uNormalTex: { value: normalTex },
        uSpiderTex: { value: spiderTex },
        uDen: { value: denA.texture },
        uVel: { value: velA.texture },
        uTime: { value: 0 },
        uBias: { value: velBias },
        uScale: { value: velScale },
        uImageScale: { value: new THREE.Vector2(1, 1) },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    const simScene = new THREE.Scene();
    const simQuad = new THREE.Mesh(quadGeo, velMat);
    simScene.add(simQuad);

    const displayScene = new THREE.Scene();
    const displayQuad = new THREE.Mesh(quadGeo, displayMat);
    displayScene.add(displayQuad);

    // Responsive sizing + object-cover UV scaling
    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      renderer.setSize(w, h, false);

      const boxAspect = w / h;
      const texAspect = imgAspect.value;
      if (boxAspect > texAspect) {
        displayMat.uniforms.uImageScale.value.set(1.0, texAspect / boxAspect);
      } else {
        displayMat.uniforms.uImageScale.value.set(boxAspect / texAspect, 1.0);
      }
    };
    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    // Pointer tracking state
    const pointer = {
      curr: new THREE.Vector2(0.5, 0.5),
      prev: new THREE.Vector2(0.5, 0.5),
      hasPrev: false,
      inside: false,
      movedThisFrame: false,
      lastMoveTime: 0,
      lastInteractTime: performance.now(),
    };

    // Ambient idle wave state (subtle periodic liquid slice across portrait like landonorris.com)
    const idleWave = {
      active: false,
      progress: 0,
      nextTrigger: performance.now() + 2600,
      yStart: 0.62,
      dir: 1,
    };

    const setPointerFromClient = (clientX, clientY) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = (clientX - rect.left) / rect.width;
      const ny = 1.0 - (clientY - rect.top) / rect.height; // WebGL Y-up

      if (!pointer.hasPrev) {
        pointer.prev.set(nx, ny);
        pointer.hasPrev = true;
      } else {
        pointer.prev.copy(pointer.curr);
      }
      pointer.curr.set(nx, ny);
      pointer.inside = true;
      pointer.movedThisFrame = true;
      pointer.lastMoveTime = performance.now();
      pointer.lastInteractTime = pointer.lastMoveTime;
      idleWave.active = false;

      // Subtle 3D mouse parallax (±5 deg)
      const px = (nx - 0.5) * 2; // -1..1
      const py = (ny - 0.5) * 2; // -1..1
      setTilt({ rx: py * 5.2, ry: px * 5.2 });
      setCursorDot({
        x: Math.max(0, Math.min(100, nx * 100)),
        y: Math.max(0, Math.min(100, (1 - ny) * 100)),
        visible: true,
      });
      onActivityRef.current?.(true);
    };

    const handlePointerMove = (e) => {
      setPointerFromClient(e.clientX, e.clientY);
    };

    const handlePointerEnter = (e) => {
      pointer.hasPrev = false;
      setPointerFromClient(e.clientX, e.clientY);
    };

    const handlePointerLeave = () => {
      pointer.inside = false;
      pointer.hasPrev = false;
      pointer.movedThisFrame = false;
      setTilt({ rx: 0, ry: 0 });
      setCursorDot((prev) => ({ ...prev, visible: false }));
      onActivityRef.current?.(false);
    };

    const handleTouchMove = (e) => {
      if (!e.touches?.[0]) return;
      setPointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
    };

    const handleTouchStart = (e) => {
      if (!e.touches?.[0]) return;
      pointer.hasPrev = false;
      setPointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
    };

    container.addEventListener('pointermove', handlePointerMove, { passive: true });
    container.addEventListener('pointerenter', handlePointerEnter, { passive: true });
    container.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: true });
    container.addEventListener('touchend', handlePointerLeave, { passive: true });

    // Pause simulation when scrolled offscreen for battery/GPU efficiency
    let isVisible = true;
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    // Main animation loop
    let rafId = 0;
    let prevTime = performance.now();
    const tmpVel = new THREE.Vector2();
    const tmpPrev = new THREE.Vector2();
    const tmpCurr = new THREE.Vector2();

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) {
        prevTime = now;
        return;
      }

      const dt = Math.min(0.033, Math.max(0.004, (now - prevTime) / 1000));
      prevTime = now;
      const elapsed = now * 0.001;

      let injectActive = 0;
      let injectStrength = 1.0;
      let injectRadius = 0.075;
      tmpVel.set(0, 0);

      if (pointer.movedThisFrame) {
        tmpPrev.copy(pointer.prev);
        tmpCurr.copy(pointer.curr);
        const dx = tmpCurr.x - tmpPrev.x;
        const dy = tmpCurr.y - tmpPrev.y;
        const speed = Math.hypot(dx, dy) / Math.max(dt, 0.008);

        // Slow move = sleek compact ribbon; fast move = wider turbulent swirl!
        const speedNorm = Math.min(1.0, speed / 2.2);
        injectRadius = 0.068 + speedNorm * 0.072;
        injectStrength = 0.92 + speedNorm * 0.25;
        tmpVel.set(dx, dy).multiplyScalar(16.0);
        injectActive = 1.0;

        pointer.prev.copy(pointer.curr);
        pointer.movedThisFrame = false;
      } else if (!pointer.inside && now - pointer.lastInteractTime > 3800) {
        // Periodic subtle ambient fluid ripple across the face/chest when idle
        if (!idleWave.active && now >= idleWave.nextTrigger) {
          idleWave.active = true;
          idleWave.progress = 0;
          idleWave.yStart = 0.56 + (Math.random() - 0.5) * 0.22;
          idleWave.dir = Math.random() > 0.5 ? 1 : -1;
        }
        if (idleWave.active) {
          const prevP = idleWave.progress;
          idleWave.progress += dt * 1.15;
          const p = idleWave.progress;

          const startX = idleWave.dir > 0 ? 0.16 : 0.84;
          const endX = idleWave.dir > 0 ? 0.84 : 0.16;
          const x0 = THREE.MathUtils.lerp(startX, endX, prevP);
          const x1 = THREE.MathUtils.lerp(startX, endX, p);
          const y0 = idleWave.yStart + Math.sin(prevP * Math.PI * 1.4) * 0.07;
          const y1 = idleWave.yStart + Math.sin(p * Math.PI * 1.4) * 0.07;

          tmpPrev.set(x0, y0);
          tmpCurr.set(x1, y1);
          tmpVel.set(x1 - x0, y1 - y0).multiplyScalar(14.0);
          injectRadius = 0.062;
          injectStrength = Math.sin(Math.min(1, p) * Math.PI) * 0.92;
          injectActive = 1.0;

          if (idleWave.progress >= 1.0) {
            idleWave.active = false;
            idleWave.nextTrigger = now + 5800 + Math.random() * 2400;
          }
        }
      }

      // 1. Velocity pass: velA -> velB
      velMat.uniforms.uVel.value = velA.texture;
      velMat.uniforms.uDt.value = dt;
      velMat.uniforms.uTime.value = elapsed;
      velMat.uniforms.uPrevMouse.value.copy(tmpPrev);
      velMat.uniforms.uMouse.value.copy(tmpCurr);
      velMat.uniforms.uMouseVel.value.copy(tmpVel);
      velMat.uniforms.uActive.value = injectActive;
      velMat.uniforms.uRadius.value = injectRadius * 1.08;

      simQuad.material = velMat;
      renderer.setRenderTarget(velB);
      renderer.render(simScene, orthoCam);
      [velA, velB] = [velB, velA];

      // 2. Density / Mask pass: denA -> denB
      denMat.uniforms.uDen.value = denA.texture;
      denMat.uniforms.uVel.value = velA.texture;
      denMat.uniforms.uDt.value = dt;
      denMat.uniforms.uTime.value = elapsed;
      denMat.uniforms.uPrevMouse.value.copy(tmpPrev);
      denMat.uniforms.uMouse.value.copy(tmpCurr);
      denMat.uniforms.uActive.value = injectActive;
      denMat.uniforms.uSplatStrength.value = injectStrength;
      denMat.uniforms.uRadius.value = injectRadius;

      simQuad.material = denMat;
      renderer.setRenderTarget(denB);
      renderer.render(simScene, orthoCam);
      [denA, denB] = [denB, denA];

      // 3. Display compositor pass -> Screen Canvas
      displayMat.uniforms.uDen.value = denA.texture;
      displayMat.uniforms.uVel.value = velA.texture;
      displayMat.uniforms.uTime.value = elapsed;

      renderer.setRenderTarget(null);
      renderer.render(displayScene, orthoCam);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerenter', handlePointerEnter);
      container.removeEventListener('pointerleave', handlePointerLeave);
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handlePointerLeave);

      velA.dispose();
      velB.dispose();
      denA.dispose();
      denB.dispose();
      normalTex.dispose();
      spiderTex.dispose();
      quadGeo.dispose();
      velMat.dispose();
      denMat.dispose();
      displayMat.dispose();
      renderer.dispose();
    };
  }, [normalSrc, revealSrc]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full cursor-none touch-pan-y select-none"
      style={{
        perspective: '900px',
      }}
    >
      <div
        className="relative w-full h-full transition-transform duration-300 ease-out will-change-transform"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Instant fallback portrait while WebGL textures initialize (zero layout shift) */}
        {!webglReady && (
          <img
            src={normalSrc}
            alt="Rafid Muzakki Putra Andryan"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
            style={{
              maskImage: 'linear-gradient(to bottom, black 86%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 86%, transparent 100%)',
            }}
          />
        )}

        {/* WebGL 2D Fluid-Advection X-Ray Reveal Canvas */}
        <canvas
          ref={canvasRef}
          aria-label="Rafid Muzakki interactive Kiyotaka Ayanokoji fluid X-Ray reveal"
          className={`block w-full h-full pointer-events-none transition-opacity duration-300 ${
            webglReady ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Minimal crisp cursor dot indicator */}
        {cursorDot.visible && (
          <span
            className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/80 bg-cyan-400/90 shadow-[0_0_12px_rgba(34,211,238,0.9)] pointer-events-none"
            style={{ left: `${cursorDot.x}%`, top: `${cursorDot.y}%` }}
          />
        )}
      </div>
    </div>
  );
}
