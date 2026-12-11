/* ==========================================================================
   GHOST FIBERS — WebGL2 Interactive Ribbon & Particle Field
   Adapted from React Bits <GhostFibers /> for Vanilla JavaScript
   ========================================================================== */
function initGhostFibers(container, userOptions = {}) {
  if (!container) return;
  const canvas = container.querySelector('.ghost-fibers-canvas');
  if (!canvas) return;

  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false
  });
  if (!gl) return;

  const MAX_RENDER_DIM = 2400;
  const BLOOM_LEVELS = 5;
  const INTRO_SECONDS = 2.6;
  const CAMERA = 7.5;
  const FOV = 0.56;
  const RIBBON_LENGTH = 24;
  const HOVER_EFFECTS = { focus: 0, part: 1, none: 2 };
  const FIBER_STYLES = { dots: 0, dashes: 0.45, lines: 1 };
  const GRADIENTS = { depth: 0, along: 1, across: 2 };
  const RIBBON_TINT = [0, 0.75, 0.35];
  const PLACEMENTS = [
    [0, 0, 0, 0],
    [1.9, -4.6, -0.08, 2.4],
    [-1.05, 2.0, 0.12, 4.1]
  ];
  const RIBBON_GAIN = [1, 0.5, 0.55];
  const DEG = Math.PI / 180;
  const FOCAL = 1 / (2 * Math.tan(FOV / 2));

  const HEADER = `#version 300 es\nprecision highp float;\n`;
  const SHAPE = `
uniform float uTime, uTwist, uRoll, uWaves, uWidth, uRibbon, uScale, uVolume;
uniform mat3 uOrient;
uniform vec4 uPlace;
float hash11(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
vec3 centerLocal(float s) {
  float t = uTime, ph = uPlace.w, x = s * ${RIBBON_LENGTH.toFixed(1)};
  float y = uWaves * (0.52 * sin(x * 0.43 + t * 0.31 + ph) + 0.26 * sin(x * 0.79 - t * 0.23 + 1.3 + ph * 0.7)) + uPlace.x + x * uPlace.z;
  float z = uWaves * 0.65 * sin(x * 0.33 + t * 0.19 + 0.7 + ph * 1.3) + uPlace.y;
  return vec3(x, y, z);
}
float twistAt(float s, float layer) {
  float x = s * ${RIBBON_LENGTH.toFixed(1)};
  return uTwist * 0.483 * x + uRoll + uPlace.w * 0.6 + layer * uVolume * 0.42 + 0.5 * sin(x * 0.26 + uTime * 0.27 + uPlace.w);
}
vec3 ribbonPoint(float s, float v, float n, float layer, out vec3 normal) {
  vec3 c0 = centerLocal(s), c1 = centerLocal(s + 0.004);
  vec3 tangent = normalize(c1 - c0), up = vec3(0.0, 1.0, 0.0);
  vec3 n0 = normalize(up - tangent * dot(up, tangent)), b0 = cross(tangent, n0);
  float th = twistAt(s, layer);
  vec3 across = cos(th) * n0 + sin(th) * b0, sheet = -sin(th) * n0 + cos(th) * b0;
  float halfWidth = uWidth * (0.78 + 0.22 * cos(s * 3.14159));
  vec3 local = c0 + across * v * halfWidth + sheet * (n + layer * uVolume * 0.16) * halfWidth;
  normal = uOrient * sheet;
  return uOrient * (local * uScale);
}`;

  const DOT_VERTEX = `${HEADER}${SHAPE}
uniform mat4 uViewProj;
uniform vec3 uEye;
uniform vec2 uViewport;
uniform float uDpr, uFibers, uDots, uFlow, uSize, uFocus, uDof, uMaxCoc, uFocal, uIntro, uPart, uDotLength, uSparkle, uDepthSpread, uGain, uTips, uTint, uGradient, uFold;
uniform vec4 uPulse, uHover;
out vec2 vLocal; out float vRadius, vSegment, vTint; out vec3 vLight;
vec3 project(vec3 world, out float depth) {
  vec4 clip = uViewProj * vec4(world, 1.0); depth = clip.w;
  return vec3((clip.xy / clip.w * 0.5 + 0.5) * uViewport, clip.w);
}
vec2 part(vec2 px) {
  if (uPart <= 0.0 || uHover.w <= 0.0) return px;
  vec2 away = px - uHover.xy; float dist = length(away), radius = uHover.z;
  float push = uPart * uHover.w * radius * 0.55 * exp(-dist * dist / (radius * radius));
  return px + away / max(dist, 1e-3) * push * smoothstep(0.0, radius * 0.25, dist);
}
void main() {
  int perFiber = int(uDots), fiber = gl_InstanceID / perFiber, bead = gl_InstanceID - fiber * perFiber;
  float fi = float(fiber), fk = float(bead), seed = hash11(fi * 1.731 + uRibbon * 17.0);
  float s = fract((fk + uFlow + seed * uDots) / uDots) - 0.5, sNext = s + 1.0 / uDots;
  float layer = mod(fi, 3.0) - 1.0, slot = floor(fi / 3.0), perLayer = max(floor(uFibers / 3.0), 1.0);
  float v = ((slot + 0.5) / perLayer) * 2.0 - 1.0 + (hash11(fi * 3.113 + 4.0) - 0.5) * (1.6 / perLayer) + layer * 0.12 / perLayer;
  float depthOffset = (hash11(fi * 7.919 + 2.0) - 0.5) * uDepthSpread * (0.35 + 6.0 * s * s);
  vec3 normal, nextNormal;
  vec3 world = ribbonPoint(s, v, depthOffset, layer, normal), nextWorld = ribbonPoint(sNext, v, depthOffset, layer, nextNormal);
  float depth, nextDepth;
  vec3 p0 = project(world, depth), p1 = project(nextWorld, nextDepth);
  vec2 px = part(p0.xy), pxNext = part(p1.xy);
  float baseRadius = max(0.5 * uSize * uDpr * uFocal / max(depth, 0.1), 0.45);
  float coc = min(uDof * abs(1.0 - uFocus / max(depth, 0.1)) * uViewport.y * 0.035, uMaxCoc * uDpr);
  float radius = baseRadius + coc, spill = max(10.0 * uDpr, baseRadius);
  float energy = pow(baseRadius / min(radius, spill), 1.25) * pow(min(1.0, spill / radius), 2.0);
  vec3 toEye = normalize(uEye - world);
  float facing = abs(dot(normalize(normal), toEye));
  float focalPx = uViewport.y * ${FOCAL.toFixed(5)} / max(depth, 0.1), widthPx = 2.0 * uWidth * uScale * focalPx;
  float stack = (widthPx * facing + 2.0 * baseRadius) / (widthPx + 2.0 * baseRadius);
  float spacingFace = length(nextWorld - world) * focalPx;
  float trail = (length(p1.xy - p0.xy) + 2.0 * baseRadius) / (spacingFace + 2.0 * baseRadius);
  float crowd = sqrt(clamp(stack * trail, 0.002, 1.0));
  float fold = pow(1.0 - facing, 6.0) * uFold;
  float endFade = smoothstep(0.5, 0.4, abs(s)) * smoothstep(1.6, 4.2, depth);
  float tipEnd = mix(0.6, 0.06 + 0.26 * hash11(fi * 9.137 + uPlace.w * 3.0), uTips);
  float tip = exp(-pow((s - tipEnd) / 0.0065, 2.0)) * uTips;
  endFade *= smoothstep(tipEnd + 0.003, tipEnd - 0.001, s);
  float appear = smoothstep(0.0, 0.12, uIntro * 1.3 - (s + 0.5) - seed * 0.12);
  float twinklePhase = hash11(fi * 13.7 + fk * 0.917 + uRibbon * 3.0);
  float twinkle = pow(max(sin(uTime * (1.2 + 2.6 * twinklePhase) * 3.0 + twinklePhase * 61.0), 0.0), 36.0) * uSparkle * (1.0 - 0.85 * uDotLength);
  float pulseGap = abs(s - uPulse.x) - uPulse.y * 0.42;
  float pulse = uPulse.z * exp(-pulseGap * pulseGap / 0.0018) * (abs(uPulse.w - uRibbon) < 0.5 ? 1.0 : 0.35);
  float strength = mix(0.45, 1.0, hash11(fi * 5.37 + 1.0)) * mix(1.0, 0.72, abs(layer) * uVolume);
  float intensity = energy * crowd * strength * endFade * appear * 0.8 * uGain * (1.0 + fold * 7.0 + twinkle * 5.0 + pulse * 4.0 + tip * 7.0);
  float highlight = clamp(fold * 0.55 + twinkle + pulse + tip, 0.0, 1.0);
  vec2 segment = (pxNext - px) * uDotLength; float segmentLength = length(segment);
  intensity *= mix(1.0, (2.0 * radius) / (segmentLength + 2.0 * radius) * 1.6, uDotLength);
  vec2 axis = segmentLength > 1e-3 ? segment / segmentLength : vec2(1.0, 0.0), perp = vec2(-axis.y, axis.x);
  vec2 corner = vec2(gl_VertexID == 1 || gl_VertexID == 3 ? 1.0 : 0.0, gl_VertexID >= 2 ? 1.0 : 0.0);
  float along = mix(-radius, segmentLength + radius, corner.x), across = mix(-radius, radius, corner.y);
  vec2 position = px + axis * along + perp * across;
  vLocal = vec2(along, across); vRadius = radius; vSegment = segmentLength;
  vLight = vec3(intensity, highlight, coc / max(radius, 1e-3));
  float depthTint = clamp(uTint + smoothstep(uFocus, uFocus + 5.0, depth) * 0.5, 0.0, 1.0);
  vTint = uGradient < 0.5 ? depthTint : uGradient < 1.5 ? smoothstep(-0.42, 0.42, s) : clamp(v * 0.5 + 0.5, 0.0, 1.0);
  if (intensity < 0.0005) position = vec2(-1e4);
  gl_Position = vec4(position / uViewport * 2.0 - 1.0, 0.0, 1.0);
}`;

  const DUST_VERTEX = `${HEADER}
uniform mat4 uViewProj; uniform vec2 uViewport;
uniform float uDpr, uTime, uSize, uFocus, uDof, uMaxCoc, uFocal, uIntro, uSparkle, uScale, uGradient, uGain;
out vec2 vLocal; out float vRadius, vSegment, vTint; out vec3 vLight;
float hash11(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
void main() {
  float id = float(gl_InstanceID);
  vec3 seed = vec3(hash11(id * 1.37 + 0.3), hash11(id * 2.91 + 1.7), hash11(id * 4.17 + 2.9));
  vec3 p = (seed - 0.5) * vec3(9.0, 5.4, 6.0); p.z -= 0.6;
  p += 0.18 * vec3(sin(uTime * 0.21 + seed.x * 40.0), sin(uTime * 0.17 + seed.y * 40.0), sin(uTime * 0.13 + seed.z * 40.0));
  p *= mix(1.0, uScale, 0.5);
  vec4 clip = uViewProj * vec4(p, 1.0); float depth = clip.w;
  vec2 px = (clip.xy / clip.w * 0.5 + 0.5) * uViewport;
  float baseRadius = max(0.5 * uSize * mix(0.5, 1.4, hash11(id * 7.7)) * uDpr * uFocal / max(depth, 0.1), 0.45);
  float coc = min(uDof * abs(1.0 - uFocus / max(depth, 0.1)) * uViewport.y * 0.035, uMaxCoc * uDpr * 1.6);
  float radius = baseRadius + coc, spill = max(10.0 * uDpr, baseRadius);
  float energy = pow(baseRadius / min(radius, spill), 0.9) * pow(min(1.0, spill / radius), 2.0);
  float twinkle = pow(max(sin(uTime * (0.8 + 1.6 * seed.y) * 2.0 + seed.z * 50.0), 0.0), 8.0);
  float intensity = energy * (0.35 + 0.65 * twinkle) * mix(0.4, 1.0, seed.x) * smoothstep(0.3, 1.0, uIntro) * (depth > 0.2 ? 1.0 : 0.0);
  vec2 corner = vec2(gl_VertexID == 1 || gl_VertexID == 3 ? 1.0 : 0.0, gl_VertexID >= 2 ? 1.0 : 0.0) * 2.0 - 1.0;
  vLocal = corner * radius; vRadius = radius; vSegment = 0.0;
  vLight = vec3(intensity * 0.8 * uGain, 0.3 + 0.6 * twinkle * uSparkle, coc / max(radius, 1e-3));
  vTint = uGradient < 0.5 ? 0.45 + 0.55 * seed.y : seed.y;
  gl_Position = vec4((px + corner * radius) / uViewport * 2.0 - 1.0, 0.0, 1.0);
}`;

  const DOT_FRAGMENT = `${HEADER}
uniform vec3 uGlowColor, uLineColor, uSecondaryColor;
in vec2 vLocal; in float vRadius, vSegment, vTint; in vec3 vLight; out vec4 outColor;
void main() {
  float along = clamp(vLocal.x, 0.0, vSegment), d = length(vec2(vLocal.x - along, vLocal.y)), rho = d / max(vRadius, 1e-3);
  if (rho > 1.0) discard;
  float soft = clamp(2.6 / max(vRadius, 1e-3), 0.14, 1.0), disk = 1.0 - smoothstep(1.0 - soft, 1.0, rho);
  float bokeh = disk * (0.94 + 0.08 * smoothstep(0.55, 0.95, rho)), core = exp(-rho * rho * 3.2);
  float shape = mix(core, bokeh, smoothstep(0.25, 0.7, vLight.z));
  vec3 color = mix(mix(uGlowColor, uSecondaryColor, vTint), uLineColor, vLight.y);
  outColor = vec4(color * shape * vLight.x, shape * vLight.x);
}`;

  const FULLSCREEN = `${HEADER}out vec2 vUv; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
  const BRIGHT_FRAGMENT = `${HEADER}uniform sampler2D uSource; uniform vec2 uTexel; in vec2 vUv; out vec4 outColor;
vec3 pick(vec2 uv) { vec3 c = texture(uSource, uv).rgb; return c * smoothstep(0.35, 1.2, max(max(c.r, c.g), c.b)); }
void main() { vec2 o = uTexel; outColor = vec4((pick(vUv + vec2(-o.x, -o.y)) + pick(vUv + vec2(o.x, -o.y)) + pick(vUv + vec2(-o.x, o.y)) + pick(vUv + vec2(o.x, o.y))) * 0.25, 1.0); }`;
  const DOWN_FRAGMENT = `${HEADER}uniform sampler2D uSource; uniform vec2 uTexel; in vec2 vUv; out vec4 outColor;
void main() { vec2 o = uTexel; vec3 c = texture(uSource, vUv).rgb * 4.0 + texture(uSource, vUv + vec2(-o.x, -o.y)).rgb + texture(uSource, vUv + vec2(o.x, -o.y)).rgb + texture(uSource, vUv + vec2(-o.x, o.y)).rgb + texture(uSource, vUv + vec2(o.x, o.y)).rgb; outColor = vec4(c / 8.0, 1.0); }`;
  const UP_FRAGMENT = `${HEADER}uniform sampler2D uSource; uniform vec2 uTexel; in vec2 vUv; out vec4 outColor;
void main() { vec2 o = uTexel; vec3 c = texture(uSource, vUv + vec2(-o.x * 2.0, 0.0)).rgb + texture(uSource, vUv + vec2(-o.x, o.y)).rgb * 2.0 + texture(uSource, vUv + vec2(0.0, o.y * 2.0)).rgb + texture(uSource, vUv + vec2(o.x, o.y)).rgb * 2.0 + texture(uSource, vUv + vec2(o.x * 2.0, 0.0)).rgb + texture(uSource, vUv + vec2(o.x, -o.y)).rgb * 2.0 + texture(uSource, vUv + vec2(0.0, -o.y * 2.0)).rgb + texture(uSource, vUv + vec2(-o.x, -o.y)).rgb * 2.0; outColor = vec4(c / 12.0, 1.0); }`;
  const COMPOSITE_FRAGMENT = `${HEADER}
uniform sampler2D uScene, uBloom; uniform float uGlow, uBrightness, uLightMode, uGrain, uVignette, uFrame, uDpr; uniform vec2 uView;
in vec2 vUv; out vec4 outColor;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float smoother(float x) { x = clamp(x, 0.0, 1.0); return x * x * x * (x * (x * 6.0 - 15.0) + 10.0); }
void main() {
  vec4 scene = texture(uScene, vUv); vec3 bloom = texture(uBloom, vUv).rgb, light = (scene.rgb + bloom * uGlow) * uBrightness;
  float reach = max(uVignette * 0.3, 1e-4);
  float mask = uVignette > 0.0 ? smoother(vUv.x / reach) * smoother((1.0 - vUv.x) / reach) * smoother(vUv.y / reach) * smoother((1.0 - vUv.y) / reach) : 1.0;
  vec2 cell = floor(vUv * uView / max(uDpr, 1.0));
  float grain = hash(cell + uFrame * 17.31) + hash(cell * 1.31 + uFrame * 3.7 + 9.1) - 1.0;
  vec3 color = (1.0 - exp(-light * 1.25)) * mask;
  float peak = max(color.r, max(color.g, color.b));
  color = max(color + grain * uGrain * (0.25 + 0.75 * sqrt(peak)), 0.0);
  outColor = vec4(color, max(color.r, max(color.g, color.b)));
}`;

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const compile = (type, src) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return sh;
    gl.deleteShader(sh);
    return null;
  };
  const link = (vs, fs, names) => {
    const v = compile(gl.VERTEX_SHADER, vs), f = compile(gl.FRAGMENT_SHADER, fs), p = gl.createProgram();
    if (!v || !f || !p) return null;
    gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    gl.deleteShader(v); gl.deleteShader(f);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl.deleteProgram(p); return null; }
    const uniforms = {};
    names.forEach((n) => { uniforms[n] = gl.getUniformLocation(p, n); });
    return { program: p, uniforms };
  };

  const SHAPE_U = ['uTime', 'uTwist', 'uRoll', 'uWaves', 'uWidth', 'uRibbon', 'uOrient', 'uScale', 'uPlace', 'uVolume'];
  const dots = link(DOT_VERTEX, DOT_FRAGMENT, [...SHAPE_U, 'uViewProj', 'uEye', 'uViewport', 'uDpr', 'uFibers', 'uDots', 'uFlow', 'uSize', 'uFocus', 'uDof', 'uMaxCoc', 'uFocal', 'uIntro', 'uPulse', 'uHover', 'uPart', 'uDotLength', 'uSparkle', 'uDepthSpread', 'uGain', 'uTips', 'uTint', 'uGradient', 'uFold', 'uGlowColor', 'uLineColor', 'uSecondaryColor']);
  const dust = link(DUST_VERTEX, DOT_FRAGMENT, ['uViewProj', 'uViewport', 'uDpr', 'uTime', 'uSize', 'uFocus', 'uDof', 'uMaxCoc', 'uFocal', 'uIntro', 'uSparkle', 'uScale', 'uGradient', 'uGain', 'uGlowColor', 'uLineColor', 'uSecondaryColor']);
  const bright = link(FULLSCREEN, BRIGHT_FRAGMENT, ['uSource', 'uTexel']);
  const down = link(FULLSCREEN, DOWN_FRAGMENT, ['uSource', 'uTexel']);
  const up = link(FULLSCREEN, UP_FRAGMENT, ['uSource', 'uTexel']);
  const composite = link(FULLSCREEN, COMPOSITE_FRAGMENT, ['uScene', 'uBloom', 'uGlow', 'uBrightness', 'uLightMode', 'uGrain', 'uVignette', 'uFrame', 'uView', 'uDpr']);
  if (!dots || !dust || !bright || !down || !up || !composite) return;

  const floatTargets = !!gl.getExtension('EXT_color_buffer_float');
  const format = floatTargets ? gl.RGBA16F : gl.RGBA8;
  const makeTarget = () => ({ texture: null, framebuffer: gl.createFramebuffer(), width: 0, height: 0 });
  const allocate = (target, w, h) => {
    if (target.texture && target.width === w && target.height === h) return;
    if (target.texture) gl.deleteTexture(target.texture);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    target.texture = tex; target.width = w; target.height = h;
  };
  const scene = makeTarget();
  const chain = Array.from({ length: BLOOM_LEVELS }, makeTarget);
  const vao = gl.createVertexArray();

  const s = {
    glowColor: userOptions.glowColor || '#C6A15B',
    lineColor: userOptions.lineColor || '#FFF3D6',
    secondaryColor: userOptions.secondaryColor || '#192A45',
    gradient: GRADIENTS[userOptions.gradient] ?? 0,
    speed: userOptions.speed ?? 0.45,
    scale: clamp(userOptions.scale ?? 1, 0.3, 3),
    rotation: (userOptions.rotation ?? 18) * DEG,
    rollSpeed: userOptions.rollSpeed ?? 0.15,
    layers: clamp(Math.round(userOptions.layers ?? 3), 1, 3),
    waves: userOptions.waves ?? 1,
    twist: userOptions.twist ?? 1.2,
    threads: clamp(Math.round(userOptions.threads ?? 72), 6, 180),
    volume: userOptions.volume ?? 0.7,
    spread: userOptions.spread ?? 1,
    density: userOptions.density ?? 1,
    thickness: userOptions.thickness ?? 1,
    flow: userOptions.flow ?? 0.4,
    dotLength: FIBER_STYLES[userOptions.fiberStyle] ?? 0,
    tips: userOptions.tips ?? 0,
    foldGlow: userOptions.foldGlow ?? 1,
    perspective: userOptions.perspective ?? 0.65,
    depthOfField: userOptions.depthOfField ?? 0.85,
    focusDepth: userOptions.focusDepth ?? 0,
    particles: userOptions.particles ?? 0.5,
    sparkle: userOptions.sparkle ?? 0.5,
    glow: userOptions.glow ?? 0.85,
    brightness: userOptions.brightness ?? 1.05,
    vignette: userOptions.vignette ?? 0.3,
    grain: userOptions.grain ?? 0.05,
    mouseInteraction: userOptions.mouseInteraction ?? true,
    hover: HOVER_EFFECTS[userOptions.hoverEffect] ?? 0,
    mouseStrength: userOptions.mouseStrength ?? 1,
    pulseOnClick: userOptions.pulseOnClick ?? true
  };

  const hexToRgb = (hex) => {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  };
  const glowRgb = hexToRgb(s.glowColor);
  const lineRgb = hexToRgb(s.lineColor);
  const secRgb = hexToRgb(s.secondaryColor);

  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const state = {
    time: 0, roll: 0, flow: 0, frame: 0, intro: reduce ? INTRO_SECONDS : 0,
    width: 1, height: 1, fit: 1, pointer: { x: 0, y: 0, inside: false },
    hover: { x: 0, y: 0, presence: 0, placed: false }, look: { x: 0, y: 0, vx: 0, vy: 0 },
    focus: CAMERA + s.focusDepth * 3, pulse: { s: 0, age: 9, strength: 0, ribbon: 0 }, camera: null
  };
  let raf = 0, last = 0, visible = true;

  const frustum = (fov, aspect, near, far) => {
    const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
  };
  const multiply = (a, b) => {
    const out = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return out;
  };
  const orientation = (yaw, pitch, roll) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    const ry = [cy, 0, -sy, 0, 1, 0, sy, 0, cy], rx = [1, 0, 0, 0, cp, sp, 0, -sp, cp], rz = [cr, sr, 0, -sr, cr, 0, 0, 0, 1];
    const mul = (a, b) => {
      const o = new Array(9);
      for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2];
      return o;
    };
    return mul(rz, mul(rx, ry));
  };

  const render = () => {
    const aspect = state.width / Math.max(state.height, 1);
    const eye = [0, 0, CAMERA];
    const viewProj = multiply(frustum(FOV, aspect, 0.1, 60), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -CAMERA, 1]);
    const orient = orientation(s.perspective * 0.85 + state.look.x * 0.22, 0.12 - state.look.y * 0.14, s.rotation);
    state.camera = { eye, viewProj, orient };
    const ratio = canvas.height / Math.max(state.height, 1);
    const intro = reduce ? 1 : clamp(state.intro / INTRO_SECONDS, 0, 1);
    const introEase = 1 - (1 - intro) ** 3;

    allocate(scene, canvas.width, canvas.height);
    gl.bindVertexArray(vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.framebuffer);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);

    const dotsPerFiber = Math.round(260 * s.density);
    const blurCap = 22 * clamp(Math.sqrt(56000 / (s.threads * dotsPerFiber * s.layers)), 0.45, 1);
    const load = Math.pow((s.threads / 72) * s.density * (Math.max(0.8 * s.thickness, 0.45) ** 2 / 0.64), -0.75);
    gl.useProgram(dots.program);
    const u = dots.uniforms;
    gl.uniform1f(u.uTime, state.time); gl.uniform1f(u.uTwist, s.twist); gl.uniform1f(u.uRoll, state.roll);
    gl.uniform1f(u.uWaves, s.waves); gl.uniform1f(u.uWidth, 0.62 * s.spread);
    gl.uniformMatrix3fv(u.uOrient, false, orient); gl.uniform1f(u.uScale, s.scale * state.fit);
    gl.uniformMatrix4fv(u.uViewProj, false, viewProj); gl.uniform3f(u.uEye, 0, 0, CAMERA);
    gl.uniform2f(u.uViewport, canvas.width, canvas.height); gl.uniform1f(u.uDpr, ratio);
    gl.uniform1f(u.uFibers, s.threads); gl.uniform1f(u.uDots, dotsPerFiber); gl.uniform1f(u.uFlow, state.flow);
    gl.uniform1f(u.uSize, 1.6 * s.thickness); gl.uniform1f(u.uFocus, state.focus); gl.uniform1f(u.uDof, s.depthOfField);
    gl.uniform1f(u.uMaxCoc, blurCap); gl.uniform1f(u.uFocal, CAMERA); gl.uniform1f(u.uIntro, introEase);
    gl.uniform4f(u.uPulse, state.pulse.s, state.pulse.age, state.pulse.strength, state.pulse.ribbon);
    gl.uniform4f(u.uHover, state.hover.x * ratio, (state.height - state.hover.y) * ratio, 140 * ratio, state.hover.presence * s.mouseStrength);
    gl.uniform1f(u.uPart, s.hover === 1 ? 1 : 0); gl.uniform1f(u.uDotLength, s.dotLength);
    gl.uniform1f(u.uSparkle, s.sparkle); gl.uniform1f(u.uDepthSpread, 0.12); gl.uniform1f(u.uVolume, s.volume);
    gl.uniform3fv(u.uGlowColor, glowRgb); gl.uniform3fv(u.uLineColor, lineRgb); gl.uniform3fv(u.uSecondaryColor, secRgb);
    gl.uniform1f(u.uTips, s.tips); gl.uniform1f(u.uGradient, s.gradient); gl.uniform1f(u.uFold, s.foldGlow);

    for (let r = 0; r < s.layers; r++) {
      const p = PLACEMENTS[r];
      gl.uniform1f(u.uRibbon, r); gl.uniform4f(u.uPlace, p[0], p[1], p[2], p[3]);
      gl.uniform1f(u.uGain, RIBBON_GAIN[r] * load); gl.uniform1f(u.uTint, RIBBON_TINT[r]);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.threads * dotsPerFiber);
    }

    const dustCount = Math.round(420 * s.particles);
    if (dustCount > 0) {
      gl.useProgram(dust.program);
      const d = dust.uniforms;
      gl.uniformMatrix4fv(d.uViewProj, false, viewProj); gl.uniform2f(d.uViewport, canvas.width, canvas.height);
      gl.uniform1f(d.uDpr, ratio); gl.uniform1f(d.uTime, state.time); gl.uniform1f(d.uSize, 2.2 * s.thickness);
      gl.uniform1f(d.uFocus, state.focus); gl.uniform1f(d.uDof, s.depthOfField); gl.uniform1f(d.uMaxCoc, 22);
      gl.uniform1f(d.uFocal, CAMERA); gl.uniform1f(d.uIntro, introEase); gl.uniform1f(d.uSparkle, s.sparkle);
      gl.uniform1f(d.uScale, s.scale * state.fit); gl.uniform1f(d.uGradient, s.gradient); gl.uniform1f(d.uGain, 1 / s.thickness);
      gl.uniform3fv(d.uGlowColor, glowRgb); gl.uniform3fv(d.uLineColor, lineRgb); gl.uniform3fv(d.uSecondaryColor, secRgb);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, dustCount);
    }
    gl.disable(gl.BLEND);

    const drawPass = (prog, target, src, texel) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer); gl.viewport(0, 0, target.width, target.height);
      gl.useProgram(prog.program); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.texture);
      gl.uniform1i(prog.uniforms.uSource, 0); gl.uniform2f(prog.uniforms.uTexel, texel[0], texel[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    chain.forEach((t, i) => allocate(t, Math.max(1, Math.round(canvas.width / 2 ** (i + 1))), Math.max(1, Math.round(canvas.height / 2 ** (i + 1)))));
    drawPass(bright, chain[0], scene, [0.5 / scene.width, 0.5 / scene.height]);
    for (let i = 1; i < BLOOM_LEVELS; i++) drawPass(down, chain[i], chain[i - 1], [1 / chain[i - 1].width, 1 / chain[i - 1].height]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = BLOOM_LEVELS - 1; i > 0; i--) drawPass(up, chain[i - 1], chain[i], [0.5 / chain[i].width, 0.5 / chain[i].height]);
    gl.disable(gl.BLEND);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(composite.program);
    const c = composite.uniforms;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene.texture);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, chain[0].texture);
    gl.uniform1i(c.uScene, 0); gl.uniform1i(c.uBloom, 1); gl.uniform1f(c.uGlow, s.glow);
    gl.uniform1f(c.uBrightness, s.brightness); gl.uniform1f(c.uLightMode, 0); gl.uniform1f(c.uGrain, s.grain);
    gl.uniform1f(c.uVignette, s.vignette); gl.uniform1f(c.uFrame, state.frame % 977);
    gl.uniform2f(c.uView, canvas.width, canvas.height); gl.uniform1f(c.uDpr, ratio);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  };

  const resize = () => {
    const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
    const baseDpr = Math.min(window.devicePixelRatio || 1, 2);
    const longest = Math.max(w, h) * baseDpr;
    const ratio = longest > MAX_RENDER_DIM ? (baseDpr * MAX_RENDER_DIM) / longest : baseDpr;
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    state.width = w; state.height = h; state.fit = clamp(w / h / 1.5, 0.6, 1);
    render();
  };

  const frame = (now) => {
    raf = 0;
    if (!visible || document.hidden) return;
    const elapsed = last ? (now - last) / 1000 : 1 / 60;
    const dt = Math.min(0.05, elapsed);
    last = now;
    if (!reduce) {
      state.frame += 1; state.time += dt * s.speed; state.roll += dt * s.speed * s.rollSpeed;
      state.flow += dt * s.flow * 12; state.intro += Math.min(elapsed, 1);
    }
    const active = s.mouseInteraction && state.pointer.inside && !reduce;
    const lookX = active ? (state.pointer.x / state.width - 0.5) * 0.5 : 0;
    const lookY = active ? (0.5 - state.pointer.y / state.height) * 0.5 : 0;
    state.look.vx += (30 * (lookX - state.look.x) - 11 * state.look.vx) * dt;
    state.look.vy += (30 * (lookY - state.look.y) - 11 * state.look.vy) * dt;
    state.look.x += state.look.vx * dt; state.look.y += state.look.vy * dt;
    render();
    if (!reduce) raf = requestAnimationFrame(frame);
  };

  const wake = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };
  new ResizeObserver(resize).observe(container);
  new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) { last = 0; wake(); }
  }).observe(container);

  window.addEventListener('pointermove', (e) => {
    const rect = container.getBoundingClientRect();
    state.pointer.x = e.clientX - rect.left; state.pointer.y = e.clientY - rect.top;
    state.pointer.inside = state.pointer.x >= 0 && state.pointer.y >= 0 && state.pointer.x <= rect.width && state.pointer.y <= rect.height;
    wake();
  }, { passive: true });

  resize();
  wake();
}
