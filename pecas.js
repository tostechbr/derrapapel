// A peça que se solta na batida: voa, quica e deita. Só conta, sem tela.
// Queda, quique e atrito no chão: números de src/world/breakables.ts, github.com/jason-c-dev/backroad-rally
// (MIT, Copyright (c) 2026 jason-c-dev).
import { DANO, PISTA } from './numeros.js';
import { ondeNaPista } from './pista.js';

const QUARTO = Math.PI / 2;
const RODA = { ar: DANO.ar.roda, gira: DANO.gira.roda, eixo: 'z', deita: QUARTO, repete: Math.PI }; // cai de um lado ou do outro
const ASA = { gira: DANO.gira.asa, eixo: 'x' }; // capota para trás
const [NA_FRENTE, ATRAS] = [{ ...RODA, meia: [0.17, 0.36, 0.36] }, { ...RODA, meia: [0.25, 0.41, 0.41] }];

// lugar: o meio da peça no carro (direita, altura, para trás). meia: metade do tamanho em cada eixo.
// Ela tomba em volta de "eixo" e descansa no ângulo "deita", que se repete a cada "repete".
export const PECAS = {
  'asa-frente': { lugar: [0, 0.2, -2.54], meia: [0.97, 0.13, 0.29], ar: DANO.ar.asaDaFrente, ...ASA, deita: 0, repete: Math.PI },
  'asa-tras': { lugar: [0, 0.83, 1.9], meia: [0.72, 0.38, 0.32], ar: DANO.ar.asaDeTras, ...ASA, deita: -QUARTO, repete: 2 * Math.PI }, // o 7 para cima
  'roda-frente-esquerda': { lugar: [-0.83, 0.36, -1.78], ...NA_FRENTE },
  'roda-frente-direita': { lugar: [0.83, 0.36, -1.78], ...NA_FRENTE },
  'roda-tras-esquerda': { lugar: [-0.84, 0.41, 1.42], ...ATRAS },
  'roda-tras-direita': { lugar: [0.84, 0.41, 1.42], ...ATRAS },
};

const DIREITA = PISTA.doisMuros ? PISTA.muro - DANO.longeDoMuro : DANO.peDoMorro; // até onde uma peça vai desse lado
const entre = ([de, ate], sorte) => de + (ate - de) * sorte;

// A que altura fica o meio da peça encostada no chão: em pé fica alta, deitada fica baixa.
function apoio({ nome, tombo }) {
  const { eixo, meia: [mx, my, mz] } = PECAS[nome];
  return Math.abs(Math.cos(tombo)) * my + Math.abs(Math.sin(tombo)) * (eixo === 'x' ? mz : mx);
}

function faltaDeitar({ nome, tombo }) {
  const { deita, repete } = PECAS[nome];
  const falta = deita - tombo;
  return falta - Math.round(falta / repete) * repete;
}

export function soltarPeca(nome, carro, sorteio) {
  const { lugar: [direita, y, tras], eixo, gira } = PECAS[nome];
  const [sen, cos] = [Math.sin(carro.rumo), Math.cos(carro.rumo)];
  const volta = (carro.forca / 3.6) * DANO.rebate;
  const espalha = () => (sorteio() - 0.5) * 2 * DANO.espalha;
  const sentido = eixo === 'x' || sorteio() < 0.5 ? 1 : -1; // a asa capota para trás; a roda, para qualquer lado
  return {
    nome, parada: false, y,
    x: carro.x + direita * cos - tras * sen,
    z: carro.z + direita * sen + tras * cos,
    vx: carro.vx * DANO.leva + carro.normal.x * volta + espalha(),
    vz: carro.vz * DANO.leva + carro.normal.z * volta + espalha(),
    vy: entre(DANO.sobe, sorteio()),
    rumo: carro.rumo, tombo: 0,
    vRumo: (sorteio() - 0.5) * 2 * gira,
    vTombo: sentido * entre(DANO.tomba, sorteio()),
  };
}

function cair(p, dt) {
  const ar = 1 - PECAS[p.nome].ar * dt;
  const [vx, vy, vz] = [p.vx * ar, p.vy - DANO.gravidade * dt, p.vz * ar];
  return {
    ...p, vx, vy, vz, x: p.x + vx * dt, y: p.y + vy * dt, z: p.z + vz * dt,
    rumo: p.rumo + p.vRumo * dt, tombo: p.tombo + p.vTombo * dt,
  };
}

// À esquerda o muro; à direita o outro muro ou o pé do morro, porque a conta só conhece chão plano.
function segurarNaPista(p) {
  const { lado, rumo } = ondeNaPista(p.x, p.z);
  const [fora, dentro] = [DANO.longeDoMuro - PISTA.muro - lado, lado - DIREITA];
  const fundo = Math.max(fora, dentro);
  if (fundo <= 0) return p;
  const sinal = fora > dentro ? 1 : -1;
  const [nx, nz] = [sinal * Math.cos(rumo), sinal * Math.sin(rumo)];
  const contra = Math.min(0, p.vx * nx + p.vz * nz) * (1 + DANO.quicaNoMuro);
  return { ...p, x: p.x + nx * fundo, z: p.z + nz * fundo, vx: p.vx - contra * nx, vz: p.vz - contra * nz };
}

function quicar(p) {
  const { quica, seguraNoQuique: s, giraNoQuique: g } = DANO;
  return { ...p, vy: -p.vy * quica, vx: p.vx * s, vz: p.vz * s, vRumo: p.vRumo * g, vTombo: p.vTombo * g };
}

// No chão ela arrasta, e uma mola a leva até o ângulo de deitada: chega devagar, sem pular no fim.
function arrastar(p, dt) {
  const segura = Math.max(0, 1 - DANO.arrasta * dt);
  const falta = faltaDeitar(p);
  const vTombo = p.vTombo + (DANO.deita * falta - DANO.seguraTombo * p.vTombo) * dt;
  const [vx, vz, vRumo] = [p.vx * segura, p.vz * segura, p.vRumo * segura];
  const quieta = Math.max(Math.hypot(vx, vz), Math.abs(vTombo), Math.abs(vRumo)) < DANO.quieta && Math.abs(falta) < DANO.deitada;
  return { ...p, vx, vz, vRumo, vTombo, vy: 0, parada: quieta };
}

export function voar(peca, dt) {
  if (peca.parada) return peca;
  const p = segurarNaPista(cair(peca, dt));
  const chao = apoio(p);
  if (p.y > chao) return p;
  const noChao = { ...p, y: chao };
  return p.vy < -DANO.quicaAcimaDe ? quicar(noChao) : arrastar(noChao, dt);
}
