// O traçado da pista, só conta: a cena desenha por aqui, a direção bate por aqui e o roteiro dirige por aqui.
import { PISTA } from './numeros.js';

const rad = (graus) => (graus * Math.PI) / 180;
const VOLTA_INTEIRA = Math.PI * 2;
const FOLGA = 1e-3; // metros na reta, radianos na curva; maior que a sobra com que a volta fecha, senão a largada vira fresta

export const ATRAS = 40; // quanto da reta existe atrás da largada

function noTrecho({ x, z, rumo, raio }, d, lado) {
  if (!raio) {
    return { x: x + d * Math.sin(rumo) + lado * Math.cos(rumo), z: z - d * Math.cos(rumo) + lado * Math.sin(rumo), rumo };
  }
  const r = rumo + d / raio;
  return {
    x: x + raio * Math.cos(rumo) - (raio - lado) * Math.cos(r),
    z: z + raio * Math.sin(rumo) - (raio - lado) * Math.sin(r),
    rumo: r,
  };
}

// Emenda os trechos: cada um começa onde o anterior acaba.
export const TRECHOS = PISTA.trechos.reduce((lista, { reta, raio = 0, volta }) => {
  const antes = lista.at(-1);
  const inicio = antes ? noTrecho(antes, antes.tamanho, 0) : { x: 0, z: 0, rumo: 0 };
  const s = antes ? antes.s + antes.tamanho : 0;
  return [...lista, { ...inicio, s, raio, tamanho: raio ? Math.abs(raio) * rad(volta) : reta }]; // raio negativo: para a esquerda
}, []);

export const TOTAL = TRECHOS.at(-1).s + TRECHOS.at(-1).tamanho;

export function trechoEm(s) {
  const q = ((s % TOTAL) + TOTAL) % TOTAL;
  return { trecho: TRECHOS.findLast((t) => t.s <= q), d: q };
}

// Ponto da pista a "s" metros da largada e "lado" metros à direita do meio.
export function naPista(s, lado = 0) {
  if (s < 0 && s >= -ATRAS) return { x: lado, z: -s, rumo: 0 };
  const { trecho, d } = trechoEm(s);
  return noTrecho(trecho, d - trecho.s, lado);
}

function medirNoTrecho(t, x, z) {
  if (!t.raio) {
    const [dx, dz] = [x - t.x, z - t.z];
    const [sen, cos] = [Math.sin(t.rumo), Math.cos(t.rumo)];
    return { d: dx * sen - dz * cos, lado: dx * cos + dz * sen, rumo: t.rumo };
  }
  const sinal = Math.sign(t.raio);
  const [dx, dz] = [x - t.x - t.raio * Math.cos(t.rumo), z - t.z - t.raio * Math.sin(t.rumo)];
  const giro = (Math.atan2(-dz * sinal, -dx * sinal) - t.rumo) * sinal;
  const andou = giro - VOLTA_INTEIRA * Math.floor((giro + FOLGA) / VOLTA_INTEIRA);
  return { d: andou * Math.abs(t.raio), lado: t.raio - sinal * Math.hypot(dx, dz), rumo: t.rumo + sinal * andou };
}

// O contrário de naPista: em que metro, de que lado e com que rumo da pista está o ponto (x, z).
export function ondeNaPista(x, z) {
  let perto = null;
  for (const t of TRECHOS) {
    const m = medirNoTrecho(t, x, z);
    const dentro = m.d >= -FOLGA && m.d <= t.tamanho + FOLGA;
    if (dentro && (!perto || Math.abs(m.lado) < Math.abs(perto.lado))) perto = { s: t.s + m.d, lado: m.lado, rumo: m.rumo };
  }
  return perto;
}
