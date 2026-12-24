// O placar e a placa da chegada, em papel e lápis como a dica. Só mostra: quem conta é corrida.js.
import { lugarDe, voltaDe } from './corrida.js';
import { CORRIDA } from './numeros.js';

// aria-live fica por fora da placa: o leitor de tela só avisa do que aparece dentro de algo que já estava na página.
const FOLHAS = `
<div id="placar" class="papel"><p id="lugar"></p><p id="volta"></p><p id="tempo"></p></div>
<div aria-live="polite" aria-atomic="true">
  <div id="placa" class="papel" hidden><p id="chegada"></p><p id="tempo-final"></p><p>R corre de novo</p><p>Esc volta ao início</p></div>
</div>`;

function relogio(segundos) {
  const decimos = Math.floor(segundos * 10);
  const [minutos, resto] = [Math.floor(decimos / 600), decimos % 600];
  return `${minutos}:${String(Math.floor(resto / 10)).padStart(2, '0')},${resto % 10}`;
}

export function criarPlacar(pagina) {
  pagina.insertAdjacentHTML('beforeend', FOLHAS);
  const achar = (id) => pagina.querySelector(`#${id}`);
  const [papel, lugar, volta, tempo, placa, chegada, tempoFinal] = ['placar', 'lugar', 'volta', 'tempo', 'placa', 'chegada', 'tempo-final'].map(achar);
  const escrever = (onde, texto) => { if (onde.textContent !== texto) onde.textContent = texto; };

  const mostrar = (corrida, escondido) => {
    papel.hidden = escondido;
    const [nosso] = corrida.carros;
    const [posicao, passou] = [lugarDe(corrida), relogio(nosso.chegou ?? corrida.tempo)];
    escrever(lugar, `${posicao}º de ${corrida.carros.length}`);
    escrever(volta, `volta ${voltaDe(nosso)} de ${CORRIDA.voltas}`);
    escrever(tempo, passou);
    if (nosso.chegou !== null) {
      escrever(chegada, `Você chegou em ${posicao}º!`);
      escrever(tempoFinal, passou);
    }
    placa.hidden = nosso.chegou === null;
  };

  // Lê o que está escrito na tela, não o que devia estar.
  const lido = () => ({
    placar: { lugar: lugar.textContent, volta: volta.textContent, tempo: tempo.textContent },
    placa: placa.hidden ? '' : [...placa.children].map(({ textContent }) => textContent).join(' '),
  });
  return { mostrar, lido };
}
