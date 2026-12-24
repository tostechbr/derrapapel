// O ouvido da prova: mede o som que sai de cada barra do jogo, em vez de acreditar no que o jogo diz. Quem constrói não muda este arquivo.
const JANELA = 32768; // amostras, uns 0,7 s: o robô lê de vez em quando, e a batida é curta
const MENOS = 8; // para achar o tom basta 1 amostra em cada 8
// Hz e segundos. O motor se repete a cada volta e, quase igual, a cada 2: vale o 1º pico perto do maior.
// Conferido no motor de 1000 a 6700 giros: errou 0 de 78 leituras com o giro parado e 3 de 156 com ele mudando depressa.
const TOM = { min: 14, max: 120, janela: 0.06, alisa: 0.0015, perto: 0.8, fraco: 0.2 };

export function nivelDe(amostras) {
  let soma = 0;
  for (const a of amostras) soma += a * a;
  return Math.sqrt(soma / amostras.length);
}

export function picoDe(amostras) {
  let maior = 0;
  for (const a of amostras) maior = Math.max(maior, Math.abs(a));
  return maior;
}

// Cada ponto vira a média dos últimos: tira o chiado.
function alisar(pontos, quantos) {
  let soma = 0;
  return pontos.map((p, i) => { soma += p - (i < quantos ? 0 : pontos[i - quantos]); return soma / quantos; });
}

const juntar = (amostras) => Array.from({ length: Math.floor(amostras.length / MENOS) }, (_, i) => {
  let soma = 0;
  for (let j = i * MENOS; j < (i + 1) * MENOS; j += 1) soma += amostras[j];
  return soma / MENOS;
});

// Quanto o fim do som se parece com ele mesmo um pouco antes, de -1 a 1.
function parecido(pontos, atraso, quantos) {
  let [junto, agora, antes] = [0, 1e-12, 1e-12];
  for (let i = pontos.length - quantos; i < pontos.length; i += 1) {
    const [a, b] = [pontos[i], pontos[i - atraso]];
    junto += a * b;
    agora += a * a;
    antes += b * b;
  }
  return junto / Math.sqrt(agora * antes);
}

// O tom do motor, em voltas por segundo. 0 = não tem tom.
export function tomDe(amostras, taxa) {
  const porSegundo = taxa / MENOS;
  const [menor, maior] = [Math.floor(porSegundo / TOM.max), Math.ceil(porSegundo / TOM.min)];
  const [quantos, alisa] = [Math.round(porSegundo * TOM.janela), Math.round(porSegundo * TOM.alisa)];
  const usa = quantos + maior + 1;
  const pontos = alisar(alisar(juntar(amostras.slice(-(usa + 2 * alisa) * MENOS)), alisa), alisa).slice(-usa);
  const quanto = Array.from({ length: maior + 2 }, (_, atraso) => (atraso < menor - 1 ? -1 : parecido(pontos, atraso, quantos)));
  const picos = quanto.map((q, atraso) => ({ q, atraso })).slice(menor, maior + 1).filter(({ q, atraso }) => q >= quanto[atraso - 1] && q >= quanto[atraso + 1]);
  const melhor = Math.max(...picos.map(({ q }) => q));
  return melhor > TOM.fraco ? porSegundo / picos.find(({ q }) => q >= melhor * TOM.perto).atraso : 0;
}

// barras: os nós do jogo { motor, pneu, batida, rivais, saida }, cada um já com o volume dele. saida é o último antes da caixa de som.
export function criarOuvido(contexto, { rivais, ...barras }) {
  const escutar = (no, canal = 0) => {
    const medidor = new AnalyserNode(contexto, { fftSize: JANELA });
    no.connect(medidor, canal);
    const amostras = new Float32Array(JANELA);
    return () => { medidor.getFloatTimeDomainData(amostras); return amostras; };
  };
  const lados = new ChannelSplitterNode(contexto, { numberOfOutputs: 2 });
  rivais.connect(lados);
  const [esquerda, direita] = [escutar(lados, 0), escutar(lados, 1)];
  const ouvidos = Object.entries(barras).map(([nome, no]) => [nome, escutar(no)]);
  return () => ({
    ...Object.fromEntries(ouvidos.map(([nome, ler]) => {
      const amostras = ler();
      return [nome, { nivel: nivelDe(amostras), pico: picoDe(amostras), ...(nome === 'motor' && { tom: tomDe(amostras, contexto.sampleRate) }) }];
    })),
    rivais: { esquerda: nivelDe(esquerda()), direita: nivelDe(direita()) },
  });
}
