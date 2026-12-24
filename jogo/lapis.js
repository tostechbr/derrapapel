// A passada do lápis: recebe a cena 3D pronta (cor, distância e direção) e redesenha a tela inteira.
//
// Adaptado, com licença MIT:
// - Contorno por distância e direção numa passada só: github.com/mayacoda/pencil-lines
//   Copyright (c) 2022 Maya Nedeljkovich Batić
// - Escada de tons e grão do papel: github.com/abhishekmill/R3FSketchMaterial
//   Copyright (c) 2026 Abhishek Verma
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
// documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
// rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
// persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice
// and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS
// PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
// MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
// HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
// ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { CARROS, DANO, LAPIS, NEBLINA } from './numeros.js';

const LADO_DO_RUIDO = 256;
const QUANTOS_CARROS = 1 + CARROS.rivais.length;
const PECAS_MAX = DANO.asasMax + DANO.rodasMax;
const QUADRO = 1 / 60; // o pulo é medido como se a tela fosse sempre de 60 quadros por segundo

const ENTRADAS = /* glsl */ `
#define CARROS ${QUANTOS_CARROS}
#define PECAS ${PECAS_MAX}
uniform sampler2D uCor, uDistancia, uDirecao, uRuido;
uniform vec2 uTela;
uniform mat4 uProjecaoInversa, uCameraMundo, uAntes, uCarros[CARROS], uPecas[PECAS];
uniform vec3 uMeias[PECAS]; // metade do tamanho de cada peça solta
uniform int uQuantas;
uniform vec3 uPapel, uQuadriculado, uGrafite;
uniform float uSemente, uLigado, uAndou;
uniform vec2 uNeblina; // de quantos a quantos metros ela apaga o traço
varying vec2 vUv;

const float LONGE = 1200.0; // daqui para trás é céu e nuvem

float ruido(vec2 p) { return textureLod(uRuido, p / ${LADO_DO_RUIDO}.0, 0.0).r; }
vec3 paraTela(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 cor(vec2 uv) { return paraTela(texture(uCor, uv).rgb); }
vec3 direcao(vec2 uv) { return texture(uDirecao, uv).xyz * 2.0 - 1.0; }
float brilho(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 pontoVisto(vec2 uv) {
  vec4 p = uProjecaoInversa * vec4(vec3(uv, texture(uDistancia, uv).r) * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}
float perto(vec2 uv) { return -1.0 / pontoVisto(uv).z; } // 1/distância: num plano, muda em linha reta
`;

const CONTORNO = /* glsl */ `
// Onde a distância, a direção ou a cor muda de repente. Num plano, a soma dos dois lados menos o meio dá zero:
// o chão visto de raspão não vira risco.
float borda(vec2 uv, float largura, float detalhe) {
  vec2 dx = vec2(largura / uTela.x, 0.0), dy = vec2(0.0, largura / uTela.y);
  float m = perto(uv);
  vec2 salto = vec2(perto(uv - dx) + perto(uv + dx), perto(uv - dy) + perto(uv + dy)) - 2.0 * m;
  float distancia = smoothstep(0.03, 0.09, -min(salto.x, salto.y) / m);
  vec2 quina = 1.0 - vec2(dot(direcao(uv - dx), direcao(uv + dx)), dot(direcao(uv - dy), direcao(uv + dy)));
  float angulo = smoothstep(0.16, 0.5, max(quina.x, quina.y));
  vec3 cx = abs(cor(uv + dx) - cor(uv - dx)), cy = abs(cor(uv + dy) - cor(uv - dy));
  float tinta = smoothstep(0.16, 0.42, max(brilho(cx) + length(cx) * 0.35, brilho(cy) + length(cy) * 0.35));
  return max(distancia, max(angulo * 0.85, tinta * 0.6) * detalhe);
}

vec2 tremor(vec2 tela, float semente) {
  vec2 lento = vec2(ruido(tela / 26.0 + semente * 7.3), ruido(tela / 26.0 + 91.0 + semente * 5.1)) - 0.5;
  vec2 rapido = vec2(ruido(tela / 6.0 + semente * 3.7), ruido(tela / 6.0 + 47.0 + semente * 9.1)) - 0.5;
  return lento * 4.4 + rapido * 1.1;
}

float contorno(vec2 tela, float distancia) {
  float grosso = mix(1.55, 1.0, smoothstep(6.0, 60.0, distancia));
  float detalhe = mix(1.0, 0.4, smoothstep(8.0, 22.0, distancia)); // longe, só a silhueta: senão vira mancha
  float um = borda((tela + tremor(tela, uSemente)) / uTela, grosso, detalhe);
  float dois = borda((tela + tremor(tela + 300.0, uSemente + 4.0) * 1.7 + 0.8) / uTela, 1.0, detalhe);
  float pressao = mix(0.55, 1.0, smoothstep(0.25, 0.6, ruido(tela / 34.0 + 13.0 + uSemente * 2.3)));
  float falha = smoothstep(0.1, 0.24, ruido(tela / 11.0 + 71.0 + uSemente));
  float longe = mix(1.0, 0.62, smoothstep(40.0, 900.0, distancia));
  return max(um * pressao * falha, dois * 0.42 * (1.4 - pressao)) * longe;
}
`;

const RISCOS = /* glsl */ `
struct Folha { vec2 p, dx, dy, anda; }; // desenho preso à superfície: posição nela, quanto muda por ponto da tela e quanto andou no quadro

// O olho não acompanha um risco que pula mais de um pedaço do vão por quadro: vira chiado. Aí ele
// fica fraco, sem sumir: liso de todo, o chão deixa de parecer lápis.
float firme(float vaos) { return 1.0 - ${(1 - LAPIS.riscoCorrendo).toFixed(2)} * smoothstep(0.12, 0.4, abs(vaos)); }

// Riscos paralelos com vão quase fixo na tela, mas presos à superfície: quando ela se afasta,
// os riscos ímpares somem aos poucos, em vez de o desenho inteiro escorregar.
float riscos(Folha f, float angulo, float vao, float largura, float semente) {
  vec2 ao = vec2(cos(angulo), sin(angulo)), atraves = vec2(-ao.y, ao.x);
  float porPonto = max(length(vec2(dot(f.dx, atraves), dot(f.dy, atraves))), 1e-6);
  float aoLongo = max(length(vec2(dot(f.dx, ao), dot(f.dy, ao))), 1e-6);
  float escala = log2(porPonto * vao), passo = exp2(floor(escala));
  float corrida = dot(f.p, ao) / exp2(floor(log2(aoLongo * vao))); // em vãos, ao longo do risco
  float y = dot(f.p, atraves) / passo + (ruido(vec2(corrida * 0.05, semente)) - 0.5) * 1.3;
  float linha = floor(y + 0.5);
  float impar = mod(linha, 2.0);
  float sorte = ruido(vec2(linha * 7.31 + 0.5, semente * 17.0 + 3.5));
  float ponto = abs(y - linha - (sorte - 0.5) * 0.5) * passo / porPonto;
  float traco = 1.0 - smoothstep(largura * 0.5 - 0.35, largura * 0.5 + 0.75, ponto);
  float falha = smoothstep(0.3, 0.46, ruido(vec2(corrida * 0.09 + sorte * 40.0, linha * 3.7)));
  float para = firme(dot(f.anda, atraves) / passo) * firme(dot(f.anda, ao) / (aoLongo * vao) * 0.2);
  return traco * falha * para * (0.65 + 0.35 * sorte) * mix(1.0, 1.0 - fract(escala), impar);
}

// Marca larga e macia do lápis de cor, também presa à superfície.
float pigmento(Folha f, float angulo) {
  vec2 ao = vec2(cos(angulo), sin(angulo)), atraves = vec2(-ao.y, ao.x);
  vec2 q = vec2(dot(f.p, ao), dot(f.p, atraves));
  float porPonto = max(length(vec2(dot(f.dx, atraves), dot(f.dy, atraves))), 1e-6);
  float escala = log2(porPonto * 2.6), passo = exp2(floor(escala));
  float fino = ruido(q / passo * vec2(0.06, 1.0));
  float marca = mix(fino, ruido(q / passo * vec2(0.03, 0.5)), fract(escala));
  return mix(0.5, marca, firme(dot(f.anda, atraves) / passo) * firme(dot(f.anda, ao) / passo * 0.06));
}

Folha folhaDoMundo(vec3 p, vec3 n, vec2 pulo) {
  vec3 dx = dFdx(p), dy = dFdy(p), a = abs(n), anda = dx * pulo.x + dy * pulo.y;
  if (a.y >= a.x && a.y >= a.z) return Folha(p.xz, dx.xz, dy.xz, anda.xz);
  if (a.x > a.z) return Folha(p.zy, dx.zy, dy.zy, anda.zy);
  return Folha(p.xy, dx.xy, dy.xy, anda.xy);
}

// Quantos pontos da tela este lugar do mundo andou desde o quadro anterior.
vec2 puloNaTela(vec3 mundo, vec2 tela) {
  vec4 antes = uAntes * vec4(mundo, 1.0);
  return (tela - (antes.xy / antes.w * 0.5 + 0.5) * uTela) * uAndou;
}

Folha folhaDoCeu(vec3 raio, vec2 pulo) { // o céu não tem superfície: usa para onde se olha
  vec2 p = vec2(atan(raio.x, -raio.z), raio.y);
  vec2 dx = dFdx(p), dy = dFdy(p);
  return Folha(p, dx, dy, dx * pulo.x + dy * pulo.y);
}

// No carro e na peça solta, o desenho é preso a eles: andam e levam os riscos junto.
bool prenderAPeca(inout vec3 p, inout vec3 n, inout vec2 pulo) {
  for (int i = 0; i < uQuantas; i++) {
    vec3 c = (uPecas[i] * vec4(p, 1.0)).xyz;
    if (all(lessThan(abs(c), uMeias[i] + 0.02))) {
      n = mat3(uPecas[i]) * n;
      p = c;
      pulo = vec2(0.0); // o olho segue a peça
      return true;
    }
  }
  return false;
}

void prenderAoCarro(inout vec3 p, inout vec3 n, inout vec2 pulo) {
  for (int i = 0; i < CARROS; i++) {
    vec3 c = (uCarros[i] * vec4(p, 1.0)).xyz;
    if (all(lessThan(abs(c - vec3(0.0, 0.7, -0.3)), vec3(1.15, 0.66, 2.65)))) {
      n = mat3(uCarros[i]) * n;
      p = c;
      pulo = vec2(0.0); // o olho segue o carro
      return;
    }
  }
}

float sombreado(Folha f, float escuro, vec2 tela) {
  float mao = (ruido(tela / 60.0 + 5.0) - 0.5) * 0.16; // a mão não aperta igual em todo lugar
  float t = escuro + mao;
  float a = riscos(f, 0.95, 5.5, 1.5, 1.0) * smoothstep(0.3, 0.55, t);
  float b = riscos(f, 1.75, 6.5, 1.4, 2.0) * smoothstep(0.52, 0.72, t);
  float c = riscos(f, 0.6, 4.5, 1.6, 3.0) * smoothstep(0.7, 0.9, t);
  return 1.0 - (1.0 - a * 0.62) * (1.0 - b * 0.6) * (1.0 - c * 0.7);
}

float cantos(vec2 tela) { // os únicos riscos presos à folha
  vec2 q = abs(tela / uTela - 0.5) * 2.0;
  float canto = smoothstep(1.4, 2.0, q.x + q.y + (ruido(tela / 40.0) - 0.5) * 0.5);
  Folha f = Folha(tela, vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(0.0));
  return riscos(f, 0.82, 8.0, 1.5, 6.0) * canto;
}
`;

const DESENHO = /* glsl */ `
vec3 papel(vec2 tela, float cobre) { // onde a cor cobre, o quadriculado quase some
  float fibra = ruido(tela * 0.9) * 0.6 + ruido(tela * 0.31 + 40.0) * 0.4;
  vec2 q = abs(fract(tela / 24.0 + 0.5) - 0.5) * 24.0;
  float grade = (1.0 - smoothstep(0.4, 1.1, min(q.x, q.y))) * mix(0.4, 0.1, smoothstep(0.12, 0.45, cobre));
  return mix(uPapel, uQuadriculado, grade) - (fibra - 0.5) * 0.075;
}

vec3 colorir(vec3 c, Folha f, vec2 tela, float forca) {
  float alto = max(c.r, max(c.g, c.b)), vivo = alto - min(c.r, min(c.g, c.b));
  float cobre = clamp(0.1 + vivo * 1.25 + (1.0 - brilho(c)) * 1.05, 0.0, 0.94);
  vec3 folha = papel(tela, cobre);
  float dente = ruido(tela + 17.0) * 0.68 + ruido(tela * 0.31 + 9.0) * 0.32;
  float furo = smoothstep(0.62, 0.8, dente) * mix(0.75, 0.3, smoothstep(0.15, 0.45, vivo)); // onde o papel é fundo, o cinza não pega
  float marca = mix(0.5, pigmento(f, 0.95), forca);
  cobre *= (1.0 - furo) * mix(0.72, 1.08, marca);
  vec3 tinta = mix(vec3(brilho(c)), c, 1.16);
  tinta *= 1.0 - (marca - 0.5) * 0.16;
  return mix(folha, tinta, clamp(cobre, 0.0, 1.0));
}

void main() {
  vec3 c = cor(vUv);
  if (uLigado < 0.5) { gl_FragColor = vec4(c, 1.0); return; }
  vec2 tela = vUv * uTela;
  vec3 visto = pontoVisto(vUv);
  vec3 mundo = (uCameraMundo * vec4(visto, 1.0)).xyz;
  vec3 n = mat3(uCameraMundo) * direcao(vUv);
  vec2 pulo = uAndou > 0.0 ? puloNaTela(mundo, tela) : vec2(0.0);
  Folha ceu = folhaDoCeu(normalize(mat3(uCameraMundo) * visto), pulo);
  if (!prenderAPeca(mundo, n, pulo)) prenderAoCarro(mundo, n, pulo);
  Folha f = folhaDoMundo(mundo, n, pulo);
  bool longe = -visto.z > LONGE;
  if (longe) f = ceu;
  float escuro = 1.0 - mix(brilho(c), max(c.r, max(c.g, c.b)), 0.55);
  vec3 desenho = colorir(c, f, tela, longe ? 0.0 : 1.0);
  float grafite = longe ? sombreado(f, escuro, tela) * 0.6 : sombreado(f, escuro, tela);
  grafite = max(max(grafite, cantos(tela) * 0.8), contorno(tela, -visto.z) * 0.95);
  grafite *= mix(1.0, 0.55, smoothstep(0.62, 0.85, ruido(tela + 63.0)));
  if (!longe) grafite *= 1.0 - 0.85 * smoothstep(uNeblina.x, uNeblina.y, -visto.z);
  gl_FragColor = vec4(mix(desenho, uGrafite, clamp(grafite, 0.0, 1.0)), 1.0);
}
`;

const VERTICE = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

function criarRuido() {
  let n = 12345;
  const pontos = Uint8Array.from({ length: LADO_DO_RUIDO ** 2 }, () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n >>> 24;
  });
  const textura = new THREE.DataTexture(pontos, LADO_DO_RUIDO, LADO_DO_RUIDO, THREE.RedFormat);
  Object.assign(textura, {
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true,
  });
  return textura;
}

const semConverter = (cor) => new THREE.Color().setStyle(cor, THREE.LinearSRGBColorSpace);

function criarMaterial(alvoCor, alvoDirecao) {
  const valores = {
    uCor: alvoCor.texture, uDistancia: alvoCor.depthTexture, uDirecao: alvoDirecao.texture, uRuido: criarRuido(),
    uTela: new THREE.Vector2(), uProjecaoInversa: new THREE.Matrix4(), uCameraMundo: new THREE.Matrix4(), uAntes: new THREE.Matrix4(),
    uCarros: Array.from({ length: QUANTOS_CARROS }, () => new THREE.Matrix4()),
    uPecas: Array.from({ length: PECAS_MAX }, () => new THREE.Matrix4()),
    uMeias: Array.from({ length: PECAS_MAX }, () => new THREE.Vector3()), uQuantas: 0,
    uPapel: semConverter(LAPIS.papel), uQuadriculado: semConverter(LAPIS.quadriculado), uGrafite: semConverter(LAPIS.grafite),
    uSemente: 0, uLigado: 1, uAndou: 0, uNeblina: NEBLINA ? new THREE.Vector2(NEBLINA.de, NEBLINA.ate) : new THREE.Vector2(1e6, 2e6),
  };
  return new THREE.ShaderMaterial({
    uniforms: Object.fromEntries(Object.entries(valores).map(([nome, value]) => [nome, { value }])),
    vertexShader: VERTICE,
    fragmentShader: ENTRADAS + CONTORNO + RISCOS + DESENHO,
    depthTest: false, depthWrite: false,
  });
}

export function criarLapis(renderer) {
  const alvoCor = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  alvoCor.depthTexture = new THREE.DepthTexture(1, 1, THREE.FloatType);
  const perto = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  const alvoDirecao = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, ...perto });
  const soDirecao = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  const material = criarMaterial(alvoCor, alvoDirecao);
  const quadro = new FullScreenQuad(material);
  const u = material.uniforms;

  const medir = (largura, altura) => {
    [alvoCor, alvoDirecao].forEach((alvo) => alvo.setSize(largura, altura));
    u.uTela.value.set(largura, altura);
  };
  const agora = new THREE.Matrix4();
  // passou: segundos desde o quadro anterior; 0 = nada mexe; null = congelado, fica como estava.
  const medirPulo = (camera, passou) => {
    if (passou === null) return;
    u.uAntes.value.copy(agora);
    agora.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    u.uAndou.value = passou > 0 ? QUADRO / passou : 0;
  };
  const medirPecas = (soltas) => {
    u.uQuantas.value = soltas.length;
    soltas.forEach(({ matrixWorld, userData }, i) => {
      u.uPecas.value[i].copy(matrixWorld).invert();
      u.uMeias.value[i].copy(userData.meia);
    });
  };
  const desenhar = (cena, camera, { cascas, soltas }, { ligado, semente, passou }) => {
    renderer.setRenderTarget(alvoCor);
    renderer.render(cena, camera);
    cena.overrideMaterial = soDirecao;
    renderer.shadowMap.autoUpdate = false; // a sombra já foi feita na 1ª vez
    renderer.setRenderTarget(alvoDirecao);
    renderer.render(cena, camera);
    renderer.shadowMap.autoUpdate = true;
    cena.overrideMaterial = null;
    u.uProjecaoInversa.value.copy(camera.projectionMatrixInverse);
    u.uCameraMundo.value.copy(camera.matrixWorld);
    cascas.forEach((casca, i) => u.uCarros.value[i].copy(casca.matrixWorld).invert());
    medirPecas(soltas);
    medirPulo(camera, passou);
    u.uSemente.value = semente;
    u.uLigado.value = ligado ? 1 : 0;
    renderer.setRenderTarget(null);
    quadro.render(renderer);
  };
  return { medir, desenhar };
}
