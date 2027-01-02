// The pictures of the sculpture in its room. Lengths are millimetres from the middle of the ball, y up, and light is linear.
// As on the wall view, no strand is ever sampled as there or not there: each ribbon's share of a pixel is worked out exactly, so nothing shimmers.
import { ROOM } from "./light.ts";
const num = (v: number) => v.toFixed(1);
const HEAD = `#version 300 es
precision highp float; precision highp int;
uniform vec3 eye, right, up, fwd, lens, lamp, lampTint, skyTint, sunDir, dye; uniform float night, aperture, focus, flip; uniform vec2 size; uniform vec4 lampView;
/* The torch points at the ball and lights little else. */
float beam(vec3 p) { vec3 f = normalize(-lamp), q = p - lamp; float z = dot(q, f); return z < 1. ? 0. : smoothstep(1.34, 1.13, length(q - f * z) / z / lampView.x); }
const float FLOOR = ${num(ROOM.floor)}, CEIL = ${num(ROOM.ceiling)}, WALL = ${num(ROOM.wall)}, SKY = ${num(ROOM.sky)};
vec3 toCam(vec3 p) { p -= eye; return vec3(dot(p, right), dot(p, up), dot(p, fwd)); }
vec2 toPx(vec3 c) { return c.xy / c.z * lens.x + lens.yz; }
`;
/** Light that reaches a place from all round: rows of numbers from light.ts, by place along floor, wall and ceiling. */
const SETTLED = `
uniform sampler2D day, lampSettled;
vec3 settled(sampler2D t, float u, float v) { return texture(t, vec2(u, v)).rgb; }
float along_(vec3 p) { float r = length(p.xz); const float T = 1. / 3., E = .5 / 96.; return p.y < FLOOR + 1. ? clamp(r / WALL * T, E, T - E) : p.y > CEIL - 1. ? clamp(2. * T + (r - SKY) / (WALL - SKY) * T, 2. * T + E, 1. - E) : clamp(T + (p.y - FLOOR) / (CEIL - FLOOR) * T, T + E, 2. * T - E); }
`;
/** One ribbon for each strand, always facing the eye. `half_` draws only what is further than the middle of the ball (-1), nearer (1), or everything (0). */
export const STRAND_V = `${HEAD}${SETTLED}
layout(location=0) in vec3 a; layout(location=1) in vec3 b; layout(location=2) in vec2 what; uniform float half_, soften, spin;
out vec3 at; out vec3 wide; out float along; flat out vec3 dir; flat out float kind; flat out float len; flat out vec3 mid; out vec3 tint;
#ifdef THIN
/* A thread thinner than a pixel is lit once at each end, not at every pixel: it looks the same and costs far less. */
vec3 cotton(vec3 p, vec3 T, vec3 E) { vec3 V = normalize(E - p), L = lamp - p, up_ = normalize(vec3(0., CEIL, 0.) - p); float r2 = dot(L, L); L /= sqrt(r2); vec3 H = normalize(L + V), U = normalize(up_ + V); float lp = length(L - T * dot(T, L)), th = dot(T, H), tu = dot(T, U);
  vec3 sun = lampTint / r2 * night * beam(p), air = (textureLod(day, vec2(.5, .25), 0.).rgb * 1.6 + textureLod(day, vec2(.5, .75), 0.).rgb * 2.) * (1. - night) + textureLod(lampSettled, vec2(.5), 0.).rgb * 2. * night;
  return dye * (sun * .7 * lp + air) + sun * (pow(max(0., 1. - th * th), 60.) + .15 * pow(max(0., 1. - th * th), 8.)) * .02 + air * pow(max(0., 1. - tu * tu), 24.) * .012; }
#endif
void main() {
  vec3 A = a, B = b; mid = (a + b) * .5; if (spin != 0. && what.y < 3.5) { float c = cos(spin), s = sin(spin); A.xz = vec2(c * a.x + s * a.z, c * a.z - s * a.x); B.xz = vec2(c * b.x + s * b.z, c * b.z - s * b.x); } if (flip > .5) { A.y = 2. * FLOOR - A.y; B.y = 2. * FLOOR - B.y; } kind = what.y; dir = normalize(B - A);
  vec3 ca = toCam(A), cb = toCam(B); const float NEAR = 12.; gl_Position = vec4(2., 2., 2., 1.); at = A; wide = vec3(0., 0., 1.); along = len = 0.;
  if (half_ != 0. && ((ca.z + cb.z) * .5 - dot(-eye, fwd)) * half_ > 0.) return;
  if (ca.z < NEAR && cb.z < NEAR) return;
  if (ca.z < NEAR) { float t = (NEAR - ca.z) / (cb.z - ca.z); ca = mix(ca, cb, t); A = mix(A, B, t); } else if (cb.z < NEAR) { float t = (NEAR - cb.z) / (ca.z - cb.z); cb = mix(cb, ca, t); B = mix(B, A, t); }
  vec2 pa = toPx(ca), pb = toPx(cb), d = pb - pa; len = length(d); d = len > 1e-3 ? d / len : vec2(1., 0.);
  float e = float(gl_VertexID & 1), s = float(gl_VertexID & 2) - 1., z = mix(ca.z, cb.z, e), h = what.x * lens.x / z, blur = aperture * lens.x * abs(1. / z - 1. / focus) + soften * lens.x * (1. / z - 1. / (z + 3200.)), R = 1.1 * sqrt(1. + blur * blur), out_ = h + R;
  vec2 p = mix(pa, pb, e) + vec2(-d.y, d.x) * s * out_; along = e * len;
  if (kind > .5) { p += d * (e * 2. - 1.) * out_; along += (e * 2. - 1.) * out_; }
  at = mix(A, B, e); wide = vec3(s * out_, h, R); gl_Position = vec4(p / size * 2. - 1., 0., 1.); tint = vec3(0.);
#ifdef THIN
  vec3 P = at, T = dir, E = eye; if (flip > .5) { P.y = 2. * FLOOR - P.y; T.y = -T.y; E.y = 2. * FLOOR - E.y; } tint = cotton(P, T, E);
#endif
}`;
const COVER = `
in vec3 at; in vec3 wide; in float along; flat in vec3 dir; flat in float kind; flat in float len; flat in vec3 mid; out vec4 o;
float cover(float d, float h, float R) { return smoothstep(-1., 1., (d + h) / R) - smoothstep(-1., 1., (d - h) / R); }
float off() { float past = max(-along, along - len); return kind > .5 && past > 0. ? length(vec2(wide.x, past)) : abs(wide.x); }
`;
/** What each strand takes out of the lamp's light, seen from the lamp. */
export const SHADOW_F = `${HEAD}${COVER}
void main() { o = vec4(vec3(cover(off(), wide.y, wide.z)), 1.); }`;
/** The same strand when it is thin. */
export const THIN_F = `#version 300 es
precision highp float; in vec3 wide; in vec3 tint; out vec4 o;
void main() { float d = abs(wide.x), c = smoothstep(-1., 1., (d + wide.y) / wide.z) - smoothstep(-1., 1., (d - wide.y) / wide.z); o = vec4(tint, 1.) * c; }`;
export const STRAND_F = `${HEAD}${COVER}${SETTLED}
/* The room as polished metal sees it. */
vec3 around_(vec3 R) {
  float u = R.y > .0 ? mix(.5, .66, R.y) : mix(.34, .05, -R.y); vec3 K = R.y < -.35 ? vec3(.3, .075, .05) : vec3(.8, .765, .7), d = settled(day, u, .25) + settled(day, u, .75), l = settled(lampSettled, u, .5);
  float hole = smoothstep(.86, .95, R.y); return mix(K * d, skyTint / 3.14, hole) * (1. - night) + K * l * night;
}
void main() {
  float c = cover(off(), wide.y, wide.z); if (c < .0004) discard; vec3 p = at; if (flip > .5) p.y = 2. * FLOOR - p.y; vec3 T = dir; if (flip > .5) T.y = -T.y; vec3 E = eye; if (flip > .5) E.y = 2. * FLOOR - E.y;
  vec3 V = normalize(E - p), Vp = normalize(V - T * dot(T, V)), S = cross(Vp, T), L = lamp - p, up_ = normalize(vec3(0., CEIL, 0.) - p); float r2 = dot(L, L); L /= sqrt(r2); float t = clamp(wide.x / max(wide.y, .3), -1., 1.); vec3 N = S * t + Vp * sqrt(max(0., 1. - t * t)), col;
  vec3 sun = lampTint / r2 * night * beam(p), air = (settled(day, .5, .25) * 1.6 + settled(day, .5, .75) * 2.) * (1. - night) + settled(lampSettled, .5, .5) * 2. * night;
  if (kind < .5) { /* black cotton, two plies, a little shine along its length */
    float big = smoothstep(.7, 1.7, wide.y), turn = dot(p, T) / .9 + t * .33, ply = abs(fract(turn) * 2. - 1.), lp = length(L - T * dot(T, L)); vec3 H = normalize(L + V), U = normalize(up_ + V); float th = dot(T, H), tu = dot(T, U), gl = pow(max(0., 1. - th * th), 60.) + .15 * pow(max(0., 1. - th * th), 8.), gu = pow(max(0., 1. - tu * tu), 24.);
    col = dye * (sun * mix(.7 * lp, max(0., dot(N, L)) * 1.3, big) + air) * mix(1., .5 + .7 * smoothstep(0., .55, ply), big) + sun * gl * .02 + air * gu * .012;
  } else { /* 2 brass hoop, 3 steel pin, 4 cable, 5 iron */
    vec3 K = kind < 2.5 ? vec3(.62, .43, .2) : kind < 4.5 ? vec3(.5, .49, .47) : vec3(.09, .08, .075), R = reflect(-V, N), H = normalize(L + V); float f = pow(1. - max(0., dot(N, V)), 5.), nh = max(0., dot(N, H)), nl = max(0., dot(N, L));
    if (kind < 2.5) { float worn = fract(sin(dot(floor(mid / 9.), vec3(12.99, 78.23, 37.7))) * 4375.5); K *= .9 + .16 * worn; }
    col = (K + (1. - K) * f) * (around_(R) * .85 + around_(normalize(R + N * 1.5)) * .35) + sun * K * (pow(nh, 300.) * 14. + pow(nh, 30.) * .5 + nl * .06); }
  o = vec4(col * c, c);
}`;
/** Everything that is not string or metal: the round room, its door, the stool, the marks on the floor and what the polish reflects. */
export const ROOM_F = `${HEAD}${SETTLED}
uniform sampler2D shade, plaster, mirror; uniform vec4 spots[8]; uniform int spotCount; out vec4 o;
const vec3 CLAY = vec3(.8, .765, .7), OXIDE = vec3(.33, .07, .043); const float DOOR = 1.955, DEEP = 260., PI = 3.14159265;
float box2(vec2 p, vec2 b, float r) { p = abs(p) - b + r; return length(max(p, 0.)) + min(max(p.x, p.y), 0.) - r; }
float cap(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
float tin(vec3 p, float r, float h, float e) { vec2 d = vec2(length(p.xz) - r, abs(p.y) - h) + e; return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - e; }
/* How much of the lamp gets through the sculpture to p. */
float through(vec3 p) { vec3 f = normalize(-lamp), r = normalize(cross(f, vec3(0., 1., 0.))), u = cross(r, f), q = p - lamp; float z = dot(q, f); if (z < lampView.y) return 1.; vec2 uv = vec2(dot(q, r), dot(q, u)) / z / lampView.x; if (max(abs(uv.x), abs(uv.y)) > .995) return 1.; return texture(shade, uv * .5 + .5).r; }
/* The round opening seen from p through the ball of thread, which stops some of the light. */
float underBall(vec3 p) { vec3 d = normalize(vec3(0., CEIL, 0.) - p); float t = dot(-p, d), m = length(p + d * t); return t < 0. ? 1. : 1. - .42 * smoothstep(620., 120., m); }
float sunAt(vec3 p) { float t = (CEIL - p.y) / sunDir.y; vec2 q = p.xz + sunDir.xz * t; return smoothstep(1., -1., (length(q) - SKY) / (t * .0052 + 3.)); }
vec3 sunSpot() { float y = FLOOR + 260.; float t = (CEIL - y) / sunDir.y; return vec3(0., CEIL, 0.) - sunDir * t; }
/* All the light landing at p. N0 is the way the surface faces, N the same with its small bumps. */
vec3 landed(vec3 p, vec3 N0, vec3 N, float u, float shut) {
  vec3 U = normalize(vec3(0., CEIL + 1., 0.) - p); float b = clamp((dot(N, U) + .25) / (max(0., dot(N0, U)) + .25), .3, 1.8), side = 1. + 1.6 * dot(N - N0, vec3(.2, .9, 0.));
  vec3 d = settled(day, u, .25) * b * underBall(p) + settled(day, u, .75) * side; d += skyTint * vec3(1.9, 1.68, 1.36) * sunAt(p) * max(0., dot(N, sunDir));
  vec3 s = sunSpot() - p; float s2 = dot(s, s) + 5e5; d += skyTint * vec3(.95, .74, .58) * 1.5e5 * max(0., dot(N, normalize(s)) * .6 + .4) / s2;
  vec3 L = lamp - p; float r2 = dot(L, L); vec3 l = settled(lampSettled, u, .5) * side + lampTint / r2 * max(0., dot(N, L / sqrt(r2))) * shut * beam(p);
  return d * (1. - night) + l * night;
}
vec3 bumps(vec2 q, out float tone) { const mat2 A = mat2(.848, .53, -.53, .848), B = mat2(-.33, .944, -.944, -.33); vec4 a = texture(plaster, A * q / 1700.), b = texture(plaster, B * q / 460. + .3); tone = .09 * (a.w - .5) + .06 * (b.w - .5); return vec3((a.xy - .502) * A + (b.xy - .502) * B * .7, 0.); }
/* The plank door, set back in the wall. q is across and up from the middle of the sill. */
vec3 wood(vec2 q, float dark) { float id = floor(q.x / 118.), g = texture(plaster, vec2(q.x / 260. + id * .37, q.y / 5200. + id * .21)).w - .5, f = texture(plaster, vec2(q.x / 70. + id * .7, q.y / 2600.)).y - .5; return mix(vec3(.2, .088, .04), vec3(.085, .034, .016), clamp(.5 + 2.2 * g + 1.1 * f, 0., 1.)) * dark; }
float arch(vec2 q) { return box2(q - vec2(0., 1050.), vec2(520., 1050.), 0.) ; }
vec3 wallAt(vec3 p, vec3 rd, float mm, bool rough) {
  float az = atan(p.x, p.z), y = p.y - FLOOR; vec2 q = vec2((az - DOOR) * WALL, y); vec3 N0 = vec3(-p.x, 0., -p.z) / WALL, T = vec3(N0.z, 0., -N0.x); float u = along_(p), d = arch(q);
  if (d < 2. * mm && rough) { /* through the opening to the door, or to the side of the opening */
    float k = dot(rd.xz, N0.xz), t = DEEP / max(.05, -k); vec3 w = p + rd * t; vec2 z = vec2((atan(w.x, w.z) - DOOR) * (WALL + DEEP), w.y - FLOOR); float e = arch(z); vec3 in_;
    if (e < 0.) { float gap = abs(fract(z.x / 118.) - .5) * 118., rail = min(abs(z.y - 420.), abs(z.y - 1620.)) - 62., mid = abs(z.x) - 3.; float seam = smoothstep(56., 59., gap) * step(0., rail); vec3 K = rail < 0. ? wood(z.yx * vec2(1., 1.) + 900., 1.15) : wood(z, 1.); float near = 1. - .6 * exp(e / 130.) ; in_ = K * landed(p, N0, N0, u, through(w)) * near * (1. - .85 * seam) * (1. - .9 * smoothstep(2., -2., mid)) * (1. - .45 * smoothstep(9., 0., abs(rail)) * step(0., rail)); float pull = length(z - vec2(-70., 1010.)) - 24.; if (pull < 3.) in_ = mix(vec3(.5, .33, .14) * landed(p, N0, N0, u, 1.) * 1.3, in_, smoothstep(-1.5, 2.5, pull)); }
    else { vec3 M = z.y > 2100. ? vec3(0., -1., 0.) : z.x > 0. ? -T * sign(dot(T, vec3(cos(DOOR), 0., -sin(DOOR)))) : T * sign(dot(T, vec3(cos(DOOR), 0., -sin(DOOR)))); in_ = CLAY * (landed(p, N0, N0, u, 1.) * .62 + .1 * settled(day, u, .25) * max(0., dot(M, N0) + .6)); }
    if (d < -mm) return in_; float m = smoothstep(-mm, mm, d); return mix(in_, CLAY * landed(p, N0, N0, u, through(p)), m); }
  float tone = 0.; vec3 N = N0; if (rough) { float s0 = sin(DOOR), c0 = cos(DOOR); vec3 s = bumps(vec2(atan(-(p.x * c0 - p.z * s0), -(p.x * s0 + p.z * c0)) * WALL, y), tone); tone *= .55; /* the picture of the plaster joins up behind the door */ N = normalize(N0 + (T * s.x + vec3(0., s.y, 0.)) * .2); }
  /* a red band where the floor is carried up the wall, and the soft dark where surfaces meet */
  float band = smoothstep(.8 * mm + 1., -.8 * mm - 1., y - 128.); vec3 K = mix(CLAY * (1. + tone), OXIDE * 1.05, band); float corner = 1. - .38 * exp(-y / 46.) - .2 * exp(-y / 220.) - .22 * exp(-(CEIL - p.y) / 130.); corner *= 1. - .25 * exp(-max(d, 0.) / 26.);
  return K * landed(p, N0, N, u, rough ? through(p) : 1.) * corner;
}
vec3 ceilAt(vec3 p, float mm) { float r = length(p.xz), e = (r - SKY) / max(mm, 1.); vec3 K = CLAY * 1.02, in_ = skyTint / PI * 1.9 * (1. - night) + vec3(.0035, .005, .009) * night, c = K * landed(p, vec3(0., -1., 0.), vec3(0., -1., 0.), along_(p), 1.); float lip = smoothstep(0., 60., r - SKY); return mix(in_, c * mix(1.5, 1., lip), smoothstep(-1., 1., e)); }
/* What a ray inside the empty room meets, kept plain, for reflections. */
vec3 meets(vec3 p, vec3 rd, float blur) { float A = dot(rd.xz, rd.xz), B = dot(p.xz, rd.xz), C = dot(p.xz, p.xz) - WALL * WALL, t = (-B + sqrt(max(0., B * B - A * C))) / max(A, 1e-5), c = (CEIL - p.y) / max(rd.y, 1e-4); return c < t ? ceilAt(p + rd * c, max(6., blur * c)) : wallAt(p + rd * t, rd, 20., false); }
/* Two bare feet inside one loop of rice flour. q is millimetres from the middle, toes towards +y. */
float drop_(vec2 p, vec2 c, vec2 r) { p = (p - c) / r; return (length(p) - 1.) * min(r.x, r.y); }
float foot(vec2 p) { p.x = abs(p.x) - 62.; p.x += .0011 * (p.y + 40.) * 30.; float d = min(drop_(p, vec2(2., -72.), vec2(29., 36.)), drop_(p, vec2(5., 42.), vec2(39., 47.))); vec2 w = p - vec2(9., -18.); d = min(d, box2(w, vec2(17., 52.), 15.)); d = min(d, drop_(p, vec2(-22., 108.), vec2(14., 17.))); d = min(d, drop_(p, vec2(2., 113.), vec2(9., 12.))); d = min(d, drop_(p, vec2(18., 107.), vec2(8., 11.))); d = min(d, drop_(p, vec2(32., 97.), vec2(7.5, 10.))); return min(d, drop_(p, vec2(43., 84.), vec2(7., 9.))); }
float mark(vec2 q) { float a = atan(q.x, q.y), r = length(q), loops = 232. + 17. * cos(a * 12.), other = 232. - 17. * cos(a * 12.); float d = min(abs(r - loops), abs(r - other)) * .8 - 4.2; vec2 dot_ = vec2((fract(a * 12. / (2. * PI) + .0) - .5) * 2. * PI / 12. * 232., r - 232.); d = min(d, length(dot_) - 5.5); dot_ = vec2((fract(a * 12. / (2. * PI) + .5) - .5) * 2. * PI / 12. * 232., r - 232.); d = min(d, length(dot_) - 5.5); return min(d, foot(q)); }
vec4 flour(vec3 p, float mm) { float m = 0., hot = 0.; for (int i = 0; i < spotCount; i++) { vec2 d = p.xz - spots[i].xy; if (dot(d, d) > 9e4) continue; vec2 f = -normalize(spots[i].xy), s = vec2(-f.y, f.x); float e = mark(vec2(dot(d, s), dot(d, f))), grain = texture(plaster, d / 61.).w - .5; float w = max(mm, 1.1); m = smoothstep(w, -w, e + grain * 5.) * (.9 + .25 * grain); hot = spots[i].w; } return vec4(vec3(.84, .8, .74), m * (.86 + .14 * hot)); }
vec3 floorAt(vec3 p, vec3 rd, float mm) {
  float r = length(p.xz), tone; vec3 s = bumps(p.xz * 1.3 + 400., tone); float worn = texture(plaster, p.xz / 2600. + .17).w - .5; vec3 N0 = vec3(0., 1., 0.), K = OXIDE * (1. + 1.5 * tone + .5 * worn); float u = along_(p), corner = 1. - .4 * exp(-(WALL - r) / 60.); vec4 f = flour(p, mm); K = mix(K, f.rgb, f.a);
  /* under the stool, and under the weight that keeps the ball still */
  float seat = length(p.xz - STOOL_.xz); corner *= 1. - .5 * smoothstep(290., 40., seat); corner *= 1. - .55 * smoothstep(95., 30., length(p.xz));
  vec3 L = lamp - p; float shut = through(p); vec3 c = K * landed(p, N0, normalize(N0 + vec3(s.x, 0., s.y) * .06), u, shut) * corner;
  vec3 N = normalize(N0 + vec3(s.x, 0., s.y) * .016), R = reflect(rd, N); float fr = (.035 + .965 * pow(1. - max(0., -dot(rd, N)), 5.)) * (1. - .8 * f.a) * (.8 - .5 * worn); vec3 m = meets(p, R, .035 + .05 * (.5 - worn)); vec2 px = gl_FragCoord.xy / size + (N.xz) * vec2(.35, .35); vec4 g = textureLod(mirror, px, 1.2); m = m * (1. - g.a) + g.rgb;
  float hl = pow(max(0., dot(N, normalize(normalize(L) - rd))), 900.); return c + m * fr + lampTint / dot(L, L) * night * hl * fr * 26. * shut * beam(p);
}
/* A three-legged stool with a big cone of the same thread on it. */
vec2 stool(vec3 p) { p -= STOOL_; float d = tin(p - vec3(0., 440., 0.), 165., 17., 8.); for (int i = 0; i < 3; i++) { float a = float(i) * 2.094 + .5; vec3 t = vec3(sin(a), 0., cos(a)); d = min(d, cap(p, t * 105. + vec3(0., 425., 0.), t * 185., 15.)); } float e = tin(p - vec3(-20., 462., 12.), 58., 5., 3.); vec3 q = p - vec3(-20., 535., 12.); float n = (length(q.xz) - mix(52., 30., clamp(q.y / 140. + .5, 0., 1.))) * .96; float y = max(n, abs(q.y) - 66.); vec2 o_ = vec2(d, 0.); if (e < o_.x) o_ = vec2(e, 1.); if (y < o_.x) o_ = vec2(y, 2.); return o_; }
vec4 furniture(vec3 rd, float far, float px) {
  vec3 c = STOOL_ + vec3(0., 300., 0.), q = eye - c; float b = dot(q, rd) / dot(rd, rd), h = length(q - rd * b); if (h > 400. || -b < 0.) return vec4(0.); float L = length(rd), t = max(20., -b - 400. / L), cov = 0., m = 1e9, best = t; vec3 d = rd; vec2 s;
  for (int i = 0; i < 56; i++) { s = stool(eye + d * t); float w = px * t; if (s.x < w * .35) { cov = 1.; best = t; break; } if (s.x / w < m) { m = s.x / w; best = t; } t += s.x * .95 / L; if (t > far) break; }
  if (cov < .5) cov = smoothstep(1.3, 0., m); if (cov < .01) return vec4(0.);
  vec3 p = eye + d * best; const vec2 e = vec2(.8, 0.); float w = stool(p).x; vec3 N = normalize(vec3(stool(p + e.xyy).x - w, stool(p + e.yxy).x - w, stool(p + e.yyx).x - w) + 1e-5), V = -normalize(rd); float id = stool(p).y; vec3 l = p - STOOL_;
  vec3 K = id < .5 ? wood(l.zx * (l.y > 420. ? 1. : .3) + vec2(33., 200.), 1.9) : id < 1.5 ? vec3(.42, .3, .17) : vec3(.016, .014, .013); if (id > 1.5) { float wr = sin(l.y * 2.6 + atan(l.x + 20., l.z - 12.) * 2.); N = normalize(N + vec3(0., .25 * wr, 0.)); K *= .8 + .4 * wr; }
  vec3 U = normalize(vec3(0., CEIL, 0.) - p), Lm = lamp - p; float r2 = dot(Lm, Lm), air = .55 + .45 * N.y; air *= mix(.35, 1., smoothstep(0., 420., l.y)); vec3 dd = settled(day, .36, .25) * 2.6 * max(0., dot(N, U)) + settled(day, .36, .75) * 2.2 * air, ll = lampTint / r2 * beam(p) * max(0., dot(N, normalize(Lm))) + settled(lampSettled, .36, .5) * 1.8 * air;
  vec3 H = normalize(U + V); float g = pow(max(0., dot(N, H)), 40.) * .12; return vec4((K * (dd * (1. - night) + ll * night) + g * settled(day, .36, .25) * (1. - night)), cov);
}
void main() {
  vec2 f = (gl_FragCoord.xy - lens.yz) / lens.x; vec3 rd = right * f.x + up * f.y + fwd; float px = 1. / lens.x, A = dot(rd.xz, rd.xz), B = dot(eye.xz, rd.xz), C = dot(eye.xz, eye.xz) - WALL * WALL, t = (-B + sqrt(max(0., B * B - A * C))) / max(A, 1e-6), g = rd.y < 0. ? (FLOOR - eye.y) / rd.y : 1e9, h = rd.y > 0. ? (CEIL - eye.y) / rd.y : 1e9, d = min(t, min(g, h)); vec3 p = eye + rd * d, c;
  float mm = px * d; if (d == g) { mm *= 1. / max(.12, -rd.y / length(rd)) * .7; c = floorAt(p, normalize(rd), mm); } else if (d == h) c = ceilAt(p, mm * 2.); else c = wallAt(p, rd, mm, true);
  vec4 s = furniture(rd, d, px); c = mix(c, s.rgb, s.a);
  if (night > .01) { /* dust in the torch's beam, with the shade of the threads in it */
    float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5), far = min(d, 7000.), sum = 0.; const int N = 18; for (int i = 0; i < N; i++) { vec3 q = eye + rd * far * (float(i) + n) / float(N); float r2 = dot(q - lamp, q - lamp) + 4e4, b = beam(q); if (b > 0.) sum += b * through(q) / r2; }
    c += lampTint * night * sum * far * length(rd) / float(N) * 8e-6; }
  o = vec4(c, 1.);
}`.replace("const vec3 CLAY", "const vec3 STOOL_ = vec3(2860., FLOOR, 130.); const vec3 CLAY");
/** The bulb in its holder, as light: a tiny hot spot and the glow the eye adds. */
/** The ball by itself, to lay over a photo. Paint programs mix light the eye's way, not the sun's, so the see-through part is bent to match. */
export const ALONE_F = `#version 300 es
precision highp float; uniform sampler2D scene; uniform vec3 tint; out vec4 o;
void main() { vec4 s = texelFetch(scene, ivec2(gl_FragCoord.xy), 0); vec3 c = s.rgb / max(s.a, 1e-4) * tint, hi = max(c - .7, 0.); c = min(c, .7) + hi / (1. + hi * 2.9); o = vec4(pow(max(c, 0.), vec3(1. / 2.2)), 1. - pow(1. - min(s.a, 1.), 1. / 2.2)); }`;
export const SHOW_F = `#version 300 es
precision highp float; uniform sampler2D scene, glow; uniform vec2 size; uniform vec3 bulb; uniform float night, gain, seed, facing; uniform vec3 white; out vec4 o;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 uv = gl_FragCoord.xy / size; vec3 c = texelFetch(scene, ivec2(gl_FragCoord.xy), 0).rgb; c += (textureLod(glow, uv, 4.).rgb + textureLod(glow, uv, 5.5).rgb + textureLod(glow, uv, 7.).rgb) * .016;
  if (bulb.z > 0.) { float r = length(gl_FragCoord.xy - bulb.xy) / bulb.z; c += vec3(1., .82, .55) * night * facing * (9. * exp(-r * r * 1.6) + .5 / (1. + r * r * .7) * exp(-r * .09)); }
  c = max(c * gain * white - mix(.008, .002, night), 0.); vec2 q = uv - .5; c *= 1. - .42 * dot(q, q);
  /* soft shoulder, as film has */ vec3 hi = max(c - .7, 0.); c = min(c, .7) + hi / (1. + hi * 2.9); c = pow(max(c, 0.), vec3(1. / 2.2)); c += (hash(gl_FragCoord.xy + seed) + hash(gl_FragCoord.xy + 71.7) - 1.) * .008; o = vec4(c, 1.);
}`;
