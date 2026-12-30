import"./chunk-nzydps6g.js";var s=`#version 300 es
precision highp float; precision highp int;
uniform vec3 eye, right, up, fwd, lens, lamp, lampTint, sky; uniform float lampR, power, rise, real, aperture, focus, boardR; uniform vec2 size;
vec3 toCam(vec3 p) { p -= eye; return vec3(dot(p, right), dot(p, up), dot(p, fwd)); }
vec2 toPx(vec3 c) { return c.xy / c.z * lens.x + lens.yz; }
/* Where the lamp throws the shadow of p on the board. */
vec3 thrown(vec3 p) { return vec3(p.xy + (p.xy - lamp.xy) * p.z / (lamp.z - p.z), 0.); }
const vec3 BOARD = vec3(.93, .915, .88);
vec3 ink(float k) { return k < .5 ? vec3(.012, .011, .01) : k < 1.5 ? vec3(.03, .055, .65) : vec3(.92, .7, .049); }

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
}`;var $j=`#version 300 es
precision highp float; precision highp int;
uniform vec3 eye, right, up, fwd, lens, lamp, lampTint, sky; uniform float lampR, power, rise, real, aperture, focus, boardR; uniform vec2 size;
vec3 toCam(vec3 p) { p -= eye; return vec3(dot(p, right), dot(p, up), dot(p, fwd)); }
vec2 toPx(vec3 c) { return c.xy / c.z * lens.x + lens.yz; }
/* Where the lamp throws the shadow of p on the board. */
vec3 thrown(vec3 p) { return vec3(p.xy + (p.xy - lamp.xy) * p.z / (lamp.z - p.z), 0.); }
const vec3 BOARD = vec3(.93, .915, .88);
vec3 ink(float k) { return k < .5 ? vec3(.012, .011, .01) : k < 1.5 ? vec3(.03, .055, .65) : vec3(.92, .7, .049); }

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

void main() {
  float c = cover(off(), wide.y, wide.z); vec3 stop = vec3(1.);
#ifndef NAIL
  stop -= .65 * ink(kind.y);
#endif
  o = vec4(c * stop, c);
}`,Dj=`#version 300 es
precision highp float; precision highp int;
uniform vec3 eye, right, up, fwd, lens, lamp, lampTint, sky; uniform float lampR, power, rise, real, aperture, focus, boardR; uniform vec2 size;
vec3 toCam(vec3 p) { p -= eye; return vec3(dot(p, right), dot(p, up), dot(p, fwd)); }
vec2 toPx(vec3 c) { return c.xy / c.z * lens.x + lens.yz; }
/* Where the lamp throws the shadow of p on the board. */
vec3 thrown(vec3 p) { return vec3(p.xy + (p.xy - lamp.xy) * p.z / (lamp.z - p.z), 0.); }
const vec3 BOARD = vec3(.93, .915, .88);
vec3 ink(float k) { return k < .5 ? vec3(.012, .011, .01) : k < 1.5 ? vec3(.03, .055, .65) : vec3(.92, .7, .049); }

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
}`,Oj=`#version 300 es
precision highp float; precision highp int;
uniform vec3 eye, right, up, fwd, lens, lamp, lampTint, sky; uniform float lampR, power, rise, real, aperture, focus, boardR; uniform vec2 size;
vec3 toCam(vec3 p) { p -= eye; return vec3(dot(p, right), dot(p, up), dot(p, fwd)); }
vec2 toPx(vec3 c) { return c.xy / c.z * lens.x + lens.yz; }
/* Where the lamp throws the shadow of p on the board. */
vec3 thrown(vec3 p) { return vec3(p.xy + (p.xy - lamp.xy) * p.z / (lamp.z - p.z), 0.); }
const vec3 BOARD = vec3(.93, .915, .88);
vec3 ink(float k) { return k < .5 ? vec3(.012, .011, .01) : k < 1.5 ? vec3(.03, .055, .65) : vec3(.92, .7, .049); }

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
}`,o=`#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`,Mj=`#version 300 es
precision highp float; out vec4 o; uniform vec2 size;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p, vec2 n) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); vec2 j = mod(i + 1., n); i = mod(i, n); return mix(mix(hash(i), hash(vec2(j.x, i.y)), f.x), mix(hash(vec2(i.x, j.y)), hash(j), f.x), f.y); }
float layers(vec2 p, vec2 n, int k, float less) { float s = 0., a = .5; for (int i = 0; i < k; i++) { s += a * noise(p * n, n); n *= 2.; a *= less; } return s; }
/* broad waves left by the hand, faint pulls of the trowel both ways, and sand */
float tall(vec2 p) { float pull = noise(p * 3. + 7., vec2(3.)); return layers(p, vec2(3.), 5, .36) * .62 + layers(p, vec2(5., 37.), 3, .45) * .015 * pull + layers(p + .5, vec2(31., 6.), 3, .45) * .013 * (1. - pull) + layers(p, vec2(170.), 2, .6) * .0085; }
void main() { vec2 p = gl_FragCoord.xy / size; float e = 1. / size.x, h = tall(p); vec2 s = vec2(tall(p + vec2(e, 0.)) - h, tall(p + vec2(0., e)) - h) / e; o = vec4(s * .16 + .5, h, layers(p + 3.3, vec2(3.), 6, .55)); }`,Tj=`#version 300 es
precision highp float; precision highp int;
uniform vec3 eye, right, up, fwd, lens, lamp, lampTint, sky; uniform float lampR, power, rise, real, aperture, focus, boardR; uniform vec2 size;
vec3 toCam(vec3 p) { p -= eye; return vec3(dot(p, right), dot(p, up), dot(p, fwd)); }
vec2 toPx(vec3 c) { return c.xy / c.z * lens.x + lens.yz; }
/* Where the lamp throws the shadow of p on the board. */
vec3 thrown(vec3 p) { return vec3(p.xy + (p.xy - lamp.xy) * p.z / (lamp.z - p.z), 0.); }
const vec3 BOARD = vec3(.93, .915, .88);
vec3 ink(float k) { return k < .5 ? vec3(.012, .011, .01) : k < 1.5 ? vec3(.03, .055, .65) : vec3(.92, .7, .049); }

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
}`,Vj=`#version 300 es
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
}`;var m=Math.tan(Math.PI/12),a=1024,jj=1024,Wj=34,Hj=[1.03,0.985,0.9],Lj=[0.27,0.285,0.32],Cj=640;class Kj{canvas;threadMm;boardMm;gl;progs={};quad;thread;nail;counts;shade;scene;pile;plaster;w=0;h=0;constructor(j,C,X,Q){this.canvas=j;this.threadMm=X;this.boardMm=Q;let J=j.getContext("webgl2",{antialias:!1,depth:!1,stencil:!1,alpha:!0,powerPreference:"high-performance"});if(!J||!(J.getExtension("EXT_color_buffer_float")??J.getExtension("EXT_color_buffer_half_float")))throw Error("No WebGL2");this.gl=J;let P=`#define NAIL
`,M=`#define SHADOW
`;for(let[F,x,v,_]of[["thread",s,Dj,""],["nail",s,Oj,P],["threadShadow",s,$j,M],["nailShadow",s,$j,P+M],["room",o,Tj,""],["plaster",o,Mj,""],["show",o,Vj,""]])this.progs[F]=Sj(J,x,v,_);this.quad=J.createVertexArray(),this.thread=this.ribbons(C.threads),this.nail=this.ribbons(C.nails),this.counts=[C.threads.length/8,C.nails.length/8],J.disable(J.DEPTH_TEST),this.plaster=new e(J,jj,jj,J.RGBA8,!0,!0),this.into(this.plaster),this.use("plaster"),this.full(),this.plaster.shrink(),this.pile=new e(J,a,a,J.RGBA16F,!0),this.w=this.h=a;let D=1e5,I={away:D,x:0,y:0,yaw:0,pitch:0,shift:[0,0],lamp:[0,0,D],real:0,rise:0,veil:1,blue:0};this.shadows(I,this.pile,a*D/Q),this.pile.shrink(),this.w=this.h=0}ribbons(j){let C=this.gl,X=C.createVertexArray();return C.bindVertexArray(X),C.bindBuffer(C.ARRAY_BUFFER,C.createBuffer()),C.bufferData(C.ARRAY_BUFFER,j,C.STATIC_DRAW),[3,3,2].forEach((Q,J)=>{C.enableVertexAttribArray(J),C.vertexAttribPointer(J,Q,C.FLOAT,!1,32,J*12),C.vertexAttribDivisor(J,1)}),X}use(j){let C=this.progs[j];return this.gl.useProgram(C.p),this.gl.uniform2f(C.at("size"),this.w||jj,this.h||jj),C.at}into(j){let C=this.gl;C.bindFramebuffer(C.FRAMEBUFFER,j?.frame??null),C.viewport(0,0,j?.w??this.w,j?.h??this.h)}full(){this.gl.bindVertexArray(this.quad),this.gl.drawArrays(this.gl.TRIANGLES,0,3)}see(j,C){let X=this.gl;C.forEach(([Q,J],P)=>{X.activeTexture(X.TEXTURE0+P),X.bindTexture(X.TEXTURE_2D,J.tex),X.uniform1i(j(Q),P)})}look(j,C,X){let Q=this.gl,J=this.use(j),P=Math.cos(C.yaw),M=Math.sin(C.yaw),D=Math.cos(C.pitch),I=Math.sin(C.pitch),F=[-M*D,-I,-P*D],x=[-M*I,D,-P*I],v=this.w/(this.css||this.w),_=(V,R)=>Q.uniform3f(J(V),...R),W=(V,R)=>Q.uniform1f(J(V),R);_("fwd",F),_("up",x),_("right",[P,0,-M]),_("eye",[C.x-F[0]*C.away,C.y-F[1]*C.away,-F[2]*C.away]),_("lens",[X,this.w/2+C.shift[0]*v,this.h/2-C.shift[1]*v]);let[E,O,B]=C.lamp,Z=Math.hypot(E-C.x,O-C.y,B)**3/B,N=(0.78-0.13*C.blue)*Cj*Cj*(Z/(Cj*Cj))**0.72,T=(V,R,H=C.blue)=>[V[0]+(R-V[0])*H,V[1]+(R-V[1])*H,V[2]+(R-V[2])*H];return _("lamp",C.lamp),_("lampTint",T(Hj,1)),_("sky",T(Lj,0.46)),W("lampR",Wj*(1+1.8*C.blue)),W("sheen",0.4-0.26*C.blue),W("power",N),W("rise",C.rise),W("real",C.real),W("boardR",this.boardMm/2),W("threadR",this.threadMm/2),W("aperture",1.15*C.real),W("focus",C.away-7*C.rise),J}strands(j,C){this.gl.bindVertexArray(j),this.gl.drawArraysInstanced(this.gl.TRIANGLE_STRIP,0,4,C)}shadows(j,C,X){let Q=this.gl;if(this.into(C),Q.clearColor(1,1,1,1),Q.clear(Q.COLOR_BUFFER_BIT),Q.enable(Q.BLEND),Q.blendFunc(Q.ZERO,Q.ONE_MINUS_SRC_COLOR),this.look("threadShadow",j,X),this.strands(this.thread,this.counts[0]),j.rise)this.look("nailShadow",j,X),this.strands(this.nail,this.counts[1]);Q.disable(Q.BLEND)}css=0;size(j,C,X){let Q=Math.round(j*X),J=Math.round(C*X),P=this.gl;if(this.css=j,Q===this.w&&J===this.h)return;this.w=this.canvas.width=Q,this.h=this.canvas.height=J,this.shade?.free(),this.scene?.free(),this.shade=new e(P,Q,J,P.RGBA16F),this.scene=new e(P,Q,J,P.RGBA16F)}draw(j){let C=this.gl,X=this.h/2/m;if(C.isContextLost())return;this.shadows(j,this.shade,X),this.into(this.scene),this.see(this.look("room",j,X),[["shade",this.shade],["pile",this.pile],["plaster",this.plaster]]),this.full(),C.enable(C.BLEND),C.blendFunc(C.ONE,C.ONE_MINUS_SRC_ALPHA),this.see(this.look("thread",j,X),[["shade",this.shade],["pile",this.pile]]),this.strands(this.thread,this.counts[0]),this.see(this.look("nail",j,X),[["shade",this.shade]]),this.strands(this.nail,this.counts[1]),C.disable(C.BLEND),this.into(null);let Q=this.use("show"),J=this.w/this.css;this.see(Q,[["scene",this.scene]]),C.uniform3f(Q("disc"),this.w/2+j.shift[0]*J-j.x*X/j.away,this.h/2-j.shift[1]*J-j.y*X/j.away,this.boardMm/2*X/j.away),C.uniform1f(Q("blue"),j.blue),C.uniform1f(Q("veil"),j.veil),C.uniform1f(Q("real"),j.real),C.uniform1f(Q("dot_"),J),C.uniform1f(Q("seed"),0),this.full()}close(){this.gl.getExtension("WEBGL_lose_context")?.loseContext(),this.canvas.width=this.canvas.height=0}}class e{gl;w;h;tex;frame;constructor(j,C,X,Q,J=!1,P=!1){this.gl=j;this.w=C;this.h=X;this.tex=j.createTexture(),this.frame=j.createFramebuffer(),j.bindTexture(j.TEXTURE_2D,this.tex),j.texStorage2D(j.TEXTURE_2D,J?Math.floor(Math.log2(C))+1:1,Q,C,X);let M=P?j.REPEAT:j.CLAMP_TO_EDGE;j.texParameteri(j.TEXTURE_2D,j.TEXTURE_MIN_FILTER,J?j.LINEAR_MIPMAP_LINEAR:j.LINEAR),j.texParameteri(j.TEXTURE_2D,j.TEXTURE_WRAP_S,M),j.texParameteri(j.TEXTURE_2D,j.TEXTURE_WRAP_T,M);let D=j.getExtension("EXT_texture_filter_anisotropic");if(P&&D)j.texParameterf(j.TEXTURE_2D,D.TEXTURE_MAX_ANISOTROPY_EXT,8);if(j.bindFramebuffer(j.FRAMEBUFFER,this.frame),j.framebufferTexture2D(j.FRAMEBUFFER,j.COLOR_ATTACHMENT0,j.TEXTURE_2D,this.tex,0),j.checkFramebufferStatus(j.FRAMEBUFFER)!==j.FRAMEBUFFER_COMPLETE)throw Error("No room on the graphics card")}shrink(){this.gl.bindTexture(this.gl.TEXTURE_2D,this.tex),this.gl.generateMipmap(this.gl.TEXTURE_2D)}free(){this.gl.deleteTexture(this.tex),this.gl.deleteFramebuffer(this.frame)}}function Sj(j,C,X,Q){let J=j.createProgram(),P=[[j.VERTEX_SHADER,C],[j.FRAGMENT_SHADER,X]].map(([D,I])=>{let F=j.createShader(D);return j.shaderSource(F,I.replace(`
`,`
${Q}`)),j.compileShader(F),j.attachShader(J,F),F});if(j.linkProgram(J),!j.getProgramParameter(J,j.LINK_STATUS))throw Error(`Shader: ${P.map((D)=>j.getShaderInfoLog(D)).join("")}${j.getProgramInfoLog(J)}`);P.forEach((D)=>j.deleteShader(D));let M=new Map;return{p:J,at:(D)=>{if(!M.has(D))M.set(D,j.getUniformLocation(J,D));return M.get(D)}}}var i={tall:12,r:0.75,head:1.2};function Fj(j,C){let X=C.nails.map(([O,B])=>[(O-0.5)*C.boardMm,(0.5-B)*C.boardMm]),Q=new Uint16Array(X.length),J=new Uint8Array(X.length),P={path:j.path,i:0,z:1.8,ink:j.second?1:0},M={path:j.second?.path??[],i:0,z:1.8,ink:2},D=j.second?.runs??[{colour:"blue",lines:j.path.length-1}],I=D.reduce((O,B)=>O+B.lines,0);for(let O of[P.path,M.path])for(let B of O)Q[B]++;let F=Math.min(C.threadMm,8.399999999999999/Math.max(1,...Q)),x=i.r+C.threadMm/2;Q.fill(0);let v=(O,B)=>{let Z=X[O[B-1]??O[B]],N=X[O[B]],T=X[O[B+1]??O[B]];return(N[0]-Z[0])*(T[1]-N[1])-(N[1]-Z[1])*(T[0]-N[0])>=0?x:-x},_=new Float32Array(I*8),W=0;for(let O of D)for(let B=0,Z=O.colour==="yellow"?M:P;B<O.lines;B++,W++){let N=Z.i++,T=X[Z.path[N]],V=X[Z.path[N+1]],R=Math.hypot(V[0]-T[0],V[1]-T[1])||1,H=(V[1]-T[1])/R,u=-(V[0]-T[0])/R,y=v(Z.path,N),r=v(Z.path,N+1),n=Z.z,$=Z.path[N+1];J[$]=!Q[$]||J[$]===Z.ink?Z.ink:3,Z.z=1.8+F*++Q[$],_.set([T[0]+H*y,T[1]+u*y,n,V[0]+H*r,V[1]+u*r,Z.z,W/Math.max(1,I-1),Z.ink],W*8)}let E=new Float32Array(X.flatMap(([O,B],Z)=>[O,B,0,O,B,i.tall,i.r,0,O,B,1.8-C.threadMm/2,O,B,1.8+F*Q[Z]+C.threadMm/2,Q[Z]?x+C.threadMm/2:0,1+J[Z],O,B,i.tall,O,B,i.tall,i.head,9]));return{threads:_,nails:E}}var h=62,Gj=4600,Ej=5200,xj=1250,zj=34,S=(j,C,X)=>Math.max(C,Math.min(X,j)),Ij=(j)=>j*j*j*(j*(j*6-15)+10),c=(j,C,X)=>Ij(S((j-C)/(X-C),0,1)),w=(j,C,X)=>j+(C-j)*X;function A(j,C,...X){let Q=document.createElement(j);for(let J in C)Q.setAttribute(J,C[J]);return Q.append(...X),Q}function hj(j){let C=(G)=>G.toLocaleString("en-IN"),X=!!j.plan.second,Q=Fj(j.plan,j.wish),J=A("canvas",{"aria-hidden":"true"}),P=A("div",{class:"glow","aria-hidden":"true"}),M=new Kj(J,Q,j.wish.threadMm,j.wish.boardMm),D=A("div",{class:"stage",tabindex:"0",role:"application","aria-label":`The portrait as a real object: a round white board on a plaster wall, with ${j.wish.nails.length} nails and ${C(Q.threads.length/8)} lengths of ${X?"blue and yellow":"black"} thread. Arrow keys move the lamp. Plus steps closer, minus steps back. Escape leaves.`},J,P),I=A("input",{type:"range",min:"0",max:"1000","aria-label":"How far away you stand"}),F=A("p",{class:"hint"},X?"Your pointer is the lamp. Scroll to step closer or back. Blue light shows who is hidden.":"Your pointer is the lamp. Scroll to step closer or back."),x=(G,q)=>{let Y=A("button",{class:"text",type:"button"},G);return Y.onclick=q,Y},v=x("",()=>{$.blue=$.blue>0.5?0:1,t(),O(),f()}),_=x("Save a picture",()=>void Rj()),W=A("div",{class:"bar"},x("Back",j.leave),A("label",{class:"steps"},A("span",{},"Closer"),I,A("span",{},"Further back")),...X?[v]:[],_),E=A("div",{id:"wall"},D,F,W),O=()=>{let G=$.blue>0.5;v.textContent=G?"White lamp":"Blue lamp",P.classList.toggle("cold",G)},B=innerWidth,Z=innerHeight,N=1,T={x:-0.42,y:0.5},V=0,R=0,H=!1,u=null,y=()=>j.wish.boardMm/2/m/Math.min(0.77,0.82*B/Z),r=()=>-Z*0.035,n=()=>{let G=j.from();return{...L,away:j.wish.boardMm*Z/2/m/Math.max(1,G.width),x:0,y:0,yaw:0,pitch:0,shift:[G.left+G.width/2-B/2,G.top+G.height/2-Z/2],real:0,rise:0,veil:0,blue:0}},$={away:y(),x:0,y:0,yaw:0,pitch:0,shift:[0,r()],lamp:[0,0,640],real:1,rise:1,veil:1,blue:j.blue?1:0},L={...$};function t(G=$){let q=G.away*m,Y=j.still?0:S(0.13*(y()/G.away)**0.35,0.05,0.3),U=Math.max(q*1.25,430)*(G.blue>0.5?0.6:1);G.lamp=[G.x+T.x*U*Math.max(1,B/Z)*0.85,G.y+T.y*U,S(q*1.6,500,1150)],G.yaw=T.x*Y,G.pitch=T.y*Y*0.75}function Jj(G,q){G=S(G,h,Gj);let Y=($.away-G)*m,U=1-c(Math.log(G/h)/Math.log(y()/h),0.25,1),K=j.wish.boardMm*0.48*U;if(q)$.x+=q.x*Y*B/Z,$.y+=q.y*Y;else if(Math.hypot($.x,$.y)<1&&G<$.away)$.y=zj*U;let z=Math.hypot($.x,$.y);if(z>K)$.x*=K/z,$.y*=K/z;$.away=G,$.shift=[0,r()*S(G/y(),0,1)],t(),Bj()}function Bj(){let G=1000*Math.log($.away/h)/Math.log(Gj/h),q=$.away<950?`${Math.round($.away/10)} centimetres away`:`${($.away/1000).toFixed(1)} metres away`;I.value=String(G),I.setAttribute("aria-valuetext",q)}let Qj=()=>{if(u&&!H)u=null,F.classList.add("on")},p=[],Xj=(G=N)=>M.size(B,Z,Math.min(devicePixelRatio||1,2,Math.sqrt(5200000/(B*Z)))*G);function f(){if(!V)R=0,V=requestAnimationFrame(Yj)}function Yj(G){let q=R?G-R:16;V=0;let Y=!1;if(u){u.t0||=G;let U=j.still?1:S((G-u.t0)/u.ms,0,1);if(L=u.at(U,u.from),U===1){let K=u.done;if(u=null,K(),H)return}Y=!0}else{let U=(k,d,l,uj)=>{if(Math.abs(d-k)<=uj||j.still)return d;return Y=!0,w(k,d,1-Math.exp(-Math.min(q,60)/l))},K=L,z=$,b=K.away*m/Z;L={away:Math.exp(U(Math.log(K.away),Math.log(z.away),170,0.0002)),x:U(K.x,z.x,170,b*0.1),y:U(K.y,z.y,170,b*0.1),yaw:U(K.yaw,z.yaw,190,0.0002),pitch:U(K.pitch,z.pitch,190,0.0002),shift:[U(K.shift[0],z.shift[0],170,0.05),U(K.shift[1],z.shift[1],170,0.05)],lamp:z.lamp.map((k,d)=>U(K.lamp[d],k,85,0.4)),real:U(K.real,1,260,0.002),rise:U(K.rise,1,260,0.002),veil:U(K.veil,1,260,0.002),blue:U(K.blue,z.blue,210,0.002)}}if(R&&Y){if(p.push(q),p.length===24){if(p.sort((U,K)=>U-K),p[12]>24&&N>0.5)N*=0.82;p.length=0}}else p.length=0;if(Xj(Y?N:1),M.draw(L),R=G,Y)V=requestAnimationFrame(Yj)}function _j(){let G=Math.log(200),q=n();L=q,u={t0:0,ms:Ej,from:q,done:()=>{F.classList.add("on")},at:(Y,U)=>{let K=$,z=c(Y,0.04,0.44),b=c(Y,0.46,1),k=z*(1-b),d=Math.exp(w(w(Math.log(U.away),G,z),Math.log(K.away),b)),l=c(Y,0.1,0.5);return{away:d,x:K.x*b,y:zj*k,yaw:K.yaw*l+0.2*k,pitch:K.pitch*l-0.1*k,shift:[U.shift[0]*(1-z),U.shift[1]*(1-z)+K.shift[1]*b],lamp:[K.lamp[0]-260*k,K.lamp[1],K.lamp[2]],real:c(Y,0.02,0.3),rise:c(Y,0.05,0.4),veil:c(Y,0.02,0.4),blue:U.blue+(K.blue-U.blue)*b}}},f()}function Nj(){if(H)return;H=!0,E.classList.remove("ready"),E.inert=!0;let G=n();u={t0:0,ms:xj,from:L,done:g,at:(q,Y)=>{let U=Ij(q),K={...Y};for(let z of["x","y","yaw","pitch","real","rise","blue"])K[z]=w(Y[z],G[z],U);return K.away=Math.exp(w(Math.log(Y.away),Math.log(G.away),U)),K.shift=[w(Y.shift[0],G.shift[0],U),w(Y.shift[1],G.shift[1],U)],K.veil=Y.veil*(1-c(q,0.35,1)),K}},j.still?g():f()}function g(){j.uncovered(),cancelAnimationFrame(V),qj.abort(),H=!0,E.remove(),J.removeEventListener("webglcontextlost",Uj),M.close()}let Uj=(G)=>{if(G.preventDefault(),H)return g();g(),j.lost()},qj=new AbortController,Zj=(G,q,Y={})=>addEventListener(G,q,{signal:qj.signal,...Y}),Pj=(G,q)=>{if(T={x:S(G/B*2-1,-1,1),y:S(1-q/Z*2,-1,1)},P.style.translate=`${G}px ${q}px`,t(),!u)f()};E.onpointermove=E.onpointerdown=(G)=>{if(!G.buttons||D.contains(G.target))Pj(G.clientX,G.clientY)},E.addEventListener("wheel",(G)=>{if(G.preventDefault(),H)return;Qj(),F.classList.add("used"),Jj($.away*Math.exp(S(G.deltaY*(G.deltaMode?30:1),-240,240)*(G.ctrlKey?0.008:0.0022)),T),f()},{passive:!1}),I.oninput=()=>{Qj(),F.classList.add("used"),Jj(h*(Gj/h)**(+I.value/1000)),f()},Zj("keydown",(G)=>{if(H||G.ctrlKey||G.metaKey||G.altKey)return;let q={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[G.key],Y={"+":0.8,"=":0.8,"-":1.25,_:1.25}[G.key];if(G.key==="Escape")G.preventDefault(),j.leave();else if(Y)G.preventDefault(),Qj(),F.classList.add("used"),Jj($.away*Y),f();else if(q&&G.target!==I)G.preventDefault(),Pj((S(T.x+q[0]*0.08,-1,1)+1)/2*B,(1-S(T.y+q[1]*0.1,-1,1))/2*Z)}),Zj("resize",()=>{B=innerWidth,Z=innerHeight,$.away=S($.away,h,Gj),$.shift=[0,r()*S($.away/y(),0,1)],t(),f()});for(let G of["drop","paste"])Zj(G,(q)=>{q.preventDefault(),q.stopImmediatePropagation()},{capture:!0});J.addEventListener("webglcontextlost",Uj);async function Rj(){let G=Math.min(3,Math.max(1,2160/Z));M.size(B,Z,G),M.draw(L);let q=new Promise((U)=>J.toBlob(U,"image/png"));Xj(1),M.draw(L);let Y=await q;if(Y)j.save(Y),_.textContent="Saved to your downloads",setTimeout(()=>{_.textContent="Save a picture"},2600)}O(),t(),Bj(),document.body.append(E),P.style.translate=`${(T.x+1)/2*B}px ${(1-T.y)/2*Z}px`;try{L=n(),L.blue=j.blue?1:0,Xj(),M.draw({...$}),M.draw(L)}catch(G){throw g(),G}if(j.covered(),j.still)L={...$},F.classList.add("on"),f();else _j();return E.classList.add("ready"),D.focus({preventScroll:!0}),{close:Nj}}export{hj as openWall};
