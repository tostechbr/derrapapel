// As coisas soltas na pista: cones, pilhas de pneus e placas, do lado de fora das curvas, onde sai quem erra. Só conta.
import { LUGARES, TAMANHOS } from './numeros.js';
import { naPista, trechoEm, TRECHOS } from './pista.js';

const CURVAS = TRECHOS.filter(({ raio }) => raio);
const numerados = (quantos) => Array.from({ length: quantos }, (_, i) => i);

const viraEm = (s) => Math.sign(trechoEm(s).trecho.raio) || 1; // 1 na curva para a direita, -1 na para a esquerda

// x, y e z são o meio da coisa; rumo é o da pista ali. forma diz qual tamanho e qual desenho ela usa.
function por(tipo, forma, conjunto, { s, lado, y }) {
  const { x, z, rumo } = naPista(s, lado * viraEm(s));
  return { tipo, forma, conjunto, x, y, z, rumo };
}

function cones(s, grupo) {
  const { quantos, vao, lado } = LUGARES.cones;
  return numerados(quantos).map((i) => por('cone', 'cone', `cone-${grupo}-${i}`, { s: s + i * vao, lado, y: TAMANHOS.cone.alto / 2 }));
}

function pilhas(s, grupo) {
  const { quantas, pneus, depois, vao, lado } = LUGARES.pilhas;
  const { alto } = TAMANHOS.pneu;
  return numerados(quantas).flatMap((p) => numerados(pneus)
    .map((andar) => por('pneu', 'pneu', `pilha-${grupo}-${p}`, { s: s + depois + p * vao, lado, y: (andar + 0.5) * alto })));
}

// Um poste e, em cima dele, duas tábuas: cada uma tem metade da seta. Na curva para a esquerda elas trocam de andar, e >> vira <<.
function placa(s, grupo) {
  const { poste, tabua } = TAMANHOS;
  const { depois, lado } = LUGARES.placa;
  const tabuas = viraEm(s + depois) > 0 ? ['tabuaDeBaixo', 'tabuaDeCima'] : ['tabuaDeCima', 'tabuaDeBaixo'];
  const pedacos = [['poste', poste.alto / 2], ...tabuas.map((forma, andar) => [forma, poste.alto + tabua.alto * (andar + 0.5)])];
  return pedacos.map(([forma, y]) => por('placa', forma, `placa-${grupo}`, { s: s + depois, lado, y }));
}

export const COISAS = LUGARES.grupos
  .flatMap(({ curva, metro }, grupo) => [cones, pilhas, placa].flatMap((fazer) => fazer(CURVAS[curva].s + metro, grupo)))
  .map((coisa, i) => ({ nome: `${coisa.tipo}-${i}`, ...coisa }));
