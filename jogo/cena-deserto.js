// O deserto: retas longas entre mesas de pedra vermelha, com um arco por cima da reta da largada.
import * as THREE from 'three';
import { caixa, juntar, pintar, vara } from './carro.js';
import {
  criarAsfalto, criarBandeiras, criarCeu, criarCurvas, criarMuro, criarNuvens, criarSorteio, criarTerreno, criarTorcida,
  entortar, espalhar, ladoDaPista, meioDe, pedra, suave,
} from './cenario.js';
import { CORES } from './numeros.js';
import { naPista, TRECHOS } from './pista.js';

const CHAO = { tamanho: [520, 540], meio: [115, -42], malha: [220, 230] };
const FUNDO = -5; // metros: o chão liso de longe
const AREA = [-110, 340, -290, 210]; // onde nascem os cactos: x de, x até, z de, z até
const ARCO = { metro: 78, raio: 15, grosso: 3.4 };
const CAIXA_DAGUA = { x: 62, z: -40 };
const CURVAS = TRECHOS.filter(({ raio }) => raio);
const MESAS = [
  { x: -120, z: -330, l: 70, p: 50, alto: 62 }, { x: -230, z: -210, l: 60, p: 60, alto: 44 }, { x: 60, z: -430, l: 95, p: 60, alto: 80 },
  { x: 300, z: -400, l: 80, p: 70, alto: 58 }, { x: 430, z: -170, l: 70, p: 90, alto: 74 }, { x: 400, z: 110, l: 90, p: 60, alto: 52 },
  { x: 170, z: 330, l: 110, p: 60, alto: 66 }, { x: -160, z: 260, l: 80, p: 60, alto: 48 }, { x: 105, z: -95, l: 17, p: 13, alto: 21 },
  // As agulhas: finas e altas.
  { x: 78, z: -118, l: 5, p: 5, alto: 27 }, { x: 258, z: -60, l: 7, p: 6, alto: 34 }, { x: 262, z: -34, l: 5, p: 5, alto: 22 }, { x: 60, z: 20, l: 6, p: 5, alto: 24 },
];
const BALOES = [
  { x: 34, y: 66, z: -300, t: 1.1, cores: ['coral', 'faixa'] }, { x: -95, y: 52, z: -250, t: 0.9, cores: ['turquesa', 'amarelo'] },
  { x: 330, y: 74, z: -210, t: 1.2, cores: ['amarelo', 'coral'] }, { x: 250, y: 58, z: 190, t: 1, cores: ['roxo', 'faixa'] }, { x: -110, y: 70, z: 90, t: 1, cores: ['azul', 'faixa'] },
];
const NUVENS = [[-40, 17, 0.9], [-8, 23, 1.1], [30, 18, 1], [90, 20, 1.1], [150, 16, 0.9], [210, 21, 1.1], [280, 18, 1]];

export function altura(x, z) {
  const longe = Math.abs(ladoDaPista(x, z));
  const dunas = 1.8 * Math.sin(x * 0.035 + 1) * Math.cos(z * 0.03) + 0.8 * Math.sin(x * 0.08 + z * 0.05);
  const beira = Math.max(Math.abs(x - CHAO.meio[0]) / CHAO.tamanho[0], Math.abs(z - CHAO.meio[1]) / CHAO.tamanho[1]) * 2; // 1 na borda do chão desenhado
  return (1.6 + dunas) * suave(longe, 14, 46) + (FUNDO - 4) * suave(beira, 0.7, 1);
}

const corDoChao = (y, plano) => (plano < 0.985 ? CORES.gramaEscura : CORES.grama);

// Mesa de pedra: topo chato, paredes em faixas de cor e um monte de areia no pé.
function mesa(sorteio, { x, z, l, p, alto }) {
  const chao = Math.min(altura(x, z), 0);
  const faixas = [CORES.pedraEscura, CORES.pedra, CORES.pedra, CORES.pedraClara, CORES.pedra, CORES.pedraEscura, CORES.pedraClara, CORES.pedra, CORES.pedra];
  const parede = entortar(new THREE.CylinderGeometry(0.8, 1, alto, 14, faixas.length), 14, 0.42, sorteio).scale(l, 1, p).translate(x, chao + alto / 2 - 1, z);
  const monte = entortar(new THREE.CylinderGeometry(0.98, 1.45, alto * 0.3, 14, 1), 14, 0.2, sorteio).scale(l, 1, p).translate(x, chao + alto * 0.15 - 1, z);
  return [
    pintar(parede, (t, pos) => {
      const subiu = (meioDe(pos, t).y - chao + 1) / alto; // 0 no pé, 1 no topo
      return faixas[Math.min(faixas.length - 1, Math.max(0, Math.floor(subiu * faixas.length)))];
    }),
    pintar(monte, CORES.gramaEscura),
  ];
}

// Meio anel de pedra, mais grosso nas pernas, por cima da pista.
function criarArco(sorteio) {
  const { metro, raio, grosso } = ARCO;
  const { x, z, rumo } = naPista(metro);
  const [emVolta, aoLongo] = [12, 30];
  const forma = new THREE.TorusGeometry(raio, grosso, emVolta, aoLongo, Math.PI);
  const p = forma.attributes.position;
  const tortos = Array.from({ length: aoLongo + 1 }, () => 1 + (sorteio() - 0.5) * 0.3);
  for (let i = 0; i < p.count; i += 1) {
    const [px, py, coluna] = [p.getX(i), p.getY(i), i % (aoLongo + 1)];
    const [volta, longe] = [Math.atan2(py, px), Math.hypot(px, py)];
    const gordo = (1 + 0.5 * Math.abs(Math.cos(volta))) * (tortos[coluna] + tortos[Math.max(0, coluna - 1)]) / 2;
    const novo = Math.max(raio - 3.6, raio + (longe - raio) * gordo); // por dentro ele nunca chega perto do muro
    p.setXYZ(i, Math.cos(volta) * novo, Math.sin(volta) * novo - 1, p.getZ(i) * gordo);
  }
  const solta = forma.toNonIndexed();
  solta.computeVertexNormals();
  const faixas = [CORES.pedra, CORES.pedra, CORES.pedraClara, CORES.pedra, CORES.pedraEscura];
  return pintar(solta.rotateY(-rumo).translate(x, 0, z), (t, pos) => faixas[Math.floor((meioDe(pos, t).y + 2) / 2.3) % faixas.length]);
}

// Balão listrado, com o cesto pendurado. A metade de baixo é mais comprida e mais estreita.
function balao({ x, y, z, t, cores }) {
  const [gomos, raio] = [12, 8 * t];
  const bola = new THREE.SphereGeometry(raio, gomos * 2, 14).toNonIndexed();
  const p = bola.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const desce = Math.min(0, p.getY(i) / raio); // 0 no meio, -1 embaixo
    p.setXYZ(i, p.getX(i) * (1 + desce * 0.18), p.getY(i) * (desce < 0 ? 1.28 : 1), p.getZ(i) * (1 + desce * 0.18));
  }
  bola.computeVertexNormals();
  const pintada = pintar(bola, (i, pos) => {
    const meio = meioDe(pos, i);
    return CORES[cores[Math.floor((Math.atan2(meio.z, meio.x) / (Math.PI * 2) + 1) * gomos) % 2]];
  }).translate(x, y, z);
  const cordas = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => vara([x + a * t, y - 13.4 * t, z + b * t], [x + a * 2.2 * t, y - 9.4 * t, z + b * 2.2 * t], 0.09 * t, CORES.tronco));
  return [pintada, ...cordas, caixa([2.4 * t, 1.8 * t, 2.4 * t], [x, y - 14.2 * t, z], CORES.tronco)];
}

function cacto(x, y, z, t) {
  const tronco = (raio, alto, dx, dy) => pintar(new THREE.CapsuleGeometry(raio * t, alto * t, 4, 10).translate(x + dx * t, y + dy * t, z), CORES.cacto);
  return [
    tronco(0.13, 0.9, 0, 0.45), tronco(0.085, 0.26, -0.34, 0.6), tronco(0.085, 0.3, 0.32, 0.74),
    vara([x - 0.34 * t, y + 0.44 * t, z], [x, y + 0.4 * t, z], 0.08 * t, CORES.cacto), vara([x, y + 0.52 * t, z], [x + 0.32 * t, y + 0.56 * t, z], 0.08 * t, CORES.cacto),
  ];
}

function criarCaixaDagua() {
  const { x, z } = CAIXA_DAGUA;
  const y = altura(x, z);
  const pernas = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => vara([x + a * 2.6, y - 0.5, z + b * 2.6], [x + a * 1.7, y + 9, z + b * 1.7], 0.16, CORES.tronco));
  return [
    ...pernas,
    pintar(new THREE.CylinderGeometry(2.7, 2.7, 4.2, 18).translate(x, y + 11, z), CORES.creme),
    pintar(new THREE.CylinderGeometry(2.75, 2.75, 0.7, 18).translate(x, y + 11.4, z), CORES.coral),
    pintar(new THREE.ConeGeometry(3.1, 1.9, 18).translate(x, y + 14, z), CORES.coral),
  ];
}

export function criarPaisagem() {
  const sorteio = criarSorteio(5);
  const longe = pintar(new THREE.PlaneGeometry(5000, 5000).rotateX(-Math.PI / 2).translate(0, FUNDO, 0), CORES.grama);
  const pedras = espalhar(sorteio, 90, { area: AREA, longe: [12.5, 70] }, (x, z) => [pedra(x, altura(x, z), z, 0.7 + sorteio() * 1.8, CORES.pedra, sorteio)]);
  const cactos = espalhar(sorteio, 150, { area: AREA, longe: [14, 90] }, (x, z) => cacto(x, altura(x, z) - 0.2, z, 3 + sorteio() * 2.6));
  return [
    juntar([criarTerreno({ ...CHAO, altura, cor: corDoChao }), longe, ...criarAsfalto(), ...criarCurvas(CURVAS)], { de: 'chao', sombra: false }),
    juntar([
      ...criarMuro(-1), ...criarMuro(1), ...criarBandeiras(36), criarArco(sorteio), ...criarCaixaDagua(), ...cactos, ...pedras,
      ...CURVAS.slice(0, 2).flatMap(({ s, raio }) => criarTorcida(sorteio, s, 5, altura, Math.sign(raio))),
    ]),
    juntar([...MESAS.flatMap((lugar) => mesa(sorteio, lugar)), ...BALOES.flatMap(balao)]),
    juntar([criarCeu(0.3), ...criarNuvens(sorteio, NUVENS)], { luz: false }),
  ];
}
