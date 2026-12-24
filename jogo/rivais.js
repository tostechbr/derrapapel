// Quem dirige os rivais: vê a pista e os outros carros, e aperta as mesmas teclas que o jogador. Só conta.
// Perceber, decidir e virar em partes separadas, e desviar antes de seguir o caminho: skill game-ai, de github.com/gamedev-skills/awesome-gamedev-agent-skills (MIT).
import { DIRECAO as D, RIVAIS as R } from './numeros.js';
import { naPista, TOTAL, trechoEm } from './pista.js';

const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

// Quantos metros "a" está à frente de "b", pelo caminho mais curto.
export function aFrente(a, b) {
  const d = (((a - b) % TOTAL) + TOTAL) % TOTAL;
  return d > TOTAL / 2 ? d - TOTAL : d;
}

// A maior velocidade que ainda deixa fazer a próxima curva.
export function velocidadeBoa(s, coragem) {
  let boa = Infinity;
  for (let d = 0; d < R.longeNaFreada; d += 4) {
    const { raio } = trechoEm(s + d).trecho;
    if (raio) boa = Math.min(boa, Math.sqrt(D.aderencia * coragem * Math.abs(raio) + 2 * R.freioUsado * D.freio * d));
  }
  return boa;
}

// largo: quanto o outro ocupa para os lados; atravessado, ocupa mais.
const ver = (eu, outros) => outros.map((outro) => ({
  encostado: eu.encostados.includes(outro.nome),
  lado: outro.lado, v: outro.v, metros: aFrente(outro.s, eu.s),
  largo: R.largo + Math.abs(Math.sin(outro.rumo - naPista(outro.s).rumo)) * D.bola,
}));

// O carro do caminho que ele alcança primeiro: um parado longe vem antes de um que anda perto.
function estorvo(eu, vistos) {
  const atrapalha = ({ lado, largo }) => Math.min(Math.abs(lado - eu.lado), Math.abs(lado - eu.jeito.faixa)) < largo; // a faixa dele também conta, senão ele volta antes de passar
  const noCaminho = (outro) => outro.metros > 0 && outro.metros < R.ve + Math.max(0, eu.v - outro.v) * R.veMais && atrapalha(outro);
  const demora = ({ metros, v }) => metros / Math.max(1, eu.v - v);
  return vistos.filter(noCaminho).toSorted((a, b) => demora(a) - demora(b))[0];
}

function escolherFaixa(eu, vistos, daFrente) {
  if (!daFrente) return eu.jeito.faixa;
  const custo = (lado) => Math.abs(lado - eu.lado) + (vistos.some((o) => Math.abs(o.metros) < R.ve && Math.abs(o.lado - lado) < o.largo) ? 2 * R.largo : 0);
  const abre = daFrente.largo + R.folga;
  return [daFrente.lado - abre, daFrente.lado + abre]
    .filter((lado) => Math.abs(lado) <= R.beira).toSorted((a, b) => custo(a) - custo(b))[0] ?? eu.jeito.faixa;
}

// Ao lado de alguém, não fecha a porta.
const respeitar = (eu, vistos, faixa) => vistos.filter(({ metros }) => Math.abs(metros) < R.junto)
  .reduce((alvo, { lado, largo }) => (lado > eu.lado ? Math.min(alvo, lado - largo) : Math.max(alvo, lado + largo)), faixa);

// Enquanto está atrás de alguém, freia a tempo de chegar nele na velocidade dele.
// Encostou em quem quase não anda, dá ré: empurrar prende os dois no muro.
function semBater(eu, vistos) {
  const naFrente = vistos.filter(({ metros, lado, largo }) => metros > 0 && Math.abs(lado - eu.lado) < largo * R.atras);
  return Math.min(...naFrente.map(({ encostado, metros, v }) => {
    if (encostado && v < R.arrasta) return v - R.recua;
    return Math.hypot(Math.max(R.arrasta, v), Math.sqrt(2 * R.freioUsado * D.freio * Math.max(0, metros - R.cola)));
  }));
}

// Devolve as teclas e a faixa que ele está mirando. nosso: o carro do jogador, para a corrida não se espalhar.
export function dirigir(eu, outros, nosso, dt) {
  const vistos = ver(eu, outros);
  const daFrente = estorvo(eu, vistos);
  const quer = limitar(respeitar(eu, vistos, escolherFaixa(eu, vistos, daFrente)), -R.beira, R.beira);
  const faixa = eu.mira + limitar(quer - eu.mira, -R.muda * dt, R.muda * dt);
  const alvo = naPista(eu.s + R.olha + Math.max(0, eu.v) * R.olhaMais, faixa + (faixa - eu.lado) * R.corrige); // mirar longe corta a curva
  const falta = Math.atan2(alvo.x - eu.x, eu.z - alvo.z) - eu.rumo;
  const deRe = eu.v < 0 ? -1 : 1; // de ré, o volante vira para o outro lado
  const vira = limitar(Math.atan2(Math.sin(falta), Math.cos(falta)) * R.vira, -1, 1) * deRe;
  const puxa = limitar((nosso.andado - eu.andado) / R.elastico.metros, -1, 1);
  const { coragem, topo } = puxa < 0 ? R.elastico.espera : R.elastico.corre;
  const livre = Math.min(velocidadeBoa(eu.s, eu.jeito.coragem * (1 + coragem * puxa)), (eu.jeito.topo / 3.6) * (1 + topo * puxa));
  const v = Math.min(livre, semBater(eu, vistos));
  return { mira: faixa, teclas: { acelera: eu.v < v, freia: eu.v > v + 1, direita: Math.max(0, vira), esquerda: Math.max(0, -vira) } };
}
