// O menu, o placar, o painel e as luzes na skin de brinquedo: a cartela de papelão em que o carrinho vem pendurado na loja.
// As tintas têm os mesmos nomes das do lápis, em menu.js: quem desenha a folha não sabe qual skin está valendo.
import { CORES } from './numeros.js';

const TINTA = '#1b2250'; // o azul-marinho das letras e dos contornos
const CARTAO = ['#ffd63d', '#ffc517']; // os raios de sol impressos no papelão
const LETRAS = [CORES.vermelho, CORES.azulForte, '#0c9a42', CORES.roxo, CORES.coral, CORES.azulForte, '#0c9a42'];

// Plástico: claro em cima, a cor no meio, mais escuro na beira de baixo.
const plastico = (id, claro, cor, escuro) => `
<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="${claro}"/><stop offset="0.45" stop-color="${cor}"/><stop offset="0.86" stop-color="${cor}"/><stop offset="1" stop-color="${escuro}"/>
</linearGradient>`;
const parado = (id) => `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feOffset/></filter>`;

const ESTILO = `
  .papel, .painel, #menu { color: ${TINTA}; font-family: "Arial Rounded MT Bold", "SF Pro Rounded", ui-rounded, "Nunito", "Trebuchet MS", sans-serif; font-weight: 400; }
  .papel { background: #fff; border: 0; border-radius: 18px; box-shadow: inset 0 0 0 3px ${TINTA}, 0 5px 0 ${TINTA}66; }
  #placar, #placa { background: ${CARTAO[0]}; }
  #placar { padding: 10px 20px 9px; transform: none; }
  #placa { transform: translateX(-50%); }
  #dica { transform: none; }
  .painel { --tinta: ${TINTA}; --fundo: #fff; --na-caixa: #fff; }
  #mapa { background: ${CARTAO[0]}; transform: none; }
  #mapa .asfalto { stroke: ${CORES.asfalto}; }
  .aro { r: 106px; stroke-width: 22px; }
  .fora { cx: 0; cy: 0; rx: 106px; ry: 106px; stroke: url(#risco-vermelho); stroke-width: 15px; }
  .rapida { stroke: ${CORES.ouro}; }
  .caixa { fill: url(#risco-marcha); }
  .pino { fill: ${CORES.ouro}; }
  .painel .kmh { font-size: 44px; transform: translateY(4px); }
  .unidade { transform: translateY(-4px); }
  #menu { transform: none; padding-top: 3.1em; filter: drop-shadow(0 9px 0 ${TINTA}66); }
  #menu > .tinta { display: none; }
  #menu::before {
    content: ""; position: absolute; inset: 0; z-index: -1; border-radius: 28px; box-shadow: inset 0 0 0 7px #fff, inset 0 0 0 10px ${TINTA};
    background: repeating-conic-gradient(from 5deg at 50% 24%, ${CARTAO[0]} 0 10deg, ${CARTAO[1]} 0 20deg);
    mask: linear-gradient(#000 0 0), url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 26'><rect width='96' height='26' rx='13'/></svg>") 50% 1.05em / 5em 1.35em no-repeat;
    mask-composite: exclude;
  }
  #comecar { color: #fff; margin-top: 0.5em; padding: 0.35em 1.1em 0.5em; }
  .botao { rx: 0.7em; }
  .volta { rx: 0.9em; stroke: ${TINTA}; }
  .escolhido path { stroke: ${TINTA}; stroke-width: 6px; }
  .linha { margin: 0 0.2em 0.7em 1.9em; padding: 0.15em 0.6em; background: #fff; border-radius: 0.8em; box-shadow: inset 0 0 0 2px ${TINTA}; }
  .linha button { opacity: 1; color: ${CORES.vermelho}; }
  .linha .escolhido path { stroke-width: 6px; }
  .desenho { height: 2.4em; stroke: ${TINTA}; stroke-width: 6px; }
  .largada { stroke: ${CORES.vermelho}; }
  kbd { min-width: 1.15em; padding: 0.05em 0.35em 0.1em; background: #fff; border: 0; border-radius: 8px; box-shadow: inset 0 0 0 2px ${TINTA}, 0 3px 0 ${TINTA}; }
  #luzes { transform: translateX(-50%); }
  .acesa .fogo { filter: drop-shadow(0 0 9px ${CORES.vermelho}); }
`;

export const tintas = `
<style>${ESTILO}</style>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${plastico('risco-verde', '#5fe08c', CORES.verde, CORES.verdeEscuro)}
  ${plastico('risco-laranja', '#ff6a55', '#e0281e', '#a81710')}
  ${plastico('risco-vermelho', '#ff8f80', CORES.vermelho, '#c01010')}
  ${plastico('risco-marcha', '#e23528', '#cf2018', '#a81710')}
  ${plastico('risco-carvao', '#525a7c', '#30364f', '#1d2136')}
  ${['treme', 'treme-e-falha', 'treme-pouco', 'treme-pouco-e-falha'].map(parado).join('')}
</defs></svg>`;

const colorir = (palavra, desde) => [...palavra].map((letra, i) => `<tspan fill="${LETRAS[(desde + i) % LETRAS.length]}">${letra}</tspan>`).join('');
const linhas = `<text x="186" y="80" font-size="92">${colorir('Derra', 0)}</text><text x="214" y="152" font-size="80">${colorir('papel', 5)}</text>`;

// 3 cópias, de trás para a frente: a grossura da letra, a borda branca e a cor.
export const nome = `
<h1 id="nome"><svg viewBox="0 0 400 190" role="img" aria-label="Derrapapel">
  <g text-anchor="middle" stroke-linejoin="round">
    <g aria-hidden="true"><use href="#letras" y="8" stroke="${TINTA}" stroke-width="26"/><use href="#letras" stroke="${TINTA}" stroke-width="26"/><use href="#letras" stroke="#fff" stroke-width="15"/></g>
    <g id="letras">${linhas}</g>
  </g>
</svg></h1>`;
