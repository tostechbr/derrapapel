// O som de verdade: liga a conta de som.js à caixa de som. Tudo por código: aberto do disco, o jogo não pode ler arquivo.
import { criarMotor } from './motor.js';
import { DANO, SOM } from './numeros.js';
import { criarOuvido } from './ouvido.js';
import { encherPancada } from './pancada.js';
import { criarPneu } from './pneu.js';
import { comPedal, somDoCarro, somParado } from './som.js';

// O motor roda fora da página, na parte do navegador que faz o som. Lá só chega texto.
const CODIGO = `const criarMotor = ${criarMotor};
registerProcessor('motor', class extends AudioWorkletProcessor {
  static get parameterDescriptors() { return ['giro', 'carga'].map((name) => ({ name, defaultValue: 0, automationRate: 'k-rate' })); }
  constructor() { super(); this.motor = criarMotor(sampleRate); }
  process(_, [[canal]], { giro, carga }) { this.motor.gerar(canal, giro[0], carga[0]); return true; }
});`;

const ganho = (contexto, gain) => new GainNode(contexto, { gain });

function criarMotorNaTela(contexto, barra, rival) {
  const fonte = new AudioWorkletNode(contexto, 'motor', { numberOfInputs: 0, outputChannelCount: [1] });
  const volume = fonte.connect(ganho(contexto, 0));
  const lado = rival ? new StereoPannerNode(contexto) : null;
  (lado ? volume.connect(lado) : volume).connect(barra);
  return { giro: fonte.parameters.get('giro'), carga: fonte.parameters.get('carga'), volume: volume.gain, lado: lado?.pan };
}

// Leve, média e forte: sons diferentes, 3 de cada. A conta é pesada (163 ms no pior caso medido): roda ao abrir a página, para não travar a largada.
function criarPancadas() {
  const { durezas, variacoes, dura, taxa } = SOM.pancada;
  return durezas.map((dureza, i) => Array.from({ length: variacoes }, (_, j) => {
    const buffer = new AudioBuffer({ length: Math.round(dura * taxa), sampleRate: taxa });
    encherPancada(buffer.getChannelData(0), taxa, 1 + i * variacoes + j, dureza);
    return buffer;
  }));
}

// A mesma variação nunca toca 2 vezes seguidas.
function criarBatida(contexto, barra, sons) {
  const { variacoes, muda } = SOM.pancada;
  let ultima = 0;
  return (volume, forca) => {
    ultima = (ultima + 1 + Math.floor(Math.random() * (variacoes - 1))) % variacoes;
    const qual = [DANO.asa, DANO.roda].filter((limite) => forca > limite).length;
    const fonte = new AudioBufferSourceNode(contexto, { buffer: sons[qual][ultima], playbackRate: 1 + (Math.random() * 2 - 1) * muda });
    fonte.connect(ganho(contexto, volume * SOM.volume.batida)).connect(barra);
    fonte.start();
  };
}

// O bipe das luzes. O volume desce antes de a nota parar: cortada seca, ela estala.
function criarAviso(contexto, barra) {
  const { volume, apaga } = SOM.aviso;
  return ({ hertz, dura }) => {
    const fim = contexto.currentTime + dura;
    const nota = new OscillatorNode(contexto, { type: 'triangle', frequency: hertz });
    const forca = ganho(contexto, volume);
    forca.gain.setTargetAtTime(0, fim, apaga);
    nota.connect(forca).connect(barra);
    nota.start();
    nota.stop(fim + apaga * 8);
  };
}

async function montar(contexto, quantos, pancadas) {
  await contexto.audioWorklet.addModule(`data:text/javascript;charset=utf-8,${encodeURIComponent(CODIGO)}`);
  const curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * SOM.folga) * SOM.teto); // arredonda o pico, em vez de cortar
  const saida = new WaveShaperNode(contexto, { curve });
  const mestre = ganho(contexto, 0);
  mestre.connect(saida).connect(contexto.destination);
  const { barra: pneu, cantar } = criarPneu(contexto);
  const [motor, batida, rivais, aviso] = [1, 1, 1, 1].map((g) => ganho(contexto, g));
  for (const barra of [motor, pneu, batida, rivais, aviso]) barra.connect(mestre);
  const motores = Array.from({ length: quantos }, (_, i) => criarMotorNaTela(contexto, i ? rivais : motor, i > 0));
  return {
    mestre: mestre.gain, motores, cantar, bater: criarBatida(contexto, batida, pancadas), avisar: criarAviso(contexto, aviso),
    ouvir: criarOuvido(contexto, { motor, pneu, batida, rivais, aviso, saida }),
  };
}

// Quanto o rival soa e de que lado (-1 esquerda, 1 direita), para quem está no nosso carro olhando para onde a câmera olha.
function ondeSoa(nosso, rival, rumo) {
  const [dx, dz] = [rival.x - nosso.x, rival.z - nosso.z];
  const longe = Math.hypot(dx, dz);
  return { volume: SOM.perto / Math.max(SOM.perto, longe), lado: (dx * Math.cos(rumo) + dz * Math.sin(rumo)) / (longe + SOM.lado) };
}

export function criarSom(quantos) {
  const pancadas = criarPancadas();
  let [contexto, nos, ligado, sons] = [null, null, true, []];
  const levar = (parametro, valor) => parametro.setTargetAtTime(valor, contexto.currentTime, SOM.suave);
  const pronto = () => Boolean(nos) && contexto.state === 'running';
  const voltar = () => { sons = Array.from({ length: quantos }, somParado); };
  const mostrarMotor = ({ giro, carga, volume, lado }, i, carros, rumo) => {
    const afina = i ? SOM.afina[i - 1] : 1;
    giro.value = sons[i].giro * afina;
    carga.value = sons[i].carga;
    if (!lado) { levar(volume, SOM.volume.motor); return; }
    const soa = ondeSoa(carros[0], carros[i], rumo);
    levar(volume, soa.volume * SOM.volume.rival);
    levar(lado, soa.lado);
  };
  // Aba escondida para o jogo, mas não o som. O M é outro botão (o volume do mestre): voltar para a aba não religa o que ele desligou.
  document.addEventListener('visibilitychange', () => { if (document.hidden) contexto?.suspend(); else contexto?.resume(); });
  return {
    voltar,
    pronto,
    marcha: () => sons[0].marcha, // vale também com o som desligado
    avisar(largou) { if (pronto()) nos.avisar(largou ? SOM.aviso.largou : SOM.aviso.luz); }, // com o som parado, os bipes se juntariam e tocariam todos na volta
    // O navegador só solta o som depois de uma tecla ou de um clique. Se a 1ª não valeu (Esc não vale), a próxima tenta de novo. Diz se ligou agora.
    acordar() {
      if (contexto) { if (!document.hidden) contexto.resume(); return false; }
      contexto = new AudioContext();
      montar(contexto, quantos, pancadas).then((prontos) => { nos = prontos; });
      return true;
    },
    trocar() { ligado = !ligado; },
    estado: () => (nos ? { ligado, ...nos.ouvir() } : null),
    mostrar(carros, rumo, { teclas, forca, dt, calado }) {
      sons = carros.map((carro, i) => somDoCarro(sons[i], i ? carro : { ...comPedal(carro, teclas), forca }, dt));
      if (!nos) return;
      levar(nos.mestre, ligado && !calado ? 1 / SOM.folga : 0);
      nos.motores.forEach((motor, i) => mostrarMotor(motor, i, carros, rumo));
      nos.cantar(sons[0].pneu);
      if (sons[0].batida > 0) nos.bater(sons[0].batida, forca);
    },
  };
}
