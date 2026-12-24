// A folha que abre o jogo e as 3 luzes da largada. Desenho em SVG dentro da página: aberto do disco, o jogo não lê imagem.
import { MAPA, MAPAS } from './mapas.js';
import * as brinquedo from './menu-brinquedo.js';
import { CORES, LAPIS, LARGADA, TRACADO } from './numeros.js';
import { SKIN, SKINS } from './skins.js';
import { folhaDe, medirTracado, riscoDaLargada } from './tracado.js';

// Lápis de cor: uma base clara e o risco por cima.
const risco = (id, base, traco) => `
<pattern id="${id}" width="40" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)">
  <rect width="40" height="11" fill="${base}"/><path d="M0 2H40M0 5.5H31M6 9H40" stroke="${traco}" stroke-width="1.6"/>
</pattern>`;

// Parados de propósito: filtro que muda a cada quadro derruba os quadros por segundo.
const tremor = (id, forca, falha) => `
<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="7" result="onda"/>
  <feDisplacementMap in="SourceGraphic" in2="onda" scale="${forca}" xChannelSelector="R" yChannelSelector="G" result="torto"/>
  ${falha ? `<feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="3"/>
  <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  7 0 0 0 -2.1"/>
  <feComposite in="torto" operator="in"/>` : ''}
</filter>`;

const tintas = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${risco('risco-verde', '#6fdc9b', CORES.verdeEscuro)}
  ${risco('risco-laranja', '#ffb060', '#f08a24')}
  ${risco('risco-vermelho', '#ff7a66', '#e02a1c')}
  ${risco('risco-carvao', CORES.carvao, LAPIS.grafite)}
  ${risco('risco-sombra', 'none', LAPIS.grafite)}
  ${tremor('treme', 6, false)}
  ${tremor('treme-e-falha', 6, true)}
  ${tremor('treme-pouco', 1.6, false)}
  ${tremor('treme-pouco-e-falha', 2.5, true)}
  <pattern id="quadriculado" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0V24H0" fill="none" stroke="${LAPIS.quadriculado}" stroke-opacity="0.45"/></pattern>
</defs></svg>`;

// Derrapa + papel. O último "l" é o próprio lápis, que acabou de derrapar: ficaram 2 marcas de pneu embaixo do nome.
const nome = `
<h1 id="nome"><svg viewBox="0 0 400 262" role="img" aria-label="Derrapapel">
  <g filter="url(#treme-e-falha)" stroke-linejoin="round" stroke-linecap="round">
    <g stroke="${LAPIS.grafite}" stroke-width="11"><g id="letras">
      <text x="8" y="92">Derra</text>
      <text x="322" y="214" text-anchor="end">pape</text>
    </g></g>
    <use href="#letras" stroke="url(#risco-verde)" fill="url(#risco-verde)" stroke-width="5"/>
    <path d="M14 240C90 226 140 256 215 244S300 226 352 236M10 254C90 240 140 270 215 258S310 238 352 237" fill="none" stroke="${LAPIS.grafite}" stroke-width="5"/>
    <g stroke="${LAPIS.grafite}" stroke-width="4" transform="translate(352 237) rotate(9) scale(1.15)">
      <path d="M-13 -34V-150H13V-34L0 0Z" fill="${CORES.creme}"/>
      <path d="M-13 -34V-150H13V-34L6 -40L0 -33L-6 -40Z" fill="url(#risco-laranja)"/>
      <path d="M-13 -150V-168Q0 -177 13 -168V-150Z" fill="url(#risco-vermelho)"/>
      <path d="M-4.5 -12L0 0L4.5 -12Z" fill="${LAPIS.grafite}"/>
    </g>
  </g>
</svg></h1>`;

const CARA = { lapis: { tintas, nome }, brinquedo }[SKIN];

const tecla = (nomes, faz) => `<p>${nomes.map((nome) => `<kbd>${nome}</kbd>`).join(' ')} ${faz}</p>`;

// O traço é medido na tela (non-scaling-stroke): igual nas pistas grandes e nas pequenas.
function desenharTracado() {
  const pista = medirTracado();
  const [folga, risca] = [TRACADO.folga, TRACADO.largada].map((parte) => parte * Math.max(pista.largo, pista.alto));
  return `
<svg class="desenho" viewBox="${folhaDe(pista, folga).join(' ')}" aria-hidden="true" filter="url(#treme-pouco-e-falha)">
  <path id="tracado" d="${pista.caminho}"/><path class="largada" d="${riscoDaLargada(risca)}"/>
</svg>`;
}

// O que se troca com ← →. id: o nome da escolha no endereço da página.
const LINHAS = [
  { id: 'mapa', rotulo: 'Lugar', opcoes: MAPAS, atual: MAPA, desenho: desenharTracado() },
  { id: 'skin', rotulo: 'Visual', opcoes: SKINS, atual: SKIN },
];

// Seta e contorno de quem está escolhido: dá para notar sem depender da cor.
const ESCOLHIDO = '<g class="escolhido" fill="none"><rect class="volta" rx="13"/><svg y="50%" overflow="visible"><path d="M-50 1C-40 -5 -28 -1 -16 0M-27 -11L-15 0L-28 10"/></svg></g>';

const linha = ({ id, rotulo, opcoes, atual, desenho = '' }) => `
<div id="linha-${id}" class="linha item" tabindex="0" role="spinbutton" aria-label="${rotulo}" aria-valuetext="${opcoes[atual].nome}">
  <svg class="tinta" aria-hidden="true"><g filter="url(#treme-e-falha)" stroke="${LAPIS.grafite}" stroke-width="3" stroke-linecap="round">${ESCOLHIDO}</g></svg>
  <span>${rotulo}</span>
  <button type="button" tabindex="-1" data-passo="-1" aria-label="anterior">◀\uFE0E</button>
  <b>${opcoes[atual].nome}</b>
  <button type="button" tabindex="-1" data-passo="1" aria-label="próximo">▶\uFE0E</button>
  ${desenho}
</div>`;

// A pista nasce quando a página carrega: trocar é abrir a página de novo, com a escolha no endereço. replace: o "voltar" do navegador não passeia pelas escolhas.
function trocar({ id, opcoes, atual }, passo, mudo) {
  const nomes = Object.keys(opcoes);
  const endereco = new URLSearchParams(location.search);
  endereco.set(id, nomes.at((nomes.indexOf(atual) + passo) % nomes.length));
  endereco.set('linha', id);
  if (mudo) endereco.set('mudo', 'sim'); else endereco.delete('mudo');
  location.replace(`?${endereco}`);
}

const FOLHA = `
<main id="menu" hidden>
  <svg class="tinta" aria-hidden="true">
    <rect class="sombra" fill="url(#risco-sombra)" filter="url(#treme-e-falha)"/>
    <g filter="url(#treme)"><rect class="folha" fill="${LAPIS.papel}"/><rect class="folha" fill="url(#quadriculado)"/></g>
    <rect class="folha" fill="none" stroke="${LAPIS.grafite}" stroke-width="2.5" filter="url(#treme-e-falha)"/>
  </svg>
  ${CARA.nome}
  <button id="comecar" class="item" type="button">
    <svg class="tinta" aria-hidden="true"><g filter="url(#treme-e-falha)" stroke="${LAPIS.grafite}" stroke-width="3" stroke-linecap="round">
      <rect class="botao" rx="9" fill="url(#risco-laranja)"/>
      ${ESCOLHIDO}
    </g></svg>
    <span>Começar</span>
  </button>
  ${LINHAS.map(linha).join('')}
  <div id="teclas">
    ${tecla(['↑'], 'acelera')}${tecla(['↓'], 'freia')}
    ${tecla(['←', '→'], 'vira')}${tecla(['R'], 'recomeça')}
    ${tecla(['M'], 'som')}${tecla(['Esc'], 'início')}
  </div>
</main>`;

const luz = (_, i) => `
<g class="luz" transform="translate(${50 + i * 78} 47)">
  <circle r="27" fill="${LAPIS.grafite}" stroke="${CORES.metal}" stroke-width="3"/>
  <circle class="fogo" r="27" fill="url(#risco-vermelho)" stroke="${LAPIS.papel}" stroke-width="4"/>
</g>`;

const LUZES = `
<svg id="luzes" viewBox="0 0 256 94" role="img" aria-label="Luzes da largada" style="display:none"><g filter="url(#treme-e-falha)">
  <rect x="5" y="5" width="246" height="84" rx="14" fill="url(#risco-carvao)" stroke="${LAPIS.grafite}" stroke-width="4"/>
  ${Array.from({ length: LARGADA.luzes }, luz).join('')}
</g></svg>`;

export function novasLuzes() {
  const [pouco, muito] = LARGADA.segura;
  const ultima = LARGADA.atraso + (LARGADA.luzes - 1) * LARGADA.passo;
  return { passou: 0, esperou: 0, apaga: ultima + pouco + Math.random() * (muito - pouco) };
}

// A 1ª luz espera o som ligar, até um limite: com o computador cheio ele demora, e as luzes sairiam mudas.
export function passarLuzes({ passou, esperou, apaga }, dt, temSom) {
  const espera = passou < LARGADA.atraso && passou + dt >= LARGADA.atraso && !temSom && esperou < LARGADA.esperaSom;
  return { passou: espera ? passou : passou + dt, esperou: esperou + dt, apaga };
}

export function acesas({ passou, apaga }) {
  if (passou < LARGADA.atraso || passou >= apaga) return 0;
  return Math.min(LARGADA.luzes, 1 + Math.floor((passou - LARGADA.atraso) / LARGADA.passo));
}

export function criarMenu(pagina, comecar, estaMudo) {
  pagina.insertAdjacentHTML('beforeend', CARA.tintas + FOLHA + LUZES);
  const [menu, nome, botao, luzes] = ['menu', 'nome', 'comecar', 'luzes'].map((id) => pagina.querySelector(`#${id}`));
  const texto = (no) => no.textContent.replace(/\s+/g, ' ').trim();
  document.title = texto(nome); // a aba do navegador diz o nome do visual escolhido
  const lampadas = [...luzes.querySelectorAll('.luz')];
  const itens = [...menu.querySelectorAll('.item')];
  const linhas = LINHAS.map((dados) => ({ ...dados, no: pagina.querySelector(`#linha-${dados.id}`) }));
  const [lugar, visual, tracado] = ['#linha-mapa b', '#linha-skin b', '#tracado'].map((qual) => pagina.querySelector(qual));
  const ondeEsta = () => itens.findIndex((item) => item.contains(document.activeElement)); // o mouse pode ter deixado o foco no ◀ de dentro
  const escolher = (i) => itens[Math.max(0, Math.min(itens.length - 1, i))].focus();
  const daLinha = (passo) => { const dados = linhas.find(({ no }) => no.contains(document.activeElement)); if (dados) trocar(dados, passo, estaMudo()); };
  const setas = { ArrowDown: () => escolher(ondeEsta() + 1), ArrowUp: () => escolher(ondeEsta() - 1), ArrowRight: () => daLinha(1), ArrowLeft: () => daLinha(-1) };
  // Quem acabou de trocar volta para a mesma linha, e só nessa vez.
  let primeiro = linhas.find(({ id }) => id === new URLSearchParams(location.search).get('linha'))?.no ?? botao;
  const lerLugar = () => {
    const { width: largo, height: alto } = tracado.getBBox();
    return { nome: texto(lugar), desenho: { largo, alto, comprimento: tracado.getTotalLength() } };
  };
  botao.addEventListener('click', comecar);
  for (const dados of linhas) {
    dados.no.querySelectorAll('[data-passo]').forEach((seta) => seta.addEventListener('click', () => trocar(dados, Number(seta.dataset.passo), estaMudo())));
  }
  return {
    abrir() { menu.hidden = false; primeiro.focus(); primeiro = botao; },
    apertar(tecla) { setas[tecla]?.(); },
    fechar() { menu.hidden = true; },
    aberto: () => !menu.hidden,
    // quantas: null tira as luzes da tela
    acender(quantas) {
      luzes.style.display = quantas === null ? 'none' : '';
      lampadas.forEach((lampada, i) => lampada.classList.toggle('acesa', i < quantas));
    },
    // Lê o que está na tela, não o que devia estar.
    lido: () => ({
      menu: menu.hidden ? null : { titulo: texto(nome), texto: texto(menu), foco: menu.contains(document.activeElement) ? texto(document.activeElement) : '', lugar: lerLugar(), visual: { nome: texto(visual) } },
      luzes: luzes.style.display === 'none' ? null : luzes.querySelectorAll('.acesa').length,
    }),
  };
}
