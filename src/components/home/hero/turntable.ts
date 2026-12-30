/**
 * Phones: the hero product turns a little to the left and right, always showing its front. The shape comes from the
 * cut-out photo (public/hero/turn, transparent background), "inflated" like a cushion: thick in the middle, thin at the
 * edges. It never turns all the way round: the owner did not like the look of that.
 */
export interface TurnModel {
  front: string;
}

/** Cells of the mesh per side, and half the thickness of the shape as a share of the photo width. */
const GRID = 96;
const DEPTH = 0.1;
/** Radians to each side: turning by itself, and the most a finger can turn it. */
const SWAY = 0.4;
const LIMIT = 0.65;
/** One photo width dragged = this many radians. */
const DRAG = 2.4;
const CAMERA = 3.2;

const VERTEX = `
attribute vec3 p; attribute vec2 uv; attribute vec3 n;
uniform float a; varying vec2 v; varying float l;
void main() {
  float c = cos(a), s = sin(a);
  vec3 q = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
  float nz = c * n.z - s * n.x, nx = c * n.x + s * n.z;
  l = 0.74 + 0.26 * clamp(nz * 0.95 + nx * 0.2 + 0.12, 0.0, 1.0);
  v = uv;
  float w = (${CAMERA.toFixed(1)} - q.z) / ${CAMERA.toFixed(1)};
  gl_Position = vec4(q.xy * 2.0, -q.z * w, w);
}`;
const FRAGMENT = `
precision mediump float;
uniform sampler2D t; varying vec2 v; varying float l;
void main() {
  vec4 c = texture2D(t, v);
  if (c.a < 0.35) discard;
  gl_FragColor = vec4(c.rgb * l, c.a);
}`;

interface Shape {
  texture: WebGLTexture;
  vertices: WebGLBuffer;
  indices: WebGLBuffer;
  count: number;
}

const clamp = (angle: number) => Math.max(-LIMIT, Math.min(LIMIT, angle));

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

/** Height of the cushion over each grid point (0 outside the product). */
function inflate(image: HTMLImageElement) {
  const n = GRID + 1;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, n, n);
  const { data } = ctx.getImageData(0, 0, n, n);
  const inside = new Uint8Array(n * n);
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) inside[y * n + x] = data[(y * n + x) * 4 + 3] > 110 ? 1 : 0;
  // the rim itself stays flat
  const raised = inside.map((on, i) => (on && inside[i - 1] && inside[i + 1] && inside[i - n] && inside[i + n] ? 1 : 0));
  // a membrane pushed up evenly and held down at the outline; its square root gives round edges
  const h = new Float32Array(n * n);
  let top = 0;
  for (let round = 0; round < 220; round++) {
    for (let i = n; i < n * (n - 1); i++) if (raised[i]) h[i] = (h[i - 1] + h[i + 1] + h[i - n] + h[i + n]) / 4 + 1;
  }
  for (const value of h) top = Math.max(top, value);
  for (let i = 0; i < h.length; i++) h[i] = Math.sqrt(h[i] / (top || 1)) * DEPTH;
  return { h, inside, n };
}

export function createTurntable(canvas: HTMLCanvasElement, still: boolean) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;

  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const angleAt = gl.getUniformLocation(program, 'a');
  const attributes = (['p', 'uv', 'n'] as const).map((name) => gl.getAttribLocation(program, name));
  attributes.forEach((at) => gl.enableVertexAttribArray(at));
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); // smooth outline

  const buildShape = (image: HTMLImageElement): Shape => {
    const { h, inside, n } = inflate(image);
    const at = (x: number, y: number) => h[Math.min(n - 1, Math.max(0, y)) * n + Math.min(n - 1, Math.max(0, x))];
    const data = new Float32Array(n * n * 8);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const nx = ((at(x - 1, y) - at(x + 1, y)) * GRID) / 2;
        const ny = ((at(x, y + 1) - at(x, y - 1)) * GRID) / 2;
        const length = Math.hypot(nx, ny, 1);
        const u = x / GRID;
        const v = y / GRID;
        data.set([u - 0.5, 0.5 - v, at(x, y), u, v, nx / length, ny / length, 1 / length], (y * n + x) * 8);
      }
    }
    const triangles: number[] = [];
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const i = y * n + x;
        if (inside[i] || inside[i + 1] || inside[i + n] || inside[i + n + 1]) triangles.push(i, i + n, i + 1, i + 1, i + n, i + n + 1);
      }
    }
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D); // the photos are 1024 × 1024
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const vertices = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const indices = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);
    return { texture, vertices, indices, count: triangles.length };
  };

  const models = new Map<string, Promise<Shape | null>>();
  const load = (model: TurnModel) => {
    let wait = models.get(model.front);
    if (!wait) {
      wait = loadImage(model.front)
        .then((image) => (gone || gl.isContextLost() ? null : buildShape(image)))
        .catch(() => null);
      models.set(model.front, wait);
    }
    return wait;
  };

  let shown: Shape | null = null;
  let wanted = '';
  let gone = false;
  let visible = false;
  let frame = 0;
  let angle = 0;
  let clock = 0; // drives the sway
  let spin = 0; // left over from a flick of the finger
  let held = false;
  let before = 0;

  const draw = () => {
    const size = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1));
    if (canvas.width !== size) canvas.width = canvas.height = size;
    gl.viewport(0, 0, size, size);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!shown) return;
    gl.uniform1f(angleAt, angle);
    gl.bindTexture(gl.TEXTURE_2D, shown.texture);
    gl.bindBuffer(gl.ARRAY_BUFFER, shown.vertices);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shown.indices);
    attributes.forEach((at, i) => gl.vertexAttribPointer(at, i === 1 ? 2 : 3, gl.FLOAT, false, 32, [0, 12, 20][i]));
    gl.drawElements(gl.TRIANGLES, shown.count, gl.UNSIGNED_SHORT, 0);
  };
  const tick = (now: number) => {
    frame = 0;
    if (!visible || gone) return;
    const dt = Math.min(0.05, (now - before) / 1000);
    before = now;
    if (!held && shown) {
      spin *= Math.exp(-dt * 2.6);
      if (!still) clock += dt;
      const target = still ? angle : Math.sin(clock * 0.8) * SWAY;
      angle += spin * dt;
      angle += (target - angle) * Math.min(1, dt * 2.2);
      angle = clamp(angle);
    }
    draw();
    frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (frame || !visible || gone) return;
    before = performance.now();
    frame = requestAnimationFrame(tick);
  };

  return {
    /** Shows a product from the front; `onReady` runs once it is really on the canvas. */
    show(model: TurnModel, onReady: () => void) {
      wanted = model.front;
      void load(model).then((loaded) => {
        if (gone || wanted !== model.front || !loaded) return;
        shown = loaded;
        angle = clock = spin = 0;
        draw();
        onReady();
        wake();
      });
    },
    preload: (model: TurnModel) => void load(model),
    setVisible(on: boolean) {
      visible = on;
      if (on) wake();
    },
    hold() {
      held = true;
      spin = 0;
    },
    drag(share: number, seconds: number) {
      const by = share * DRAG;
      angle = clamp(angle + by);
      spin = Math.max(-7, Math.min(7, by / Math.max(0.008, seconds)));
    },
    release() {
      held = false;
      // the sway goes on from where the finger left it
      clock = Math.asin(Math.max(-1, Math.min(1, angle / SWAY))) / 0.8;
    },
    destroy() {
      gone = true;
      cancelAnimationFrame(frame);
      models.clear();
    },
  };
}
