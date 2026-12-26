/** How stone, brass, cloth and coals answer the light: a warm sun, swinging torches with real shadows, teal mist below. */
export const MAX_TORCHES = 6;

export const VERTEX = `
in vec3 aPos; in vec3 aNor; in vec4 aCol; in vec4 aMat;
in vec4 iM0; in vec4 iM1; in vec4 iM2; in vec4 iM3; in vec4 iTint;
uniform mat4 uSee;
out vec3 vPos; out vec3 vNor; out vec3 vObj; out vec4 vCol; out vec4 vMat; out vec4 vTint;
void main() {
  mat4 m = mat4(iM0, iM1, iM2, iM3);
  vec4 w = m * vec4(aPos, 1.0);
  vPos = w.xyz; vNor = mat3(m) * aNor; vObj = aPos; vCol = aCol; vMat = aMat; vTint = iTint;
  gl_Position = uSee * w;
}`;

export const FRAGMENT = `
in vec3 vPos; in vec3 vNor; in vec3 vObj; in vec4 vCol; in vec4 vMat; in vec4 vTint;
uniform vec3 uEye; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform vec3 uSkyColor; uniform vec3 uDeepColor; uniform vec3 uMist;
uniform float uFloorY; uniform float uTopFade; uniform float uTime; uniform vec3 uHere;
uniform mat4 uSunSee; uniform highp sampler2DShadow uSunMap;
uniform mat4 uLampSee[2]; uniform highp sampler2DShadow uLampMap0; uniform highp sampler2DShadow uLampMap1;
uniform vec4 uTorch[${MAX_TORCHES}]; uniform vec3 uTorchColor[${MAX_TORCHES}]; uniform int uTorches;
out vec4 outColor;

float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float grainAt(vec3 p) { return noise(p * 1.7) * 0.5 + noise(p * 5.1) * 0.3 + noise(p * 14.0) * 0.2; }

float sunLight(vec3 p, vec3 n) {
  vec4 s = uSunSee * vec4(p + n * 0.06, 1.0);
  vec3 c = s.xyz * 0.5 + 0.5;
  if (c.x < 0.0 || c.y < 0.0 || c.x > 1.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
  float lit = 0.0; float t = 1.0 / float(textureSize(uSunMap, 0).x);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) lit += texture(uSunMap, vec3(c.xy + vec2(x, y) * t * 1.4, c.z - 0.0012));
  return lit / 9.0;
}
float lampLight(highp sampler2DShadow map, mat4 see, vec3 p, vec3 n) {
  vec4 s = see * vec4(p + n * 0.07, 1.0);
  if (s.w <= 0.0) return 1.0;
  vec3 c = s.xyz / s.w * 0.5 + 0.5;
  if (c.x < 0.0 || c.y < 0.0 || c.x > 1.0 || c.y > 1.0) return 1.0;
  float lit = 0.0; float t = 1.0 / float(textureSize(map, 0).x);
  for (int k = 0; k < 8; k++) {
    float a = float(k) * 2.39996; float r = sqrt(float(k) + 0.5) * 1.1;
    lit += texture(map, vec3(c.xy + vec2(cos(a), sin(a)) * r * t, c.z - 0.0006));
  }
  return lit / 8.0;
}

void main() {
  float left = clamp(1.0 - (vPos.y - uTopFade) / 4.5, 0.0, 1.0);
  if (left <= 0.02) discard;
  if (vTint.a < 0.0 && hash(floor(vec3(gl_FragCoord.xy, 2.0))) < -vTint.a) discard;
  float metal = vMat.x; float gloss = vMat.y; float grain = vMat.z; float soft = vMat.w;
  vec3 n = normalize(vNor);
  vec3 base = pow(vCol.rgb, vec3(2.2)) * vTint.rgb;
  if (grain > 0.0) {
    float g = grainAt(vObj);
    vec2 e = vec2(0.09, 0.0);
    vec3 slope = vec3(noise((vObj + e.xyy) * 4.0), noise((vObj + e.yxy) * 4.0), noise((vObj + e.yyx) * 4.0)) - noise(vObj * 4.0);
    n = normalize(n - slope * grain * 1.1);
    base *= mix(1.0, 0.66 + g * 0.7, grain);
    base = mix(base, base * vec3(0.72, 0.8, 0.7), grain * smoothstep(0.58, 0.8, noise(vObj * 0.8 + 7.0)) * 0.6);
  }
  vec3 eye = normalize(uEye - vPos);
  float up = n.y * 0.5 + 0.5;
  vec3 light = mix(uDeepColor, uSkyColor, up);
  float sun = max(0.0, mix(dot(n, uSunDir), dot(n, uSunDir) * 0.5 + 0.5, soft * 0.6));
  float sunLit = sun > 0.0 ? sunLight(vPos, n) : 0.0;
  light += uSunColor * sun * sunLit;
  vec3 h = normalize(uSunDir + eye);
  float shine = exp2(2.0 + gloss * 7.0);
  vec3 spec = uSunColor * pow(max(0.0, dot(n, h)), shine) * sunLit * gloss * (0.4 + metal * 1.6);
  for (int k = 0; k < uTorches; k++) {
    vec3 d = uTorch[k].xyz - vPos; float far = length(d); d /= far;
    float reach = uTorch[k].w;
    float fall = 1.0 / (1.0 + far * far * 0.11) * smoothstep(reach, reach * 0.35, far);
    if (fall <= 0.0) continue;
    float lit = 1.0;
    if (k == 0) lit = lampLight(uLampMap0, uLampSee[0], vPos, n);
    else if (k == 1) lit = lampLight(uLampMap1, uLampSee[1], vPos, n);
    float face = max(0.0, mix(dot(n, d), dot(n, d) * 0.5 + 0.5, soft * 0.5));
    light += uTorchColor[k] * face * fall * lit;
    spec += uTorchColor[k] * pow(max(0.0, dot(n, normalize(d + eye))), shine) * fall * lit * gloss * (0.35 + metal);
  }
  vec3 tone = mix(vec3(1.0), base * 2.2 + 0.1, metal);
  vec3 color = base * light * (1.0 - metal * 0.35) + spec * tone;
  float rim = pow(1.0 - max(0.0, dot(n, eye)), 3.0);
  color += uSkyColor * rim * (0.22 + metal * 0.5) * (0.3 + base) * (1.0 - grain * 0.6);
  color = mix(color, base * 3.4, vCol.a);
  color = mix(color, vec3(1.5, 1.25, 0.95), clamp(vTint.a, 0.0, 1.0) * 0.6);
  float deep = max(0.0, uFloorY - 2.2 - vPos.y);
  float fog = 1.0 - exp(-deep * 0.058 - max(0.0, length(vPos.xz - uHere.xz) - 13.0) * 0.012);
  vec3 mist = uMist * (0.86 + 0.24 * noise(vec3(vPos.xz * 0.12, vPos.y * 0.2 - uTime * 0.05)));
  color = mix(color, mist, clamp(fog, 0.0, 0.94) * (1.0 - vCol.a * 0.55));
  outColor = vec4(color, left);
}`;

export const SHADOW_VERTEX = `
in vec3 aPos; in vec4 iM0; in vec4 iM1; in vec4 iM2; in vec4 iM3;
uniform mat4 uSee;
void main() { gl_Position = uSee * mat4(iM0, iM1, iM2, iM3) * vec4(aPos, 1.0); }`;

export const SHADOW_FRAGMENT = 'void main() {}';
