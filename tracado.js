// A pista vista de cima, com o norte para cima, para o menu e para o painel. Devolve texto de SVG; as medidas são metros da pista.
import { TRACADO } from './numeros.js';
import { naPista, TOTAL } from './pista.js';

const ligar = (pontos) => `M${pontos.map(({ x, z }) => `${x.toFixed(1)} ${z.toFixed(1)}`).join('L')}`;

export function medirTracado() {
  const quantos = Math.ceil(TOTAL / TRACADO.passo);
  const pontos = Array.from({ length: quantos }, (_, i) => naPista((i * TOTAL) / quantos));
  const [xs, zs] = ['x', 'z'].map((eixo) => pontos.map((ponto) => ponto[eixo]));
  const [x, z] = [Math.min(...xs), Math.min(...zs)];
  return { caminho: `${ligar(pontos)}Z`, x, z, largo: Math.max(...xs) - x, alto: Math.max(...zs) - z };
}

// folga: a sobra em volta. Devolve [x, y, largura, altura].
export const folhaDe = ({ x, z, largo, alto }, folga) => [x - folga, z - folga, largo + 2 * folga, alto + 2 * folga];

export const riscoDaLargada = (metade) => ligar([naPista(0, -metade), naPista(0, metade)]);
