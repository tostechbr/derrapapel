// A skin de brinquedo: plástico com luz de estúdio e o fundo desfocado, como foto de miniatura. Mesma interface de lapis.js.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { BRINQUEDO } from './numeros.js';

const VERTICE = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const n = (valor) => valor.toFixed(3);
const { foco, borrao, amostras, cor, canto } = BRINQUEDO;

// Junta os pontos em volta, em espiral. Quem está nítido não vaza para o fundo, e o fundo não invade quem está na frente.
const FOTO = /* glsl */ `
uniform sampler2D uCor, uDistancia;
uniform vec2 uTela, uPlanos; // perto e longe da câmera
uniform float uLigado;
varying vec2 vUv;

float distancia(vec2 uv) {
  float z = texture(uDistancia, uv).r;
  return uPlanos.x * uPlanos.y / (uPlanos.y - z * (uPlanos.y - uPlanos.x));
}
float alcance(float d) { // raio do borrão, em pontos de uma tela de 720 de altura
  float longe = smoothstep(${n(foco.longe[0])}, ${n(foco.longe[1])}, d);
  float perto = 1.0 - smoothstep(${n(foco.perto[0])}, ${n(foco.perto[1])}, d);
  return max(longe, perto) * ${n(borrao)};
}
vec3 desfocar(vec2 uv) {
  float d = distancia(uv), raio = alcance(d), peso = 1.0;
  vec3 soma = texture(uCor, uv).rgb;
  vec2 ponto = vec2(uTela.y / uTela.x, 1.0) / 720.0;
  for (int i = 1; i <= ${amostras}; i++) {
    float r = sqrt(float(i) / ${n(amostras)}) * ${n(borrao)}, volta = float(i) * 2.39996;
    vec2 la = uv + vec2(cos(volta), sin(volta)) * r * ponto;
    float dela = distancia(la);
    float vale = smoothstep(r - 1.0, r + 1.0, dela > d ? min(raio, alcance(dela)) : alcance(dela));
    soma += min(texture(uCor, la).rgb, 4.0) * vale;
    peso += vale;
  }
  return soma / peso;
}
void main() {
  vec3 c = uLigado > 0.5 ? desfocar(vUv) : texture(uCor, vUv).rgb;
  c = max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, ${n(cor)}), 0.0);
  vec2 q = vUv - 0.5;
  c *= 1.0 - ${n(canto)} * smoothstep(0.18, 0.55, dot(q, q));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// O estúdio é a própria sala do three.js: janelas claras que viram o brilho do plástico.
function acenderEstudio(renderer, cena) {
  const filtro = new THREE.PMREMGenerator(renderer);
  const sala = new RoomEnvironment();
  cena.environment = filtro.fromScene(sala, 0.04).texture;
  cena.environmentIntensity = BRINQUEDO.estudio;
  sala.dispose();
  filtro.dispose();
}

export function criarBrinquedo(renderer, cena) {
  acenderEstudio(renderer, cena);
  renderer.toneMapping = THREE.NeutralToneMapping; // feita para mostrar produto: segura o brilho sem lavar a cor
  renderer.toneMappingExposure = BRINQUEDO.exposicao;
  const alvo = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  alvo.depthTexture = new THREE.DepthTexture(1, 1, THREE.FloatType);
  const valores = { uCor: alvo.texture, uDistancia: alvo.depthTexture, uTela: new THREE.Vector2(), uPlanos: new THREE.Vector2(), uLigado: 1 };
  const material = new THREE.ShaderMaterial({
    uniforms: Object.fromEntries(Object.entries(valores).map(([nome, value]) => [nome, { value }])),
    vertexShader: VERTICE, fragmentShader: FOTO, depthTest: false, depthWrite: false,
  });
  const quadro = new FullScreenQuad(material);
  const u = material.uniforms;
  return {
    medir(largura, altura) {
      alvo.setSize(largura, altura);
      u.uTela.value.set(largura, altura);
    },
    desenhar(cenaAgora, camera, _, { ligado }) {
      renderer.setRenderTarget(alvo);
      renderer.render(cenaAgora, camera);
      u.uPlanos.value.set(camera.near, camera.far);
      u.uLigado.value = ligado ? 1 : 0;
      renderer.setRenderTarget(null);
      quadro.render(renderer);
    },
  };
}
