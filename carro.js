// O carro de fórmula, feito só de formas por código. Frente em -z, direita em +x, chão em y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bloco, material } from './acabamento.js';
import { CORES, DIRECAO } from './numeros.js';
import { PECAS } from './pecas.js';

const VOLTA = Math.PI * 2;
const GOMOS = 40; // lados de cada casco
const GIRO_DA_CORDA = 0.25; // radianos por metro andado
const medidaDaRoda = ({ lugar: [x, , z], meia: [m, raio] }) => ({ x, z, raio, largura: 2 * m });
const RODA = { frente: medidaDaRoda(PECAS['roda-frente-direita']), tras: medidaDaRoda(PECAS['roda-tras-direita']) };

// Pinta a forma de uma cor (ou uma cor por triângulo; aCada = 1: por ponto, para uma cor passar à outra) e deixa pronta para juntar com as outras.
export function pintar(forma, cor, aCada = 3) {
  const solta = forma.index ? forma.toNonIndexed() : forma;
  const total = solta.attributes.position.count;
  const cores = new Float32Array(total * 3);
  const c = new THREE.Color(typeof cor === 'function' ? undefined : cor);
  for (let i = 0; i < total; i += 1) {
    if (typeof cor === 'function' && i % aCada === 0) c.set(cor(Math.floor(i / 3), solta.attributes.position, i));
    c.toArray(cores, i * 3);
  }
  const pintada = new THREE.BufferGeometry();
  pintada.setAttribute('position', solta.attributes.position);
  pintada.setAttribute('normal', solta.attributes.normal);
  pintada.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  return pintada;
}

// de: de que é feito, em acabamento.js. luz: false é o céu e o que fica nele: sempre inteiro, sem luz, sombra nem neblina.
export function juntar(pecas, { de = 'coisa', luz = true, sombra = true } = {}) {
  const feito = luz ? material(de) : new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false });
  const malha = new THREE.Mesh(mergeGeometries(pecas), feito);
  malha.castShadow = luz && sombra;
  malha.receiveShadow = luz;
  return malha;
}

export function caixa([l, a, p], [x, y, z], cor, [rx, ry, rz] = [0, 0, 0]) {
  return pintar(bloco(l, a, p).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), cor);
}

export function vara(de, para, raio, cor, raioFim = raio) {
  const a = new THREE.Vector3(...de);
  const b = new THREE.Vector3(...para);
  const forma = new THREE.CylinderGeometry(raioFim, raio, a.distanceTo(b), 8);
  const giro = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return pintar(forma.applyQuaternion(giro).translate(...a.add(b).multiplyScalar(0.5).toArray()), cor);
}

// Casco: cortes ao longo do carro, ligados por uma pele lisa. Corte = [z, x, y, meia largura, meia altura, quadrado].
function casco(cortes, cor) {
  const curva = (i) => new THREE.CatmullRomCurve3(cortes.map((c) => new THREE.Vector3(c[0], c[i], c[i + 1])));
  const [meio, tamanho] = [curva(1), curva(3)];
  const fatias = cortes.length * 6;
  const pontos = [];
  for (let f = 0; f <= fatias; f += 1) {
    const [m, t] = [meio.getPoint(f / fatias), tamanho.getPoint(f / fatias)];
    const n = 2 / THREE.MathUtils.lerp(cortes[0][5], cortes.at(-1)[5], f / fatias);
    for (let g = 0; g <= GOMOS; g += 1) {
      const [s, c] = [Math.sin((g / GOMOS) * VOLTA), Math.cos((g / GOMOS) * VOLTA)];
      pontos.push(m.y + Math.sign(s) * Math.abs(s) ** n * t.y, m.z + Math.sign(c) * Math.abs(c) ** n * t.z, m.x);
    }
  }
  const indices = [];
  for (let f = 0; f < fatias; f += 1) {
    for (let g = 0; g < GOMOS; g += 1) {
      const a = f * (GOMOS + 1) + g;
      indices.push(a, a + 1, a + GOMOS + 1, a + 1, a + GOMOS + 2, a + GOMOS + 1);
    }
  }
  const forma = new THREE.BufferGeometry();
  forma.setAttribute('position', new THREE.Float32BufferAttribute(pontos, 3));
  forma.setIndex(indices);
  forma.computeVertexNormals();
  // A cor é escolhida pelo gomo (0 = topo) e pela fatia, para as listras seguirem a forma.
  return pintar(forma, (t) => {
    const gomo = Math.floor(t / 2) % GOMOS;
    return cor(Math.min(gomo, GOMOS - 1 - gomo), Math.floor(t / 2 / GOMOS) / fatias);
  });
}

const tampa = (x, y, z, l, a, cor) => pintar(
  new THREE.CircleGeometry(1, 24).scale(l, a, 1).rotateY(Math.PI).translate(x, y, z), cor);

function corpo({ base, escura, listra, clara }) {
  const topo = (gomo) => (gomo < 2 ? listra : gomo === 2 ? clara : base);
  const lado = (gomo, fatia) => {
    if (gomo < 11) return base;
    return gomo < 13 ? listra : fatia > 0.8 ? listra : escura;
  };
  const pecas = [
    casco([[-2.8, 0, 0.2, 0.06, 0.04, 2.4], [-2.3, 0, 0.27, 0.13, 0.09, 0], [-1.5, 0, 0.36, 0.2, 0.16, 0],
      [-0.75, 0, 0.41, 0.33, 0.24, 0], [0, 0, 0.4, 0.38, 0.27, 0], [0.9, 0, 0.38, 0.29, 0.24, 0], [1.75, 0, 0.34, 0.12, 0.13, 2.6]], topo),
    casco([[-0.12, 0, 0.8, 0.17, 0.17, 2.2], [0.35, 0, 0.71, 0.23, 0.29, 0], [1.05, 0, 0.58, 0.17, 0.27, 0],
      [1.6, 0, 0.45, 0.1, 0.16, 0], [2, 0, 0.38, 0.06, 0.08, 2.2]], topo),
    tampa(0, 0.81, -0.13, 0.12, 0.11, CORES.pneu),
    caixa([0.03, 0.3, 0.75], [0, 0.88, 0.95], listra, [0.22, 0, 0]),
  ];
  for (const l of [-1, 1]) {
    pecas.push(
      casco([[-0.6, l * 0.54, 0.38, 0.19, 0.19, 3.4], [0.05, l * 0.58, 0.38, 0.25, 0.23, 0],
        [0.75, l * 0.47, 0.35, 0.21, 0.2, 0], [1.35, l * 0.3, 0.3, 0.1, 0.12, 0], [1.75, l * 0.24, 0.28, 0.05, 0.06, 2.4]], lado),
      tampa(l * 0.54, 0.39, -0.61, 0.16, 0.15, CORES.pneu),
      vara([l * 0.34, 0.66, -0.72], [l * 0.55, 0.74, -0.78], 0.015, CORES.carvao),
      caixa([0.2, 0.1, 0.05], [l * 0.6, 0.76, -0.78], listra),
    );
  }
  return pecas;
}

function cabine({ listra, clara }) {
  const esfera = (raio) => new THREE.SphereGeometry(raio, 24, 16);
  const aro = new THREE.TorusGeometry(0.3, 0.032, 8, 28, Math.PI).rotateX(-Math.PI / 2).scale(1, 1, 1.5).translate(0, 0.86, -0.48);
  return [
    pintar(esfera(1).scale(0.25, 0.1, 0.5).translate(0, 0.62, -0.6), CORES.pneu),
    pintar(esfera(0.155).translate(0, 0.77, -0.42), (t, p, i) => {
      if (Math.abs(p.getX(i)) < 0.05) return listra;
      return p.getY(i) < 0.78 && p.getZ(i) < -0.46 ? CORES.pneu : clara;
    }),
    pintar(aro, CORES.carvao),
    vara([0, 0.58, -1.02], [0, 0.86, -0.93], 0.028, CORES.carvao),
  ];
}

// Duas lâminas, a de cima quase em pé para o número aparecer.
function asaDeTras({ base, listra, clara, asa }) {
  const pecas = [
    caixa([1.36, 0.04, 0.34], [0, 0.83, 1.78], asa, [-0.18, 0, 0]),
    caixa([1.36, 0.3, 0.035], [0, 1.0, 2.02], asa, [0.42, 0, 0]),
    caixa([1.36, 0.035, 0.05], [0, 1.145, 2.09], clara),
    caixa([1.16, 0.035, 0.22], [0, 0.5, 1.98], CORES.carvao, [-0.3, 0, 0]),
  ];
  for (const l of [-1, 1]) {
    pecas.push(
      caixa([0.035, 0.66, 0.62], [l * 0.7, 0.86, 1.9], base),
      caixa([0.045, 0.1, 0.64], [l * 0.7, 1.16, 1.9], listra),
      caixa([0.04, 0.09, 0.55], [l * 0.7, 0.56, 1.9], clara),
    );
  }
  return pecas;
}

function asaDaFrente({ base, listra, clara }) {
  const lados = [-1, 1].map((l) => caixa([0.03, 0.25, 0.5], [l * 0.95, 0.2, -2.55], base));
  return [
    caixa([1.9, 0.03, 0.34], [0, 0.13, -2.66], base),
    caixa([1.8, 0.03, 0.2], [0, 0.2, -2.46], listra, [-0.4, 0, 0]),
    caixa([1.8, 0.03, 0.14], [0, 0.27, -2.32], clara, [-0.6, 0, 0]),
    ...lados,
  ];
}

// O 7 é desenhado com caixas num círculo claro, encostado na lâmina de trás.
function numeroSete({ clara }) {
  const pecas = [
    pintar(new THREE.CylinderGeometry(0.155, 0.155, 0.012, 32).rotateX(Math.PI / 2), clara),
    caixa([0.15, 0.036, 0.02], [0, 0.082, 0.01], CORES.pneu),
    caixa([0.04, 0.19, 0.02], [0.018, -0.012, 0.01], CORES.pneu, [0, 0, -0.4]),
  ];
  return pecas.map((peca) => peca.rotateX(0.42).translate(0, 1.005, 2.05));
}

function fundo() {
  const pecas = [
    caixa([1.34, 0.045, 2.3], [0, 0.11, 0.45], CORES.carvao),
    caixa([1.1, 0.04, 0.6], [0, 0.23, 1.85], CORES.carvao, [-0.36, 0, 0]),
    caixa([0.11, 0.13, 0.06], [0, 0.33, 2.16], CORES.vermelho),
    vara([0, 0.4, 1.7], [0, 0.83, 1.82], 0.035, CORES.carvao), // segura a asa de trás, e fica quando ela sai
    vara([0, 0.47, 1.7], [0, 0.49, 2.08], 0.05, CORES.metal),
    pintar(new THREE.CircleGeometry(0.036, 16).translate(0, 0.49, 2.086), CORES.pneu),
  ];
  for (const x of [-0.5, -0.26, 0.26, 0.5]) pecas.push(caixa([0.025, 0.09, 0.5], [x, 0.2, 1.87], CORES.carvao, [-0.36, 0, 0]));
  return pecas;
}

function roda({ raio, largura }, { listra, clara }) {
  const m = largura / 2;
  const perfil = [[0.56, -m * 0.86], [0.8, -m], [0.93, -m * 0.94], [1, -m * 0.72], [1, m * 0.72], [0.93, m * 0.94], [0.8, m], [0.56, m * 0.86]]
    .map(([r, y]) => new THREE.Vector2(r * raio, y));
  const pecas = [
    pintar(new THREE.LatheGeometry(perfil, 40), CORES.pneu),
    pintar(new THREE.CylinderGeometry(raio * 0.57, raio * 0.57, largura * 0.66, 32), CORES.carvao),
  ];
  for (const l of [-1, 1]) {
    pecas.push(pintar(new THREE.TorusGeometry(raio * 0.74, 0.012, 6, 40).rotateX(Math.PI / 2).translate(0, l * m, 0), listra));
    pecas.push(pintar(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12).translate(0, l * m * 0.8, 0), clara));
    for (let r = 0; r < 5; r += 1) {
      pecas.push(caixa([raio * 1.02, 0.03, 0.045], [0, l * m * 0.72, 0], CORES.metal, [0, (r * Math.PI) / 5, 0]));
    }
  }
  return pecas.map((peca) => peca.rotateZ(Math.PI / 2));
}

function suspensao() {
  const pecas = [];
  for (const [nome, { z, ...medida }] of Object.entries(RODA)) {
    for (const l of [-1, 1]) {
      const x = l * medida.x;
      const cubo = x - l * medida.largura * 0.4;
      const dentro = l * (nome === 'frente' ? 0.16 : 0.14);
      for (const [y, yDentro] of [[0.24, 0.24], [0.5, 0.46]]) {
        pecas.push(vara([cubo, y, z], [dentro, yDentro, z - 0.36], 0.018, CORES.carvao));
        pecas.push(vara([cubo, y, z], [dentro, yDentro, z + 0.3], 0.018, CORES.carvao));
      }
      pecas.push(vara([cubo, 0.24, z], [dentro, 0.56, z - 0.05], 0.016, CORES.metal));
    }
  }
  return pecas;
}

// Cada roda fica num eixo: o eixo esterça, a roda gira.
function criarRodas(cores, volante) {
  return Object.entries(RODA).flatMap(([nome, { x, z, raio }]) => [-1, 1].map((l) => {
    const eixo = new THREE.Group();
    const pneu = juntar(roda(RODA[nome], cores), { de: 'carro' });
    eixo.position.set(l * x, raio, z);
    eixo.rotation.y = nome === 'frente' ? volante : 0;
    eixo.add(pneu);
    return { nome: `roda-${nome}-${l < 0 ? 'esquerda' : 'direita'}`, eixo, pneu, raio, esterca: nome === 'frente' };
  }));
}

// Asa solta da casca, com a forma centrada no meio dela: arrancada, gira em volta de si mesma.
function criarAsa(nome, formas) {
  const { lugar } = PECAS[nome];
  const asa = juntar(formas, { de: 'carro' });
  asa.geometry.translate(...lugar.map((n) => -n));
  asa.position.set(...lugar);
  return asa;
}

export function criarCarro(cores, volante, comNumero) {
  const casca = juntar([
    ...corpo(cores), ...cabine(cores), ...fundo(), ...suspensao(),
  ], { de: 'carro' });
  const asas = {
    'asa-frente': criarAsa('asa-frente', asaDaFrente(cores)),
    'asa-tras': criarAsa('asa-tras', [...asaDeTras(cores), ...(comNumero ? numeroSete(cores) : [])]),
  };
  casca.add(...Object.values(asas)); // inclinam junto com ela na curva
  const rodas = criarRodas(cores, volante);
  const grupo = new THREE.Group();
  grupo.add(casca, ...rodas.map(({ eixo }) => eixo));
  return { grupo, casca, rodas, pecas: { ...asas, ...Object.fromEntries(rodas.map(({ nome, pneu }) => [nome, pneu])) } };
}

// Põe o carro da tela como manda a conta: lugar, rodas e a casca que inclina para fora da curva e na freada.
export function posarCarro({ grupo, casca, rodas, corda }, { x, z, rumo, v, angulo, lateral, arranque }, dt) {
  grupo.position.set(x, grupo.position.y, z);
  grupo.rotation.y = -rumo;
  for (const { eixo, pneu, raio, esterca } of rodas) {
    if (esterca) eixo.rotation.y = -angulo;
    pneu.rotation.x = (pneu.rotation.x - (v * dt) / raio) % VOLTA;
  }
  if (corda) corda.rotation.y += v * dt * GIRO_DA_CORDA;
  const inclina = (forca) => THREE.MathUtils.degToRad(DIRECAO.inclina) * THREE.MathUtils.clamp(forca / DIRECAO.aderencia, -1, 1);
  const segue = 1 - Math.exp(-6 * dt);
  casca.rotation.z += (inclina(lateral) - casca.rotation.z) * segue;
  casca.rotation.x += (inclina(arranque) * 0.4 - casca.rotation.x) * segue;
  grupo.updateMatrixWorld();
}

export function carroEmRepouso({ casca, rodas, corda }) {
  casca.rotation.set(0, 0, 0);
  if (corda) corda.rotation.y = 0;
  rodas.forEach(({ pneu }) => { pneu.rotation.x = 0; });
}
