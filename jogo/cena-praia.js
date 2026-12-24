// A praia: curva para a direita na beira do mar, com um farol no morro.
import * as THREE from 'three';
import { caixa, juntar, pintar, vara } from './carro.js';
import {
  arvore, casinha, criarAsfalto, criarBandeiras, criarCeu, criarCurvas, criarMuro, criarNuvens, criarSorteio, criarTerreno, criarTorcida,
  FIM_DA_VOLTA, fita, ladoDaPista, marcaDePneu, pinheiro, rad, suave, zebraDeDentro, zebraDeFora,
} from './cenario.js';
import { CORES, PISTA } from './numeros.js';
import { ATRAS, naPista, ondeNaPista, TRECHOS } from './pista.js';

const NIVEL_DO_MAR = -5;
const FAROL = { x: -31, z: -140, morro: 15 };
const [COMECO_DA_CURVA, FIM_DA_CURVA] = [TRECHOS[1].s, TRECHOS[2].s]; // a curva da foto aprovada
const OUTRAS_CURVAS = TRECHOS.filter(({ raio, s }) => raio && s > FIM_DA_CURVA);
const CHAO = { tamanho: [420, 440], meio: [40, -50], malha: [190, 200] };

export function altura(x, z) {
  const lado = ladoDaPista(x, z);
  const ondas = Math.sin(x * 0.09 + 1) * Math.cos(z * 0.07) + 0.5 * Math.sin(x * 0.21 + z * 0.17);
  const dentro = 13 * suave(lado, 13, 52) + ondas * suave(lado, 14, 30);
  const fora = -9 * suave(-lado, 13, 34);
  const longeDoFarol = Math.hypot((x - FAROL.x) / 1.35, z - FAROL.z);
  const morro = (FAROL.morro + 9) * (1 - suave(longeDoFarol, 7, 40)) * suave(-lado, 12, 34);
  return dentro + fora + morro + ondas * 0.35 * suave(-lado, 14, 24);
}

function corDoChao(y, plano) {
  if (y < NIVEL_DO_MAR + 1.6) return CORES.areia;
  if (plano < 0.8) return CORES.pedra;
  return y > 3 ? CORES.gramaEscura : CORES.grama;
}

function criarPista(sorteio) {
  const m = PISTA.largura / 2;
  const pecas = [...criarAsfalto(), zebraDeDentro(COMECO_DA_CURVA - 16, FIM_DA_CURVA), zebraDeFora(-ATRAS, COMECO_DA_CURVA + 6)];
  // Marcas de pneu na linha da curva e emendas do asfalto.
  for (const lado of [-2.9, -1.35, 1.1, 2.5]) pecas.push(marcaDePneu(lado, lado < 0 ? 5 : 22, FIM_DA_CURVA));
  for (let s = -4; s < 110; s += 9 + sorteio() * 9) pecas.push(fita(-m + 0.5, m - 0.5, 0.01, s, s + 0.06, 0.06, CORES.remendo));
  pecas.push(fita(0.55, 0.58, 0.01, -ATRAS, 90, 2, CORES.remendo));
  return [...pecas, ...criarCurvas(OUTRAS_CURVAS)];
}

function criarFarol() {
  const { x, z } = FAROL;
  const base = altura(x, z) - 0.3;
  const pecas = [];
  const faixas = 6;
  const raio = (f) => 2.9 - (1.2 * f) / faixas;
  for (let f = 0; f < faixas; f += 1) {
    pecas.push(pintar(new THREE.CylinderGeometry(raio(f + 1), raio(f), 2.7, 28)
      .translate(x, base + 1.35 + f * 2.7, z), f % 2 ? CORES.coral : CORES.nuvem));
  }
  const topo = base + faixas * 2.7;
  pecas.push(
    pintar(new THREE.CylinderGeometry(2.5, 2.2, 0.5, 28).translate(x, topo + 0.25, z), CORES.carvao),
    pintar(new THREE.CylinderGeometry(1.25, 1.25, 2.1, 12).translate(x, topo + 1.5, z), CORES.amarelo),
    pintar(new THREE.ConeGeometry(1.9, 1.7, 28).translate(x, topo + 3.4, z), CORES.coral),
    pintar(new THREE.SphereGeometry(0.3, 12, 8).translate(x, topo + 4.4, z), CORES.carvao),
    ...casinha(x + 8, altura(x + 8, z + 2) - 0.4, z + 2, 7, 3, 5, CORES.nuvem, CORES.coral),
  );
  for (let a = 0; a < 12; a += 1) {
    const [px, pz] = [x + Math.cos((a * Math.PI) / 6) * 2.4, z + Math.sin((a * Math.PI) / 6) * 2.4];
    pecas.push(vara([px, topo + 0.5, pz], [px, topo + 1.4, pz], 0.05, CORES.carvao));
  }
  return pecas;
}

function criarMorroDeDentro(sorteio) {
  const pecas = [];
  const casas = [[52, 17, CORES.coral], [66, 19, CORES.azul], [80, 18, CORES.amarelo], [95, 20, CORES.turquesa]];
  for (const [s, lado, telhado] of casas) {
    const p = naPista(s, lado);
    pecas.push(...casinha(p.x, altura(p.x, p.z) - 0.5, p.z, 5.4, 3.4, 4.4, CORES.nuvem, telhado));
  }
  return [...pecas, ...criarBosque(sorteio, 8, 120, 46)];
}

function criarBosque(sorteio, inicio, tamanho, quantas) {
  const pecas = [];
  for (let i = 0; i < quantas; i += 1) {
    const p = naPista(inicio + sorteio() * tamanho, 21 + sorteio() * 30);
    if (ondeNaPista(p.x, p.z).lado < 18) continue; // passou do meio e caiu do outro lado da pista
    const y = altura(p.x, p.z);
    const t = 4.5 + sorteio() * 3.5;
    const tipo = sorteio();
    if (tipo < 0.4) pecas.push(...pinheiro(p.x, y, p.z, t * 1.25));
    else pecas.push(...arvore(p.x, y, p.z, t, tipo < 0.7 ? CORES.copa : CORES.copaClara, sorteio));
  }
  return pecas;
}

// O que só se vê dando a volta. Sorteio à parte: o de cima não muda, e a foto aprovada também não.
function criarOutroLado(sorteio) {
  return [
    ...OUTRAS_CURVAS.flatMap(({ s }) => criarTorcida(sorteio, s - 6, 6, altura)),
    ...criarBosque(sorteio, FIM_DA_CURVA, FIM_DA_VOLTA - FIM_DA_CURVA - 30, 80),
  ];
}

function criarMarDeTras(sorteio) {
  return Array.from({ length: 200 }, () => {
    const [d, a] = [170 + sorteio() ** 2 * 700, rad(20 + sorteio() * 260)];
    const l = 2 + d * 0.035 * (0.5 + sorteio());
    return pintar(new THREE.CircleGeometry(1, 10).scale(l, 0.25 + d * 0.004, 1).rotateX(-Math.PI / 2)
      .rotateY(-a).translate(80 + Math.sin(a) * d, NIVEL_DO_MAR + 0.08, -Math.cos(a) * d), CORES.marClaro);
  });
}

function criarMar(sorteio) {
  const pecas = [pintar(new THREE.PlaneGeometry(5000, 5000).rotateX(-Math.PI / 2).translate(0, NIVEL_DO_MAR, 0), CORES.mar)];
  for (let i = 0; i < 170; i += 1) {
    const d = 60 + sorteio() ** 2 * 700;
    const a = rad(-75 + sorteio() * 90);
    const l = 2 + d * 0.035 * (0.5 + sorteio());
    pecas.push(pintar(new THREE.CircleGeometry(1, 10).scale(l, 0.25 + d * 0.004, 1).rotateX(-Math.PI / 2)
      .translate(Math.sin(a) * d, NIVEL_DO_MAR + 0.08, -Math.cos(a) * d), CORES.marClaro));
  }
  for (const [x, z, t, vela] of [[-98, -165, 1.5, CORES.nuvem], [-150, -210, 1.9, CORES.amarelo], [-190, -420, 3, CORES.coral]]) {
    const pano = new THREE.BufferGeometry();
    pano.setAttribute('position', new THREE.Float32BufferAttribute([0.2, 1.6, 0, 0.2, 9, 0, 4, 1.6, 0, -0.2, 1.6, 0, -0.2, 7.5, 0, -2.8, 1.6, 0], 3));
    pano.computeVertexNormals();
    pecas.push(
      pintar(pano.scale(t, t, t).translate(x, NIVEL_DO_MAR, z), vela),
      caixa([6 * t, 1.1 * t, 1.6 * t], [x, NIVEL_DO_MAR + 0.6 * t, z], CORES.tronco),
      vara([x, NIVEL_DO_MAR, z], [x, NIVEL_DO_MAR + 9.6 * t, z], 0.1 * t, CORES.carvao),
    );
  }
  return pecas;
}

function criarIlhas() {
  const pecas = [];
  for (const [x, z, l, a] of [[-620, -1100, 210, 62], [-420, -1250, 170, 40], [260, -1200, 330, 85], [560, -1000, 240, 60]]) {
    pecas.push(pintar(new THREE.SphereGeometry(1, 24, 12).scale(l, a, 60).translate(x, NIVEL_DO_MAR, z), CORES.ilha));
  }
  return pecas;
}

const NUVENS = {
  daFrente: [[-35, 9, 1.9], [-20, 15.5, 1.3], [-3, 7.5, 0.9], [8, 13, 2.2], [23, 7.5, 1.1], [33, 15, 1.7], [46, 9, 1.8], [-52, 16, 1.6]],
  deTras: [[72, 13, 1.9], [95, 8, 1.2], [118, 15, 2.1], [143, 9, 1.5], [168, 13, 1.8], [192, 8, 1.1], [215, 15, 2], [240, 9, 1.4], [264, 14, 1.8], [286, 9, 1.2]],
};

export function criarPaisagem() {
  const [sorteio, outro] = [criarSorteio(7), criarSorteio(23)]; // o 2º é do que só se vê dando a volta: com ele, a foto aprovada não muda
  return [
    juntar([criarTerreno({ ...CHAO, altura, cor: corDoChao }), ...criarMar(sorteio), ...criarPista(sorteio), ...criarMarDeTras(outro)], { de: 'chao', sombra: false }),
    juntar([...criarMuro(), ...criarBandeiras(), ...criarFarol(), ...criarMorroDeDentro(sorteio), ...criarTorcida(sorteio, 24, 13, altura)]),
    juntar(criarOutroLado(outro)),
    juntar([criarCeu(), ...criarIlhas(), ...criarNuvens(sorteio, NUVENS.daFrente), ...criarNuvens(outro, NUVENS.deTras)], { luz: false }),
  ];
}
