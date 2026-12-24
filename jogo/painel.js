// O painel da corrida: em cima, onde cada carro está na pista; embaixo, a velocidade e a marcha.
// Só mostra: quem conta é corrida.js, e quem escolhe a marcha é som.js. A cor e a letra vêm da página e da skin.
import { CORES, PAINEL } from './numeros.js';
import { naPista } from './pista.js';
import { folhaDe, medirTracado, riscoDaLargada } from './tracado.js';

const { mapa: M, relogio: R } = PAINEL;
const COR = { roxo: CORES.roxo, azul: CORES.azulForte, amarelo: CORES.ouro };

const pista = medirTracado();
const tamanho = Math.max(pista.largo, pista.alto * M.proporcao); // o lado da pista que enche a folha
const [seta, bola] = [M.seta * tamanho, M.bola * tamanho];
export const FOLHA = folhaDe(pista, M.folga * tamanho);
export const MARCA = 1.05 * seta; // meia largura da nossa seta, a maior das marcas

// O lado é exagerado: no tamanho certo, 2 carros lado a lado seriam 1 bola só.
export function noMapa({ s, lado }) {
  const paraOLado = Math.max(-1, Math.min(1, lado / M.beira));
  return naPista(s, paraOLado * M.abre * tamanho);
}

// A borda clara da seta fica por baixo das bolas: por cima, ela esconderia quem está logo na frente.
const SETA = `M0 ${-1.5 * seta}L${1.05 * seta} ${1.05 * seta}L0 ${0.5 * seta}L${-1.05 * seta} ${1.05 * seta}Z`;
const mapa = (rivais) => `
<div id="mapa" class="painel papel" aria-hidden="true" hidden>
  <svg class="parado" viewBox="${FOLHA.join(' ')}"><g filter="url(#treme-pouco)">
    <path class="beira" d="${pista.caminho}"/><path class="asfalto" d="${pista.caminho}"/><path class="largada" d="${riscoDaLargada(M.largada * tamanho)}"/>
  </g></svg>
  <svg viewBox="${FOLHA.join(' ')}">
    <path class="nosso halo" d="${SETA}"/>
    ${rivais.map(({ nome }) => `<circle class="rival" r="${bola}" fill="${COR[nome]}"/>`).join('')}
    <path class="nosso seta" d="${SETA}" fill="${CORES.verde}"/>
  </svg>
</div>`;

// 0 para baixo e à esquerda, o fim da escala para baixo e à direita. Graus; 0 é para cima.
export const grau = (kmh) => R.abre * ((2 * Math.min(kmh, R.fim)) / R.fim - 1);

function noMostrador(kmh, raio) {
  const a = (grau(kmh) * Math.PI) / 180;
  return `${(raio * Math.sin(a)).toFixed(1)} ${(-raio * Math.cos(a)).toFixed(1)}`;
}

const faixa = ({ nome, de, ate }) => `<path class="faixa ${nome}" d="M${noMostrador(de, 90)}A90 90 0 ${Number(grau(ate) - grau(de) > 180)} 1 ${noMostrador(ate, 90)}"/>`;
const cada = (passo) => Array.from({ length: Math.floor(R.fim / passo) + 1 }, (_, i) => i * passo);
const riscos = cada(R.risco).map((kmh) => `M${noMostrador(kmh, kmh % (2 * R.risco) ? 91 : 82)}L${noMostrador(kmh, 99)}`).join('');
const numero = (kmh) => { const [x, y] = noMostrador(kmh, 65).split(' '); return `<text x="${x}" y="${Number(y) + 6}">${kmh}</text>`; };
const JANELA = '-160 -120 280 240'; // o mostrador tem o meio em 0 0; a marcha encosta nele à esquerda

const VELOCIMETRO = `
<div id="velocimetro" class="painel" aria-hidden="true" hidden>
  <svg class="parado" viewBox="${JANELA}"><g filter="url(#treme-pouco)">
    <circle class="aro" r="105"/><ellipse class="aro fora" cx="1.5" cy="-1" rx="107" ry="104.5"/>
    ${R.faixas.map(faixa).join('')}<path class="riscos" d="${riscos}"/>
    <text class="unidade" y="95">km/h</text>
    <g transform="translate(-112 72) rotate(-5)"><rect class="caixa" x="-37" y="-41" width="74" height="82" rx="14"/><text class="na-caixa" y="-20">marcha</text></g>
  </g></svg>
  <svg viewBox="${JANELA}">
    <path class="ponteiro" d="M-5 14L-1.6 -84L1.6 -84L5 14Z"/>
    <g class="numeros">${cada(R.numero).map(numero).join('')}</g><circle class="pino" r="10"/>
    <text class="kmh" y="66"></text><text class="marcha na-caixa" x="-109" y="101"></text>
  </svg>
</div>`;

const canto = (no) => { const { left, top, right, bottom } = no.getBoundingClientRect(); return [left, top, right, bottom]; };
const meio = (no) => { const [x0, y0, x1, y1] = canto(no); return [(x0 + x1) / 2, (y0 + y1) / 2]; };
const naJanela = (no, x, y) => { const ponto = new DOMPoint(x, y).matrixTransform(no.getScreenCTM()); return [ponto.x, ponto.y]; };
const noCaminho = (no, parte) => { const { x, y } = no.getPointAtLength(parte * no.getTotalLength()); return naJanela(no, x, y); };
const PONTOS_LIDOS = 120;

function lerLetra(no) {
  const { a, b } = no.getScreenCTM();
  const { fill, fontSize } = getComputedStyle(no);
  return { texto: no.textContent, cor: fill, altura: parseFloat(fontSize) * Math.hypot(a, b), caixa: canto(no) };
}

export function criarPainel(pagina, [, ...rivais]) {
  pagina.insertAdjacentHTML('beforeend', mapa(rivais) + VELOCIMETRO);
  const achar = (onde) => pagina.querySelector(onde);
  const [folha, relogio, ponteiro, velocidade, marcha] = ['#mapa', '#velocimetro', '#velocimetro .ponteiro', '#velocimetro .kmh', '#velocimetro .marcha'].map(achar);
  const [bolas, nossas] = ['.rival', '.nosso'].map((classe) => [...folha.querySelectorAll(classe)]);
  const escrever = (onde, texto) => { if (onde.textContent !== texto) onde.textContent = texto; };
  const mover = (no, jeito) => { if (no.getAttribute('transform') !== jeito) no.setAttribute('transform', jeito); };
  const por = (no, carro, giro = '') => { const { x, z } = noMapa(carro); mover(no, `translate(${x.toFixed(1)} ${z.toFixed(1)})${giro}`); };

  const mostrar = ([nosso, ...outros], qualMarcha, escondido) => {
    folha.hidden = escondido;
    relogio.hidden = escondido;
    if (escondido) return;
    const kmh = Math.hypot(nosso.vx, nosso.vz) * 3.6; // a do carro, e não v, a das rodas: na freada elas perdem velocidade antes dele
    escrever(velocidade, String(Math.round(kmh)));
    escrever(marcha, nosso.v * 3.6 < -R.re ? 'R' : String(qualMarcha));
    mover(ponteiro, `rotate(${grau(kmh).toFixed(1)})`);
    outros.forEach((carro, i) => por(bolas[i], carro));
    nossas.forEach((parte) => por(parte, nosso, ` rotate(${((nosso.rumo * 180) / Math.PI).toFixed(1)})`));
  };

  // Lê o que está na tela, não o que devia estar. Lugares em pontos da janela.
  const lido = () => {
    if (![folha, relogio].some((no) => no.checkVisibility())) return { painel: null };
    const outras = Object.fromEntries(['placar', 'placa', 'luzes', 'dica'].map((id) => [id, achar(`#${id}`)]));
    const [linha, largada, seta] = ['.asfalto', '.largada', '.seta'].map((onde) => folha.querySelector(onde));
    return { painel: {
      kmh: velocidade.textContent, marcha: marcha.textContent,
      caixas: Object.fromEntries(Object.entries({ mapa: folha, relogio, ...outras }).map(([nome, no]) => [nome, no.checkVisibility() ? canto(no) : null])),
      letras: [...relogio.querySelectorAll('text')].map(lerLetra),
      ponteiro: { centro: naJanela(ponteiro, 0, 0), ponta: naJanela(ponteiro, 0, -84) },
      mostrador: [...relogio.querySelectorAll('.numeros text')].map((no) => ({ texto: no.textContent, meio: meio(no) })),
      linha: Array.from({ length: PONTOS_LIDOS }, (_, i) => noCaminho(linha, i / PONTOS_LIDOS)), largada: noCaminho(largada, 0.5),
      nosso: { meio: naJanela(seta, 0, 0), ponta: noCaminho(seta, 0), cor: getComputedStyle(seta).fill },
      rivais: bolas.map((no) => ({ meio: naJanela(no, 0, 0), cor: getComputedStyle(no).fill })),
    } };
  };
  return { mostrar, lido };
}
