// A corrida: todos os carros, as voltas e quem chegou. Só conta. O carro 0 é o do jogador.
import { andarTodos, naLargada, naVaga } from './direcao.js';
import { CARROS, CORRIDA, PILOTO } from './numeros.js';
import { TOTAL } from './pista.js';
import { dirigir } from './rivais.js';

const CHEGADA = CORRIDA.voltas * TOTAL;

export function largada() {
  const nosso = { ...naLargada(), nome: 'nosso', jeito: PILOTO };
  const rivais = CARROS.rivais.map(({ nome, coragem, topo, faixa, ...vaga }) => ({ ...naVaga(vaga), nome, jeito: { coragem, topo, faixa } }));
  return { tempo: 0, carros: [nosso, ...rivais].map((c) => ({ ...c, andado: c.s, mira: c.lado, chegou: null })) };
}

// Quanto andou para a frente: passar da linha de ré desconta.
function contar(antes, agora, tempo, dt) {
  const ds = agora.s - antes.s;
  const andado = antes.andado + ds - Math.round(ds / TOTAL) * TOTAL;
  const cruzou = antes.chegou === null && andado >= CHEGADA;
  return { ...agora, andado, chegou: cruzou ? tempo + dt * ((CHEGADA - antes.andado) / (andado - antes.andado)) : antes.chegou };
}

export function avancar({ tempo, carros }, teclas, dt) {
  const mandam = carros.map((carro, i) => {
    const daPessoa = i === 0 && carro.chegou === null;
    return daPessoa ? { teclas, mira: carro.lado } : dirigir(carro, carros.filter((_, j) => j !== i), carros[0], dt);
  });
  const andaram = andarTodos(carros, mandam.map((manda) => manda.teclas), dt);
  const novos = andaram.map((carro, i) => {
    const soltas = i === 0 ? carro.soltas : []; // rival não perde peça
    return contar(carros[i], { ...carro, mira: mandam[i].mira, soltas }, tempo, dt);
  });
  return { tempo: tempo + dt, carros: novos };
}

export const voltaDe = ({ andado }) => Math.min(CORRIDA.voltas, Math.max(1, Math.floor(andado / TOTAL) + 1));

const ganhaDe = (a, b) => {
  if (a.chegou !== null || b.chegou !== null) return (a.chegou ?? Infinity) < (b.chegou ?? Infinity);
  return a.andado > b.andado;
};

export const lugarDe = ({ carros }, i = 0) => 1 + carros.filter((outro, j) => j !== i && ganhaDe(outro, carros[i])).length;
