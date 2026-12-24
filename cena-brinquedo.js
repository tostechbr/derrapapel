// O que só existe na skin de brinquedo: a pista em peças encaixadas, os brinquedos gigantes na beira e a chave de corda nos carros.
import * as THREE from 'three';
import { bloco } from './acabamento.js';
import { caixa, juntar, pintar, vara } from './carro.js';
import { fita, FIM_DA_VOLTA, ladoDaPista, meioDe, suave } from './cenario.js';
import { CORES, PISTA } from './numeros.js';
import { ATRAS, naPista, TRECHOS } from './pista.js';

const PECA = { cada: 14, risco: 0.09, lados: [-3.6, 3.6], raio: 0.62, avanca: 0.42 }; // metros
const DEITADO = -Math.PI / 2;

// A emenda entre 2 peças de pista: um risco de lado a lado e 2 encaixes redondos, como de quebra-cabeça.
export function criarEncaixes() {
  const pecas = [];
  for (let s = 6 - ATRAS; s < FIM_DA_VOLTA - 2; s += PECA.cada) {
    pecas.push(fita(-PISTA.largura / 2, PISTA.largura / 2, 0.014, s, s + PECA.risco, PECA.risco, CORES.remendo));
    for (const lado of PECA.lados) {
      const { x, z } = naPista(s + PECA.avanca, lado);
      const disco = (forma, y, cor) => pintar(forma.rotateX(DEITADO).translate(x, y, z), cor);
      pecas.push(disco(new THREE.CircleGeometry(PECA.raio, 28), 0.018, CORES.asfalto), disco(new THREE.RingGeometry(PECA.raio, PECA.raio + PECA.risco, 28), 0.02, CORES.remendo));
    }
  }
  return pecas;
}

// Bola de praia, 6 gomos de cor com branco no meio.
function bola(x, y, z, t) {
  const gomos = [CORES.coral, CORES.faixa, CORES.amarelo, CORES.faixa, CORES.turquesa, CORES.faixa];
  const forma = pintar(new THREE.SphereGeometry(t, 48, 28).toNonIndexed(), (i, pos) => {
    const meio = meioDe(pos, i);
    if (Math.abs(meio.y) > t * 0.93) return CORES.faixa;
    return gomos[Math.floor((Math.atan2(meio.z, meio.x) / (Math.PI * 2) + 1) * gomos.length) % gomos.length];
  });
  return [forma.rotateZ(0.5).rotateX(0.4).translate(x, y + t * 0.96, z)];
}

// Letras de barras: [largura, altura, x, y], em partes do cubo.
const LETRAS = {
  L: [[0.13, 0.52, -0.13, 0], [0.38, 0.13, 0, -0.2]],
  T: [[0.13, 0.52, 0, 0], [0.42, 0.13, 0, 0.2]],
  H: [[0.13, 0.52, -0.15, 0], [0.13, 0.52, 0.15, 0], [0.3, 0.13, 0, 0]],
};

function cubo(x, y, z, t, giro, cor, letra) {
  const [pi, meio] = [Math.PI, t / 2];
  const lados = [0, pi / 2, pi, -pi / 2].flatMap((vira) => [
    pintar(bloco(t * 0.78, t * 0.78, t * 0.06).translate(0, 0, meio).rotateY(vira), CORES.faixa),
    ...LETRAS[letra].map(([l, a, px, py]) => pintar(bloco(l * t, a * t, t * 0.06).translate(px * t, py * t, meio + t * 0.03).rotateY(vira), cor)),
  ]);
  return [pintar(new THREE.BoxGeometry(t * 0.97, t * 0.97, t * 0.97), cor), pintar(bloco(t, t, t), cor), ...lados].map((forma) => forma.rotateY(giro).translate(x, y + meio, z));
}

const cubos = (x, y, z, t) => [
  ...cubo(x - t * 0.72, y, z, t * 1.3, 0.35, CORES.coral, 'L'), ...cubo(x + t * 0.8, y, z + t * 0.2, t * 1.3, -0.25, CORES.azulForte, 'T'),
  ...cubo(x + t * 0.05, y + t * 1.3, z + t * 0.1, t * 1.15, 0.1, CORES.verde, 'H'),
];

// Argolas de empilhar.
function argolas(x, y, z, t) {
  const cores = [CORES.vermelho, CORES.laranja, CORES.amarelo, CORES.verde, CORES.azulForte];
  const grossura = 0.3 * t;
  return [
    pintar(new THREE.CylinderGeometry(1.15 * t, 1.25 * t, 0.25 * t, 40).translate(x, y + 0.12 * t, z), CORES.faixa),
    ...cores.map((cor, i) => pintar(new THREE.TorusGeometry((0.86 - i * 0.12) * t, grossura, 16, 40).rotateX(DEITADO).translate(x, y + 0.5 * t + i * grossura * 1.75, z), cor)),
    pintar(new THREE.SphereGeometry(0.34 * t, 24, 16).translate(x, y + 0.72 * t + cores.length * grossura * 1.75, z), CORES.coral),
  ];
}

// 3 lápis de cor fincados no chão, do tamanho de árvores.
function lapisDeCor(x, y, z, t) {
  return [[-0.9, 0, 2.6, CORES.roxo], [0, 0.5, 3.3, CORES.laranja], [0.95, -0.1, 2.2, CORES.turquesa]].flatMap(([dx, dz, alto, cor]) => {
    const em = (forma, sobe, tinta) => pintar(forma.translate(x + dx * t, y + sobe * t, z + dz * t), tinta);
    return [
      em(new THREE.CylinderGeometry(0.36 * t, 0.36 * t, alto * t, 6), alto / 2 - 0.2, cor),
      em(new THREE.CylinderGeometry(0.14 * t, 0.36 * t, 0.55 * t, 6), alto + 0.07, CORES.areia),
      em(new THREE.ConeGeometry(0.14 * t, 0.24 * t, 6), alto + 0.46, cor),
    ];
  });
}

const TIPOS = [cubos, argolas, bola, lapisDeCor];
const NA_LARGADA = { s: 34, lado: -14, tipo: bola, t: 2.4 };

// Um brinquedo do lado de fora de cada curva, bem na frente de quem chega, e um na largada. altura: a conta do chão.
export function criarGigantes(altura) {
  const nasCurvas = TRECHOS.filter(({ raio }) => raio).map(({ s, raio, tamanho }, i) => ({ s: s + tamanho * 0.35, lado: -Math.sign(raio) * 15.5, tipo: TIPOS[i % TIPOS.length], t: 2.3 }));
  return [NA_LARGADA, ...nasCurvas].flatMap(({ s, lado, tipo, t }) => {
    const { x, z, rumo } = naPista(s, lado);
    if (Math.abs(ladoDaPista(x, z)) < 13) return []; // cairia em outro pedaço da pista
    const y = altura(x, z) - 0.15;
    return tipo(0, 0, 0, t).map((forma) => forma.rotateY(-rumo).translate(x, y, z));
  });
}

// A chave de dar corda, em cima do motor. Gira com o carro: é ela que diz que ele é de brinquedo.
export function criarCorda() {
  const argola = (l) => pintar(new THREE.TorusGeometry(0.14, 0.042, 12, 28).scale(1.2, 1, 0.9).translate(l * 0.19, 0.3, 0), CORES.ouro);
  const corda = juntar([vara([0, -0.1, 0], [0, 0.3, 0], 0.045, CORES.ouro), pintar(new THREE.SphereGeometry(0.07, 16, 12).translate(0, 0.3, 0), CORES.ouro), argola(-1), argola(1)], { de: 'metal' });
  corda.position.set(0, 1.02, 0.8);
  return corda;
}

// Mancha escura embaixo do carro: sem ela o plástico parece flutuar na luz de estúdio.
export function criarContato() {
  const forma = new THREE.PlaneGeometry(2.7, 6.2, 12, 24).rotateX(DEITADO).translate(0, 0.012, -0.3);
  const p = forma.attributes.position;
  const cores = Array.from({ length: p.count }, (_, i) => {
    const longe = Math.hypot(p.getX(i) / 1.35, (p.getZ(i) + 0.3) / 3.1);
    return [0.05, 0.05, 0.1, 0.62 * (1 - suave(longe, 0.45, 1))];
  }).flat();
  forma.setAttribute('color', new THREE.Float32BufferAttribute(cores, 4));
  return new THREE.Mesh(forma, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
}
