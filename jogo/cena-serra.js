// A serra: grampos entre pinheiros numa manhã fria, com um pico nevado à frente da largada.
import * as THREE from 'three';
import { caixa, juntar, pintar, vara } from './carro.js';
import {
  casinha, criarAsfalto, criarBandeiras, criarCeu, criarCurvas, criarMuro, criarNuvens, criarSorteio, criarTerreno, criarTorcida,
  espalhar, ladoDaPista, meioDe, pedra, pinheiro, suave,
} from './cenario.js';
import { CORES } from './numeros.js';
import { TRECHOS } from './pista.js';

const VALE = -14; // metros: até onde o chão desce do lado de fora
const CHAO = { tamanho: [460, 440], meio: [94, 4], malha: [210, 200] };
const AREA = [-90, 280, -180, 200]; // onde nascem os pinheiros: x de, x até, z de, z até
const CURVAS = TRECHOS.filter(({ raio }) => raio);
// O 1º é o marco: aparece da largada, atrás da 1ª curva.
const PICOS = [
  { x: -40, z: -560, raio: 215, alto: 205 }, { x: -330, z: -560, raio: 220, alto: 140 }, { x: 190, z: -660, raio: 250, alto: 150 },
  { x: 520, z: -420, raio: 260, alto: 210 }, { x: 640, z: 120, raio: 280, alto: 240 }, { x: 360, z: 560, raio: 270, alto: 190 },
  { x: -80, z: 600, raio: 280, alto: 230 }, { x: -480, z: 260, raio: 260, alto: 200 }, { x: -560, z: -160, raio: 240, alto: 180 },
];
const CHALES = [[27, -34, 0.75], [38, 22, 0.8], [62, 58, 1], [118, 62, 0.8], [150, 20, 0.7]]; // x, z e tamanho
const TELEFERICO = { de: [-46, -112], ate: [78, -66], alto: 17, cabines: [0.22, 0.55, 0.86] };
const NUVENS = [[-48, 20, 1.3], [-24, 17, 1.2], [14, 15, 1.7], [38, 19, 1.5], [70, 24, 1.8], [110, 20, 1.6], [150, 25, 1.9], [195, 20, 1.5], [240, 24, 1.8], [285, 21, 1.6]];

// Dentro da volta, um espinhaço; por fora, o vale abre ao norte e a oeste, e a encosta sobe ao sul e a leste.
export function altura(x, z) {
  const lado = ladoDaPista(x, z);
  const ondas = Math.sin(x * 0.05 + 2) * Math.cos(z * 0.06) + 0.5 * Math.sin(x * 0.13 + z * 0.11);
  if (lado > 0) return (8 + 1.5 * ondas) * suave(lado, 13, 30);
  const encosta = Math.max(suave(z, 70, 110), suave(x, 175, 215));
  const [desce, sobe] = [VALE * suave(-lado, 13, 50), (24 + 3 * ondas) * suave(-lado, 12, 48)];
  return desce + (sobe - desce) * encosta;
}

function corDoChao(y, plano, x, z) {
  const manchas = Math.sin(x * 0.19 + 2) * Math.cos(z * 0.16) + 0.6 * Math.sin(x * 0.31 - z * 0.27); // neve que sobrou da noite
  if (y > 9 || (y > 1.5 && plano > 0.8 && manchas > 0.85)) return CORES.neve;
  if (plano < 0.78) return CORES.pedra;
  return y > 2.5 ? CORES.gramaEscura : CORES.grama;
}

// Cone torto, com a neve descendo até uma linha irregular.
function pico(sorteio, { x, z, raio, alto }) {
  const forma = new THREE.ConeGeometry(raio, alto, 13, 7);
  const p = forma.attributes.position;
  const tortos = Array.from({ length: 13 }, () => 0.75 + sorteio() * 0.5);
  for (let i = 0; i < p.count; i += 1) {
    const coluna = Math.round(((Math.atan2(p.getX(i), p.getZ(i)) / (Math.PI * 2) + 1) % 1) * 13) % 13;
    const desce = 0.5 - p.getY(i) / alto; // 0 na ponta, 1 no pé
    const torto = 1 + (tortos[coluna] - 1) * Math.min(1, desce * 3);
    p.setXYZ(i, p.getX(i) * torto, p.getY(i) + (tortos[(coluna * 5) % 13] - 1) * alto * 0.16 * suave(desce, 0.05, 0.4), p.getZ(i) * torto);
  }
  forma.translate(x, VALE - 2 + alto / 2, z);
  const solta = forma.toNonIndexed();
  solta.computeVertexNormals();
  return pintar(solta, (t, pos) => (meioDe(pos, t).y > VALE + alto * (0.42 + 0.12 * (t % 3)) ? CORES.neve : CORES.pedra));
}

function criarTeleferico() {
  const { de, ate, alto, cabines } = TELEFERICO;
  const chao = [altura(...de), altura(...ate)];
  const cabo = (t) => [de[0] + (ate[0] - de[0]) * t, chao[0] + (chao[1] - chao[0]) * t + alto - 10 * t * (1 - t), de[1] + (ate[1] - de[1]) * t];
  const pecas = [de, ate].map(([x, z], i) => vara([x, chao[i] - 1, z], [x, chao[i] + alto + 1, z], 0.5, CORES.carvao, 0.3));
  for (let i = 0; i < 12; i += 1) pecas.push(vara(cabo(i / 12), cabo((i + 1) / 12), 0.07, CORES.carvao));
  for (const t of cabines) {
    const [x, y, z] = cabo(t);
    pecas.push(vara([x, y, z], [x, y - 1.6, z], 0.06, CORES.carvao), caixa([2.4, 2, 1.8], [x, y - 2.6, z], CORES.vermelho), caixa([2.46, 0.7, 1.86], [x, y - 2.3, z], CORES.ceuAlto));
  }
  return pecas;
}

const criarPedras = (sorteio) => espalhar(sorteio, 130, { area: AREA, longe: [12.5, 60] }, (x, z) => [pedra(x, altura(x, z), z, 0.8 + sorteio() * 1.7, CORES.pedra, sorteio)]);

function criarPinhal(sorteio) {
  return espalhar(sorteio, 620, { area: AREA, longe: [15, 90] }, (x, z) => {
    const y = altura(x, z);
    return y > 16 ? [] : pinheiro(x, y, z, 6 + sorteio() * 5);
  });
}

export function criarPaisagem() {
  const sorteio = criarSorteio(11);
  const vale = pintar(new THREE.PlaneGeometry(5000, 5000).rotateX(-Math.PI / 2).translate(0, VALE - 0.5, 0), CORES.gramaEscura);
  return [
    juntar([criarTerreno({ ...CHAO, altura, cor: corDoChao }), vale, ...criarAsfalto(), ...criarCurvas(CURVAS), ...PICOS.map((lugar) => pico(sorteio, lugar))], { de: 'chao', sombra: false }),
    juntar([
      ...criarMuro(-1), ...criarMuro(1), ...criarBandeiras(24), ...criarTeleferico(),
      ...CHALES.flatMap(([x, z, t]) => casinha(x, altura(x, z) - 0.5, z, 9 * t, 5 * t, 7 * t, CORES.tronco, CORES.vermelho)),
      ...CURVAS.flatMap(({ s, raio }) => criarTorcida(sorteio, s, 5, altura, Math.sign(raio))),
    ]),
    juntar([...criarPinhal(sorteio), ...criarPedras(sorteio)]),
    juntar([criarCeu(), ...criarNuvens(sorteio, NUVENS)], { luz: false }),
  ];
}
