// Peças de paisagem que servem em qualquer mapa: chão, asfalto, zebra, muro, árvore, casa, torcida, nuvem e céu. Nada aqui sabe do lápis.
import * as THREE from 'three';
import { caixa, pintar, vara } from './carro.js';
import { CORES, PISTA } from './numeros.js';
import { ATRAS, naPista, TOTAL } from './pista.js';
import { SKIN } from './skins.js';

export const rad = THREE.MathUtils.degToRad;
export const suave = THREE.MathUtils.smoothstep;
export const FIM_DA_VOLTA = TOTAL - ATRAS;
const MEIA_PISTA = PISTA.largura / 2;
const EIXO_DA_PISTA = Array.from({ length: Math.ceil(TOTAL / 3) }, (_, i) => naPista(-ATRAS + i * 3));

// Sorteio com semente: a mesma cena sai igual toda vez.
export function criarSorteio(semente) {
  let n = semente;
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A quantos metros da pista o ponto está; negativo à esquerda dela.
export function ladoDaPista(x, z) {
  let perto = Infinity;
  let lado = 0;
  for (const p of EIXO_DA_PISTA) {
    const [dx, dz] = [x - p.x, z - p.z];
    const d = dx * dx + dz * dz;
    if (d < perto) { perto = d; lado = Math.sqrt(d) * Math.sign(dx * Math.cos(p.rumo) + dz * Math.sin(p.rumo)); }
  }
  return lado;
}

// O chão. "altura" diz quanto ele sobe em cada ponto; "cor" recebe a altura, o quanto ele é plano ali (1 = plano), x e z. Medidas em metros; malha: quantos pedaços.
export function criarTerreno({ tamanho, meio, malha, altura, cor }) {
  const forma = new THREE.PlaneGeometry(...tamanho, ...malha).rotateX(-Math.PI / 2).translate(meio[0], 0, meio[1]);
  const p = forma.attributes.position;
  for (let i = 0; i < p.count; i += 1) p.setY(i, altura(p.getX(i), p.getZ(i)) - 0.04);
  forma.computeVertexNormals();
  const n = new THREE.Vector3();
  const solta = forma.toNonIndexed();
  return pintar(solta, (_, pos, i) => cor(pos.getY(i), n.fromBufferAttribute(solta.attributes.normal, i).y, pos.getX(i), pos.getZ(i)), 1);
}

// Fita que segue a pista: [lado de dentro, lado de fora], altura, começo, fim, e a cor de cada pedaço.
export function fita(ladoA, ladoB, y, de, ate, passo, cor, yB = y) {
  const pontos = [];
  const cores = [];
  for (let s = de, i = 0; s < ate; s += passo, i += 1) {
    const seguinte = Math.min(s + passo, FIM_DA_VOLTA);
    const [a, b, c, d] = [[s, ladoA, y], [s, ladoB, yB], [seguinte, ladoA, y], [seguinte, ladoB, yB]].map(([q, lado, h]) => {
      const p = naPista(q, lado);
      return [p.x, h, p.z];
    });
    pontos.push(...a, ...b, ...c, ...b, ...d, ...c);
    cores.push(typeof cor === 'function' ? cor(i) : cor);
  }
  const forma = new THREE.BufferGeometry();
  forma.setAttribute('position', new THREE.Float32BufferAttribute(pontos, 3));
  forma.computeVertexNormals();
  return pintar(forma, (t) => cores[Math.floor(t / 2)]);
}

// O asfalto e as linhas das beiras, na volta toda.
export function criarAsfalto() {
  const [m, de, ate] = [MEIA_PISTA, -ATRAS, FIM_DA_VOLTA];
  return [
    fita(-m, m, 0, de, ate, 2, CORES.asfalto),
    fita(-m + 0.15, -m + 0.45, 0.012, de, ate, 2, CORES.faixa),
    fita(m - 0.45, m - 0.15, 0.012, de, ate, 2, CORES.faixa),
  ];
}

export const corDaZebra = (i) => (i % 2 ? CORES.faixa : CORES.azul);
export const zebraDeDentro = (de, ate) => fita(MEIA_PISTA - 0.1, MEIA_PISTA + PISTA.zebra, 0.03, de, ate, 1.5, corDaZebra, 0.12);
export const zebraDeFora = (de, ate) => fita(-MEIA_PISTA - PISTA.zebra, -MEIA_PISTA + 0.1, 0.12, de, ate, 1.5, corDaZebra, 0.03);
export const marcaDePneu = (lado, de, ate) => fita(lado - 0.16, lado + 0.16, 0.008, de, ate, 2, CORES.remendo);

// Em cada curva: zebra do lado de dentro, zebra de fora na entrada e as marcas de pneu na linha de quem corre.
export function criarCurvas(curvas) {
  return curvas.flatMap(({ s, raio, tamanho }) => {
    const [entrada, saida] = [[s - 34, s + 4], [s - 10, s + tamanho + 4]];
    const zebras = raio > 0 ? [zebraDeDentro(...saida), zebraDeFora(...entrada)] : [zebraDeFora(...saida), zebraDeDentro(...entrada)];
    return [...zebras, ...[-1.2, 0.4, 2.6].map((lado) => marcaDePneu(lado * Math.sign(raio), s - 22, s + tamanho))];
  });
}

// Muro na volta toda. lado: -1 à esquerda, 1 à direita.
export function criarMuro(lado = -1) {
  const beira = lado * PISTA.muro;
  const cores = [CORES.turquesa, CORES.faixa, CORES.coral, CORES.faixa, CORES.amarelo, CORES.faixa];
  const [de, ate] = [-ATRAS, FIM_DA_VOLTA];
  return [
    fita(beira, beira, 0, de, ate, 2, CORES.muro, 0.62),
    fita(Math.min(beira, beira + lado * 0.35), Math.max(beira, beira + lado * 0.35), 0.98, de, ate, 2, CORES.faixa),
    fita(beira, beira, 0.62, de, ate, 2, (i) => cores[i % cores.length], 0.98),
  ];
}

// Uma bandeira a cada tantos metros, atrás do muro.
export function criarBandeiras(cada = 12, lado = -1) {
  const pecas = [];
  const cores = [CORES.coral, CORES.amarelo, CORES.turquesa, CORES.laranja];
  for (let s = cada, i = 0; s < FIM_DA_VOLTA; s += cada, i += 1) {
    const p = naPista(s, lado * (PISTA.muro + 0.7));
    pecas.push(vara([p.x, 0, p.z], [p.x, 5, p.z], 0.06, CORES.muro));
    const pano = new THREE.BufferGeometry();
    pano.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 1.3, 0, 2.3, 0.65, 0.3], 3));
    pano.computeVertexNormals();
    pecas.push(pintar(pano.translate(p.x, 3.7, p.z), cores[i % cores.length]));
  }
  return pecas;
}

export function casinha(x, y, z, l, a, p, parede, telhado) {
  const beiral = new THREE.CylinderGeometry(0.001, l * 0.76, a * 0.7, 4, 1).rotateY(Math.PI / 4).scale(1, 1, p / l);
  return [
    caixa([l, a, p], [x, y + a / 2, z], parede),
    pintar(beiral.translate(x, y + a * 1.35, z), telhado),
    caixa([l * 0.18, a * 0.6, 0.1], [x - l * 0.2, y + a * 0.3, z + p / 2], CORES.tronco),
    caixa([l * 0.2, a * 0.28, 0.1], [x + l * 0.2, y + a * 0.6, z + p / 2], CORES.ceuAlto),
  ];
}

export function pinheiro(x, y, z, t) {
  const pecas = [vara([x, y - 0.5, z], [x, y + t * 0.3, z], t * 0.045, CORES.tronco)];
  for (let i = 0; i < 4; i += 1) {
    pecas.push(pintar(new THREE.ConeGeometry(t * (0.27 - i * 0.055), t * 0.34, 14)
      .translate(x, y + t * (0.34 + i * 0.18), z), CORES.pinho));
  }
  return pecas;
}

export function arvore(x, y, z, t, cor, sorteio) {
  const pecas = [vara([x, y - 0.5, z], [x, y + t * 0.55, z], t * 0.05, CORES.tronco, t * 0.035)];
  for (const [dx, dy, r] of [[0, 0.72, 0.32], [-0.22, 0.6, 0.23], [0.24, 0.62, 0.24]]) {
    const giro = sorteio() * 6;
    pecas.push(pintar(new THREE.SphereGeometry(t * r, 18, 12).scale(1, 0.82, 1)
      .translate(x + dx * t * Math.cos(giro), y + dy * t, z + dx * t * Math.sin(giro)), cor));
  }
  return pecas;
}

// Guarda-sóis e gente ao lado da pista, um grupo a cada 5,5 m. altura: a conta do chão; vira: 1 à direita, -1 à esquerda.
export function criarTorcida(sorteio, inicio, grupos, altura, vira = 1) {
  const pecas = [];
  const roupas = [CORES.coral, CORES.amarelo, CORES.turquesa, CORES.azul, CORES.laranja, CORES.nuvem];
  const sortear = () => roupas[Math.floor(sorteio() * roupas.length)];
  for (let i = 0; i < grupos; i += 1) {
    const p = naPista(inicio + i * 5.5 + sorteio() * 2, vira * (12.5 + (i % 3) * 2.2));
    const y = altura(p.x, p.z);
    const [cor, outra] = [sortear(), CORES.nuvem];
    const guarda = new THREE.ConeGeometry(1.75, 0.85, 10, 1);
    pecas.push(vara([p.x, y, p.z], [p.x, y + 2.5, p.z], 0.05, CORES.tronco));
    pecas.push(pintar(guarda.translate(p.x, y + 2.7, p.z), (t) => (t % 2 ? cor : outra)));
    for (const dx of [-0.9, 0.75, 1.7]) {
      const [x, z] = [p.x + dx, p.z + 0.5 + sorteio()];
      const chao = altura(x, z);
      pecas.push(pintar(new THREE.CapsuleGeometry(0.27, 0.75, 4, 10).translate(x, chao + 0.6, z), sortear()));
      pecas.push(pintar(new THREE.SphereGeometry(0.23, 12, 8).translate(x, chao + 1.45, z), CORES.areia));
    }
  }
  return pecas;
}

// O meio do triângulo t: serve para pintar por altura ou por direção.
export function meioDe(pos, t) {
  const media = (ler) => (ler(t * 3) + ler(t * 3 + 1) + ler(t * 3 + 2)) / 3;
  return { x: media((i) => pos.getX(i)), y: media((i) => pos.getY(i)), z: media((i) => pos.getZ(i)) };
}

// Entorta uma forma redonda e em pé: cada coluna de pontos anda para fora ou para dentro. quanto: 0.3 = até 15% para cada lado.
export function entortar(forma, colunas, quanto, sorteio) {
  const tortos = Array.from({ length: colunas }, () => 1 + (sorteio() - 0.5) * quanto);
  const p = forma.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const torto = tortos[Math.round(((Math.atan2(p.getX(i), p.getZ(i)) / (Math.PI * 2) + 1) % 1) * colunas) % colunas];
    p.setXYZ(i, p.getX(i) * torto, p.getY(i), p.getZ(i) * torto);
  }
  const solta = forma.toNonIndexed();
  solta.computeVertexNormals();
  return solta;
}

// Pedra solta, meio enterrada.
export function pedra(x, y, z, t, cor, sorteio) {
  const forma = entortar(new THREE.CylinderGeometry(0.45 * t, t, t * (0.7 + sorteio() * 0.6), 7, 1), 7, 0.6, sorteio);
  return pintar(forma.rotateY(sorteio() * 6).translate(x, y + t * 0.25, z), cor);
}

// Espalha coisas pelo chão. area: [x de, x até, z de, z até]; longe: [mínimo, máximo] em metros da pista. "por" recebe x, z e o sorteio, e devolve as peças.
export function espalhar(sorteio, quantas, { area: [x0, x1, z0, z1], longe: [perto, fim] }, por) {
  return Array.from({ length: quantas }, () => [x0 + sorteio() * (x1 - x0), z0 + sorteio() * (z1 - z0)])
    .filter(([x, z]) => { const d = Math.abs(ladoDaPista(x, z)); return d >= perto && d <= fim; })
    .flatMap(([x, z]) => por(x, z, sorteio));
}

// Nuvem recortada em papel: bolas em fila, chatas embaixo, com uma sombra por dentro.
function nuvem(sorteio, azimute, subida, t) {
  const bolas = Array.from({ length: 7 }, (_, i) => ({ x: (i - 3) * 27, r: 17 + 24 * Math.cos((i - 3) / 2.4) * (0.6 + sorteio() * 0.6) }));
  const contorno = [];
  for (let x = -112; x <= 112; x += 2) {
    const y = Math.max(0, ...bolas.map((b) => Math.sqrt(Math.max(0, b.r ** 2 - (x - b.x) ** 2))));
    contorno.push(new THREE.Vector2(x, y));
  }
  for (let x = 108; x >= -108; x -= 6) contorno.push(new THREE.Vector2(x, -5 * Math.abs(Math.sin(x * 0.06)) - 2));
  const sombra = contorno.map(({ x, y }) => new THREE.Vector2(x * 0.8 + 12, y > 0 ? y * (0.34 + 0.12 * Math.sin(x * 0.19)) : y + 1.5));
  return [[contorno, CORES.nuvem, 1500], [sombra, CORES.nuvemSombra, 1490]].map(([linha, cor, d]) => pintar(
    new THREE.ShapeGeometry(new THREE.Shape(linha)).scale(t * 1.15, t, 1).translate(0, 0, -d).rotateX(subida).rotateY(-azimute), cor));
}

// Nuvem de brinquedo: bolas de algodão, claras em cima e mais escuras embaixo.
function nuvemFofa(sorteio, azimute, subida, t) {
  const [claro, escuro] = [new THREE.Color(CORES.nuvem), new THREE.Color(CORES.nuvemSombra)];
  return Array.from({ length: 6 }, (_, i) => {
    const raio = (20 + 20 * Math.cos((i - 2.5) / 2) * (0.7 + sorteio() * 0.6)) * t;
    const bola = pintar(new THREE.SphereGeometry(raio, 24, 16), (_t, pos, k) => new THREE.Color().lerpColors(escuro, claro, suave(pos.getY(k) / raio, -0.7, 0.35)), 1);
    return bola.scale(1, 0.86, 1).translate((i - 2.5) * 32 * t, raio * 0.6, -1500).rotateX(subida).rotateY(-azimute);
  });
}

const desenharNuvem = { lapis: nuvem, brinquedo: nuvemFofa }[SKIN];

// Cada nuvem: para onde se olha, quanto acima do horizonte (em graus) e o tamanho.
export const criarNuvens = (sorteio, lista) => lista.flatMap(([azimute, subida, t]) => desenharNuvem(sorteio, rad(azimute), rad(subida), t));

// subida: quanto do céu a cor de baixo ocupa; 1 vai até o alto.
export function criarCeu(subida = 0.45) {
  const [alto, baixo] = [new THREE.Color(CORES.ceuAlto), new THREE.Color(CORES.ceuBaixo)];
  return pintar(new THREE.SphereGeometry(2400, 48, 96), (_, p, i) => new THREE.Color()
    .lerpColors(baixo, alto, suave(p.getY(i) / 2400, 0, subida)));
}
