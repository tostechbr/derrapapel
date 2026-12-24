// O que cada carro deve fazer de som. Só conta, sem tela: recebe o som de antes e o carro, devolve o som de agora.
import { SOM } from './numeros.js';

const KMH = 3.6;
const limitar = (v, min, max) => Math.min(max, Math.max(min, v));
const entre = (v, { de, ate }) => limitar((v - de) / (ate - de), 0, 1);

export const somParado = () => ({ marcha: 1, giro: SOM.giro.parado, carga: 0, pisa: false, pneu: 0, batida: 0, trocou: Infinity, v: 0, batidas: 0 });

const deLado = ({ vx, vz, rumo }) => Math.abs(vx * Math.cos(rumo) + vz * Math.sin(rumo));

function trocar(marcha, kmh, carga, descansou) {
  const giro = (m) => kmh / SOM.marchas[m - 1];
  if (!descansou) return marcha;
  if (giro(marcha) >= 1 && marcha < SOM.marchas.length && carga > 0.1) return marcha + 1;
  return marcha > 1 && giro(marcha - 1) < SOM.giro.reduz ? marcha - 1 : marcha;
}

// O pé de quem joga: na grama e no muro a velocidade cai com ele no fundo, e só a tecla conta isso. De ré, quem acelera é o freio.
export const comPedal = (carro, { acelera, freia }) => (carro.chegou === null ? { ...carro, pisa: carro.v >= 0 ? acelera : freia } : carro);

export function somDoCarro(antes, carro, dt) {
  const kmh = Math.abs(carro.v) * KMH;
  const trocou = antes.trocou + dt;
  const pelaVelocidade = carro.v === antes.v ? antes.pisa : Math.abs(carro.v) > Math.abs(antes.v); // tela rápida tem quadro em que ninguém anda
  const pisa = carro.pisa ?? pelaVelocidade; // rival não diz o pedal
  const pedal = antes.carga + (Number(pisa) - antes.carga) * Math.min(1, SOM.pega * dt);
  const marcha = trocar(antes.marcha, kmh, pedal, trocou >= SOM.espera);
  const mudou = marcha !== antes.marcha;
  const desde = mudou ? 0 : trocou;
  const giro = Math.max(SOM.giro.parado + (SOM.giro.sai - SOM.giro.parado) * pedal, Math.min(1.06, kmh / SOM.marchas[marcha - 1]) * SOM.giro.troca);
  return {
    marcha, giro, carga: desde < SOM.corta ? 0 : pedal, pneu: entre(deLado(carro), SOM.pneu),
    batida: carro.batidas > antes.batidas ? entre(carro.forca, SOM.batida) ** SOM.batida.curva : 0, // o jogo já conta cada batida 1 vez só
    trocou: desde, pisa, v: carro.v, batidas: carro.batidas,
  };
}
