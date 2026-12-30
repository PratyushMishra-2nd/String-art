// The pictures behind "See it on the wall". Lengths are millimetres, light is linear, and 1 is a white board under the lamp.
//
// Thread is far thinner than a pixel from across a room, so nothing here is sampled as solid or not solid. Every strand is a ribbon whose
// share of each pixel is worked out exactly (`cover`), then widened by what really blurs it: the pixel, the lens, and the size of the lamp.
// That is why it does not crawl or shimmer when the view moves, and needs no extra samples.
const HEAD = `#version 300 es
precision highp float; precision highp int;
uniform vec3 eye, right, up, fwd, lens, lamp, lampTint, sky; uniform float lampR, power, rise, real, aperture, focus, boardR; uniform vec2 size;
vec3 toCam(vec3 p) { p -= eye; return vec3(dot(p, right), dot(p, up), dot(p, fwd)); }
vec2 toPx(vec3 c) { return c.xy / c.z * lens.x + lens.yz; }
/* Where the lamp throws the shadow of p on the board. */
vec3 thrown(vec3 p) { return vec3(p.xy + (p.xy - lamp.xy) * p.z / (lamp.z - p.z), 0.); }
const vec3 BOARD = vec3(.93, .915, .88);
vec3 ink(float k) { return k < .5 ? vec3(.012, .011, .01) : k < 1.5 ? vec3(.03, .055, .65) : vec3(.92, .7, .049); }
`;
/** One ribbon for each strand, always facing the eye. With SHADOW it lies on the board where the lamp throws it. With NAIL its ends are round. */
export const STRAND_V = `${HEAD}
layout(location=0) in vec3 a; layout(location=1) in vec3 b; layout(location=2) in vec2 what; uniform float threadR;
out vec4 at; out vec3 wide; out float along; flat out vec3 dir; flat out vec2 kind; flat out float len;
void main() {
  vec3 A = a * vec3(1., 1., rise), B = b * vec3(1., 1., rise); vec2 r = vec2(threadR), soft = vec2(0.); kind = what;
#ifdef NAIL
  r = vec2(what.x);
#endif
  dir = B - A; dir = dot(dir, dir) > 1e-6 ? normalize(dir) : vec3(0., 0., 1.);
#ifdef SHADOW
  soft = lampR * vec2(A.z, B.z) / (lamp.z - vec2(A.z, B.z)); vec3 L = normalize(lamp - (A + B) * .5); A = thrown(A); B = thrown(B);
  vec2 n = B.xy - A.xy; n = dot(n, n) > 1e-6 ? normalize(vec2(-n.y, n.x)) : vec2(0.); float slant = sqrt(1. + pow(dot(n, L.xy) / L.z, 2.)); soft *= slant;
#ifndef NAIL
  r *= slant;
#endif
#endif
  vec3 ca = toCam(A), cb = toCam(B); const float NEAR = 6.;
  if (ca.z < NEAR && cb.z < NEAR) { gl_Position = vec4(2., 2., 2., 1.); return; }
  if (ca.z < NEAR) { float t = (NEAR - ca.z) / (cb.z - ca.z); ca = mix(ca, cb, t); A = mix(A, B, t); } else if (cb.z < NEAR) { float t = (NEAR - cb.z) / (ca.z - cb.z); cb = mix(cb, ca, t); B = mix(B, A, t); }
  vec2 pa = toPx(ca), pb = toPx(cb), d = pb - pa; len = length(d); d = len > 1e-3 ? d / len : vec2(1., 0.);
  float e = float(gl_VertexID & 1), s = float(gl_VertexID & 2) - 1., q = 1. / mix(ca.z, cb.z, e), k = lens.x * q, h = mix(r.x, r.y, e) * k;
  float lensBlur = aperture * lens.x * abs(q - 1. / focus), R = sqrt(1.21 + 1.21 * lensBlur * lensBlur + 1.21 * pow(mix(soft.x, soft.y, e) * k, 2.)), out_ = h + R;
  vec2 p = mix(pa, pb, e) + vec2(-d.y, d.x) * s * out_; along = e * len;
#ifdef NAIL
  p += d * (e * 2. - 1.) * out_; along += (e * 2. - 1.) * out_;
#endif
  at = vec4(mix(A, B, e) * q, q); wide = vec3(s * out_, h, R); gl_Position = vec4(p / size * 2. - 1., 0., 1.);
}`;
const COVER = `
in vec4 at; in vec3 wide; in float along; flat in vec3 dir; flat in vec2 kind; flat in float len; out vec4 o;
/* The share of a pixel covered by a strip from -h to h, seen through a round-topped filter that reaches R. */
float cover(float d, float h, float R) { return smoothstep(-1., 1., (d + h) / R) - smoothstep(-1., 1., (d - h) / R); }
float off() {
#ifdef NAIL
  float past = max(-along, along - len); return past > 0. ? length(vec2(wide.x, past)) : abs(wide.x);
#else
  return wide.x;
#endif
}
`;
/** What each strand takes out of the lamp's light. Coloured thread lets some of its own colour through, and the white board sends some back under it. */
export const SHADOW_F = `${HEAD}${COVER}
void main() {
  float c = cover(off(), wide.y, wide.z); vec3 stop = vec3(1.);
#ifndef NAIL
  stop -= .65 * ink(kind.y);
#endif
  o = vec4(c * stop, c);
}`;
export const THREAD_F = `${HEAD}${COVER}
uniform sampler2D shade, pile; uniform float threadR, sheen;
void main() {
  float c = cover(wide.x, wide.y, wide.z); if (c < .0004) discard; vec3 p = at.xyz / at.w, K = ink(kind.y), T = dir;
  vec3 L = lamp - p; float r2 = dot(L, L); L /= sqrt(r2); vec3 V = normalize(eye - p), Vp = normalize(V - T * dot(T, V)), S = cross(Vp, T);
  float big = smoothstep(.7, 1.7, wide.y) * real, t = clamp(wide.x / max(wide.y, .3), -1., 1.); vec3 N = S * t + Vp * sqrt(max(0., 1. - t * t));
  float lp = length(L - T * dot(T, L)), round_ = max(0., dot(N, L)), body = mix(.39 * (lp + dot(Vp, L)), round_, big);
  /* two plies twisted together, seen only from close up */
  float turn = dot(p, T) / (threadR * 7.) + t * .33, ply = abs(fract(turn) * 2. - 1.); body *= mix(1., .55 + .6 * smoothstep(.0, .55, ply), big);
  vec3 H = normalize(L + V); float th = dot(T, H) + (ply - .5) * .1 * big, gloss = pow(max(0., 1. - th * th), 70.) + .16 * pow(max(0., 1. - th * th), 9.), ridge = mix(.41, pow(max(0., dot(N, normalize(H - T * dot(T, H)))), 9.) * (.5 + .5 * ply), big);
  /* thread higher in the pile is in the light, thread below it is in the shade of what was wound later */
  vec3 lit = pow(max(texture(shade, toPx(toCam(thrown(p))) / size).rgb, .001), vec3(1. - kind.x)), open = pow(max(textureLod(pile, p.xy / (2. * boardR) + .5, 3.2).rgb, .001), vec3(1. - kind.x));
  vec3 sun = lampTint * power / r2 * lit, seen = K * (sun * body * 1.25 + sky * open * .85) + sun * gloss * ridge * sheen + sky * .012;
  o = vec4(mix(K, seen, real) * c, c);
}`;
export const NAIL_F = `${HEAD}${COVER}
uniform sampler2D shade; uniform float threadR;
void main() {
  float d = off(), c = cover(d, wide.y, wide.z); if (c < .002 || wide.y <= 0.) discard; vec3 p = at.xyz / at.w, V = normalize(eye - p), N, col; vec3 L = lamp - p; float r2 = dot(L, L); L /= sqrt(r2);
  vec3 S = normalize(cross(V, dir)), F = normalize(V - dir * dot(V, dir)); float t = clamp(wide.x / wide.y, -1., 1.);
  if (kind.y > 8.) { vec3 q = (right * along + up * wide.x) / wide.y; N = normalize(vec3(0., 0., 1.) + q * (.12 + .9 * smoothstep(.45, 1., length(q)))); }
  else N = S * t + F * sqrt(max(0., 1. - t * t));
  vec3 sun = lampTint * power / r2, H = normalize(L + V), R = reflect(-V, N); float nl = max(0., dot(N, L)), nh = max(0., dot(N, H));
  if (kind.y > .5 && kind.y < 8.) { float ring = fract(p.z / (threadR * 2.)); vec3 K = ink(kind.y > 3.5 ? 1. + step(.5, fract(sin(floor(p.z / (threadR * 2.)) * 91.7 + floor(p.x + p.y)) * 437.)) : kind.y - 1.); col = K * (sun * nl * 1.2 + sky * .7) * (.45 + .75 * sin(ring * 3.1416)) + sun * pow(nh, 24.) * .12; }
  else { /* steel: it mirrors a dim room with one lamp in it */
    float room = smoothstep(-.35, .9, R.y), rim = smoothstep(.35, .0, R.z); col = vec3(.62, .6, .58) * (sky * mix(.1, 1.5, room) + sun * (.05 + .1 * nl)) * (1. - .75 * rim) + sun * vec3(.95, .9, .82) * (pow(nh, 260.) * 3. + pow(nh, 26.) * .3);
    if (kind.y < .5) col *= smoothstep(-1., 7., p.z); }
  o = vec4(mix(vec3(.042, .037, .033), col, real) * c, c);
}`;

export const FULL_V = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;
/** Hand-laid plaster, made once: slope in x and y, height, and the slow change of colour. It repeats without a seam. */
export const PLASTER_F = `#version 300 es
precision highp float; out vec4 o; uniform vec2 size;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p, vec2 n) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); vec2 j = mod(i + 1., n); i = mod(i, n); return mix(mix(hash(i), hash(vec2(j.x, i.y)), f.x), mix(hash(vec2(i.x, j.y)), hash(j), f.x), f.y); }
float layers(vec2 p, vec2 n, int k, float less) { float s = 0., a = .5; for (int i = 0; i < k; i++) { s += a * noise(p * n, n); n *= 2.; a *= less; } return s; }
/* broad waves left by the hand, faint pulls of the trowel both ways, and sand */
float tall(vec2 p) { float pull = noise(p * 3. + 7., vec2(3.)); return layers(p, vec2(3.), 5, .36) * .62 + layers(p, vec2(5., 37.), 3, .45) * .015 * pull + layers(p + .5, vec2(31., 6.), 3, .45) * .013 * (1. - pull) + layers(p, vec2(170.), 2, .6) * .0085; }
void main() { vec2 p = gl_FragCoord.xy / size; float e = 1. / size.x, h = tall(p); vec2 s = vec2(tall(p + vec2(e, 0.)) - h, tall(p + vec2(0., e)) - h) / e; o = vec4(s * .16 + .5, h, layers(p + 3.3, vec2(3.), 6, .55)); }`;
/** The wall, the board on it and the one thing that gives scale: a light switch at its usual height. */
export const ROOM_F = `${HEAD}
uniform sampler2D shade, pile, plaster; out vec4 o; const float THICK = 18., GAP = 22.;
vec3 light(vec3 p, vec3 N, float seen) { vec3 L = lamp - p; float r2 = dot(L, L); return lampTint * power / r2 * max(0., dot(N, L) / sqrt(r2)) * seen; }
float boxy(vec2 p, vec2 b, float r) { p = abs(p) - b + r; return length(max(p, 0.)) + min(max(p.x, p.y), 0.) - r; }
/* How much of the lamp a point on the wall can see past the board. */
float past(vec3 p) { vec2 a = p.xy + (lamp.xy - p.xy) * (GAP - THICK) / (lamp.z + GAP), b = p.xy + (lamp.xy - p.xy) * GAP / (lamp.z + GAP), d = b - a; float t = clamp(-dot(a, d) / max(dot(d, d), 1e-4), 0., 1.), soft = lampR * mix(GAP - THICK, GAP, t) / lamp.z + .8; return smoothstep(-1., 1., (length(a + d * t) - boardR) / soft); }
vec3 wall(vec3 p, float mm) {
  /* laid twice at odd angles, so the pulls of the trowel do not line up like cloth */
  const mat2 A = mat2(.848, .53, -.53, .848), B = mat2(-.33, .944, -.944, -.33); vec4 a = texture(plaster, A * p.xy / 1500.), b = texture(plaster, B * p.xy / 410. + .3); vec2 s = (a.xy - .502) * A + (b.xy - .502) * B * .75;
  vec3 N = normalize(vec3(-s * .62, 1.)), K = vec3(.235, .132, .086) * (.86 + .26 * (a.w - .5) + .16 * (b.w - .5));
  float edge = length(p.xy) - boardR, near = 1. - .62 * exp(-max(edge, 0.) / 11.) - .16 * exp(-max(edge, 0.) / 60.), seen = past(p);
  vec2 q = p.xy - vec2(690., -300.); float sw = boxy(q, vec2(43.), 7.), sh = boxy(q - (p.xy - lamp.xy) * 9. / lamp.z, vec2(43.), 7.);
  seen *= mix(1., smoothstep(-1.5, 3.5, sh), .85); near *= 1. - .4 * exp(-max(sw, 0.) / 5.);
  vec3 c = K * (light(p, N, seen) + sky * near * (.75 + .25 * N.y));
  if (sw < 2.) { float rock = boxy(q, vec2(15., 27.), 3.), e = smoothstep(-3., 0., sw) + .8 * smoothstep(1.6, 0., abs(rock)) * sign(rock); vec3 M = normalize(vec3(normalize(q + 1e-3) * e * .8 + vec2(0., rock < 0. ? .16 : 0.), 1.)); vec3 P = vec3(p.xy, -GAP + 9.); c = mix(vec3(.74, .7, .61) * (light(P, M, 1.) + sky * .9) * (1. - .5 * smoothstep(1.3, .2, abs(rock))), c, smoothstep(-.6 * mm, .6 * mm, sw)); }
  return c;
}
void main() {
  vec2 f = (gl_FragCoord.xy - lens.yz) / lens.x; vec3 rd = right * f.x + up * f.y + fwd; float t = -eye.z / rd.z, k = lens.x / t; vec3 p = eye + rd * t; float r = length(p.xy), in_ = smoothstep(-.75, .75, (boardR - r) * k); vec3 c = vec3(0.);
  if (in_ < 1.) {
    vec3 q = eye + rd * (-GAP - eye.z) / rd.z; c = wall(q, 1. / k);
    /* the edge of the board, seen when the eye is off to one side */
    float A = dot(rd.xy, rd.xy), B = dot(rd.xy, eye.xy), C = dot(eye.xy, eye.xy) - boardR * boardR, D = B * B - A * C;
    if (C > 0. && D > 0.) { vec3 s = eye + rd * (-B - sqrt(D)) / A; if (s.z < 0.) { vec3 N = vec3(s.xy / boardR, 0.), e = vec3(.6, .5, .37) * (light(s, N, 1.) + sky * .45 * (1. + s.z / 30.)); c = mix(c, e, smoothstep(-.6, .6, (s.z + THICK) * k * abs(N.x * f.x + N.y * f.y) + .5) * step(-THICK, s.z)); } }
  }
  if (in_ > 0.) {
    vec2 g = texture(plaster, p.xy / 90.).xy - .502; float lip = smoothstep(boardR - 1.6, boardR, r); vec3 N = normalize(vec3(p.xy / max(r, 1.) * lip * .9 - g * .05, 1.)), V = normalize(eye - p), H = normalize(normalize(lamp - p) + V);
    vec3 shut = texture(shade, gl_FragCoord.xy / size).rgb, open = textureLod(pile, p.xy / (2. * boardR) + .5, 3.2).rgb, sun = light(p, N, 1.) * shut;
    vec3 b = BOARD * (sun + sky * open) + sun * .05 * pow(max(0., dot(N, H)), 50.); c = mix(c, mix(BOARD, b, real), in_);
  }
  o = vec4(c, 1.);
}`;
/** To the screen. `blue` keeps only the blue light, the same way the flat picture shows the hidden person. `veil` is how far the room has spread over the page. */
export const SHOW_F = `#version 300 es
precision highp float; uniform sampler2D scene; uniform vec2 size; uniform vec3 disc; uniform float blue, veil, real, dot_, seed; out vec4 o;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec3 c = texelFetch(scene, ivec2(gl_FragCoord.xy), 0).rgb; c = mix(c, c.b * 1.12 * vec3(.45, .62, 1.), blue);
  vec2 q = gl_FragCoord.xy / size - .5; c *= 1. - real * .5 * dot(q, q); vec3 hi = max(c - .82, 0.); c = min(c, .82) + hi / (1. + hi * 3.6 * real);
  c = pow(max(c, 0.), vec3(1. / 2.2)); c += (hash(gl_FragCoord.xy + seed) + hash(gl_FragCoord.xy + 71.7) - 1.) * mix(.5 / 255., .011, real);
  float r = distance(gl_FragCoord.xy, disc.xy), far = mix(disc.z, length(size) * 1.25, veil), soft = max(1., veil * length(size) * .3), a = max(smoothstep(-.8, .8, disc.z - r), veil >= 1. ? 1. : smoothstep(soft, -soft, r - far + soft) * smoothstep(0., .02, veil));
  /* the shadow the flat ring has on the floor */
  float s = .5 * smoothstep(1., -1., (distance(gl_FragCoord.xy, disc.xy - vec2(0., 10. * dot_)) - disc.z) / (20. * dot_)) * (1. - real);
  o = vec4(clamp(c, 0., 1.) * a + vec3(.196, .031, .012) * s * (1. - a), a + s * (1. - a));
}`;
