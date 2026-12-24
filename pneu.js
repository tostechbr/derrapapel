// O pneu que canta: 2 notas de borracha, uma por pneu, tremendo como borracha no asfalto, com um pouco de sopro na mesma altura.
// Pneu por código, com filtro que segue a derrapada: ideia de drift-speed-circuit, do opengame (MIT).
import { SOM } from './numeros.js';

function chiado(contexto, segundos) {
  const buffer = contexto.createBuffer(1, segundos * contexto.sampleRate, contexto.sampleRate);
  buffer.getChannelData(0).forEach((_, i, dados) => { dados[i] = Math.random() * 2 - 1; });
  const fonte = new AudioBufferSourceNode(contexto, { buffer, loop: true });
  fonte.start();
  return fonte;
}

// Um tremor lento, tirado do chiado: quase tudo entre -1 e 1.
function tremor(contexto, fonte, hertz) {
  const lento = new BiquadFilterNode(contexto, { type: 'lowpass', frequency: hertz });
  return fonte.connect(lento).connect(new GainNode(contexto, { gain: 0.8 * Math.sqrt(contexto.sampleRate / 2 / hertz) }));
}

// Devolve a barra do pneu e cantar(quanto), de 0 a 1.
export function criarPneu(contexto) {
  const { de, ate, outra, treme, falha, sopro, segue, ritmo, notas: volume, boca: filtro } = SOM.canto;
  const barra = new GainNode(contexto, { gain: 0 });
  const boca = new BiquadFilterNode(contexto, { type: 'bandpass', frequency: de * filtro.acima, Q: filtro.Q });
  const forca = new GainNode(contexto, { gain: 1 - falha });
  boca.connect(forca).connect(barra);
  const ruido = chiado(contexto, 3);
  tremor(contexto, ruido, ritmo.forca).connect(new GainNode(contexto, { gain: falha })).connect(forca.gain);
  const nota = tremor(contexto, ruido, ritmo.nota).connect(new GainNode(contexto, { gain: treme }));
  const notas = [1, outra].map((vezes) => {
    const osc = new OscillatorNode(contexto, { type: 'sawtooth', frequency: de * vezes });
    nota.connect(osc.detune);
    osc.connect(new GainNode(contexto, { gain: volume / vezes ** 2 })).connect(boca);
    osc.start();
    return { osc, vezes };
  });
  ruido.connect(new GainNode(contexto, { gain: sopro })).connect(boca);
  const levar = (parametro, valor, tempo) => parametro.setTargetAtTime(valor, contexto.currentTime, tempo);
  const cantar = (quanto) => {
    const hertz = de + (ate - de) * quanto;
    notas.forEach(({ osc, vezes }) => levar(osc.frequency, hertz * vezes, segue));
    levar(boca.frequency, hertz * filtro.acima, segue);
    levar(barra.gain, quanto * SOM.volume.pneu, SOM.suave);
  };
  return { barra, cantar };
}
