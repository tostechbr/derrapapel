// Todos os números que alguém pode querer mudar. Distâncias em metros, ângulos em graus.
// Parte dos números de DIRECAO e DANO vem de github.com/jason-c-dev/backroad-rally (MIT, Copyright (c) 2026 jason-c-dev).
import { MAPA, MAPAS } from './mapas.js';
import { SKIN, SKINS } from './skins.js';

const { trechos, grupos, doisMuros = false, cores = {}, luz = {}, neblina = null } = MAPAS[MAPA];
const { cores: daSkin = {}, mapas: { [MAPA]: noMapa = {} } = {} } = SKINS[SKIN];

export const LAPIS = {
  passada: true, // false: a tela sai como 3D comum, e o roteiro tem que reprovar
  tracosPorSegundo: 6, // quantas vezes o traço é refeito
  riscoCorrendo: 0.35, // quanto sobra do risco que passa rápido demais; mais que isso, chia
  papel: '#fbf6e9',
  quadriculado: '#8fb4d6',
  grafite: '#24242b',
};

// A skin de brinquedo. Distâncias em metros a partir da câmera; borrao em pontos de uma tela de 720 de altura.
export const BRINQUEDO = {
  estudio: 0.4, exposicao: 0.95, // quanto a sala de luz ilumina; e a tela inteira
  foco: { perto: [2.6, 4.4], longe: [26, 170] }, // de borrado a nítido; de nítido a borrado
  borrao: 6, amostras: 28,
  cor: 1.12, canto: 0.28, // 1 = a cor como veio; quanto os cantos escurecem
};

export const CAMERA = {
  abertura: 50,
  atras: 6.1, altura: 2.65, // a partir do meio do carro
  olharAdiante: 12, olharAltura: 0.55,
  giro: 5, // para dentro da curva
  balanco: 5, // quanto vai para cada lado
  periodo: 12, // segundos de ida e volta; só antes de sair da largada
  segue: 4, // por segundo: quanto a câmera alcança o rumo do carro
  atrasRapido: 7.2, aberturaRapida: 56, // na velocidade máxima
  zoom: 3, // por segundo
};

export const PISTA = {
  trechos,
  largura: 13, zebra: 1.3, muro: 9.6, // muro: do meio da pista para fora
  doisMuros, // sem o da direita, ali fica o pé do morro
};

export const CARROS = {
  nosso: { lado: -2.1, adiante: 0, giro: -7, volante: -14 },
  // coragem: quanto da aderência ele usa na curva; topo em km/h; faixa: de que lado do meio ele gosta de andar.
  rivais: [
    { nome: 'roxo', lado: 3.2, adiante: 11.5, giro: -3, volante: -12, coragem: 0.72, topo: 145, faixa: 1.2 },
    { nome: 'azul', lado: -2.4, adiante: 21, giro: 0, volante: 0, coragem: 0.62, topo: 135, faixa: -1.6 },
    { nome: 'amarelo', lado: 2.6, adiante: 31, giro: 0, volante: 0, coragem: 0.54, topo: 126, faixa: 0.2 },
  ],
};

export const CORRIDA = { voltas: 3 };

// As luzes da largada, em segundos.
export const LARGADA = {
  luzes: 3, atraso: 0.8, passo: 1, // do Enter à 1ª; de uma à outra
  segura: [0.6, 1.4], // a última fica acesa um tempo sorteado, para ninguém decorar
  ficam: 0.8, // apagadas na tela, depois da largada
  esperaSom: 3, // do Enter até desistir do som e largar sem ele
};

// O desenho da pista no menu.
export const TRACADO = { passo: 4, largada: 0.09, folga: 0.05 }; // metros entre 2 pontos; o risco da largada para cada lado e a sobra em volta, em partes do tamanho da pista

// O painel durante a corrida.
export const PAINEL = {
  // Partes do tamanho da pista: as marcas saem iguais nas grandes e nas pequenas. proporcao: a largura da folha pela altura.
  // abre: quanto a marca sai do meio da linha quando o carro está a "beira" metros do meio da pista, ou mais.
  mapa: { proporcao: 1.25, folga: 0.095, seta: 0.041, bola: 0.033, largada: 0.055, abre: 0.042, beira: 2.2 },
  // Em km/h: o fim da escala, de quanto em quanto há risco e número, e a partir de quanto para trás a marcha é R. abre: graus para cada lado.
  relogio: {
    fim: 180, risco: 10, numero: 40, re: 1, abre: 130,
    faixas: [{ nome: 'calma', de: 0, ate: 100 }, { nome: 'rapida', de: 100, ate: 140 }, { nome: 'maxima', de: 140, ate: 180 }],
  },
};

// Leva o carro do jogador depois da chegada. No ritmo dos rivais: mais lento, frearia de repente na frente de quem vem atrás.
export const PILOTO = { coragem: 0.6, topo: 130, faixa: 0 };

// Como os rivais dirigem. Metros e segundos.
export const RIVAIS = {
  olha: 5, olhaMais: 0.45, vira: 3, // ponto da pista que miram, e quanto do volante usam por radiano de erro
  ve: 14, veMais: 1.4, // a que distância notam um carro na frente, e quanto mais por m/s de diferença
  largo: 2.5, folga: 0.5, beira: 4.9, corrige: 0.6, // na mesma faixa; quanto abrem a mais para passar; até onde vão para o lado; quanto voltam para a faixa
  junto: 5.8, cola: 7, atras: 0.8, // lado a lado; o espaço que deixam atrás de alguém; quanto da largura ainda conta como estar atrás
  longeNaFreada: 80, freioUsado: 0.6, // até onde olham as curvas; quanto do freio todo contam usar
  arrasta: 5, // m/s: nunca para atrás de ninguém, senão não consegue virar e fica preso
  recua: 4, // m/s: a ré, quando encosta em quem quase não anda
  muda: 4.5, // quantos metros por segundo mudam de faixa
  elastico: { metros: 80, espera: { coragem: 0.6, topo: 0.35 }, corre: { coragem: 0.3, topo: 0.08 } }, // longe do jogador: na frente, espera por ele; atrás, corre para alcançar
};

// Metros e segundos; velocidade em km/h.
export const DIRECAO = {
  passo: 1 / 120,
  topo: 160, motor: 10.86, // 0 a 100 em 3 s
  freio: 18.5, solto: 4, // quanto perde por segundo, em m/s
  re: 20, forcaRe: 6,
  volanteVai: 2.5, volanteVolta: 5, // por segundo; 1 = volante todo
  volanteMax: 38, volanteRapido: 0.22, volanteMetade: 50, // graus; endurece com a velocidade
  entreEixos: 3.2, aderencia: 17, aderenciaGrama: 0.6,
  desliza: 5.5, // por segundo: quanto o carro alcança o próprio bico
  ondeEhGrama: 7.8, gramaMax: 60, gramaSegura: 20,
  limiteFora: 8.6, limiteDentro: 9.5, // do meio da pista
  bola: 1.3, raioDaBola: 1, // o carro medido por 3 bolas em fila
  encosta: 0.1, raspa: 4, seguraContra: 8, giroBatida: 2.5, quicaNoCarro: 0.2,
  inclina: 3, // graus, na curva e na freada
};

// A batida. Força em km/h, contra o obstáculo; o resto em metros, segundos e radianos.
export const DANO = {
  asa: 40, roda: 75, // acima disso, a peça sai
  asasMax: 2, rodasMax: 2, // no carro todo; com 3 rodas a menos ele não andaria
  puxa: 0.055, // quanto a falta de uma roda vira o volante; 1 = volante todo
  leva: 0.9, rebate: 0.3, espalha: 1.5, // quanto da velocidade do carro a peça leva, quanto volta do obstáculo, e o sorteio
  sobe: [5.5, 7], tomba: [7, 12], gira: { asa: 0.8, roda: 3 }, // a asa gira pouco: enquanto capota, o 7 aparece
  gravidade: 9.8,
  ar: { asaDaFrente: 1.1, asaDeTras: 0.3, roda: 0.5 }, // diferentes, para não caírem juntas; a de trás com pouco, senão para atrás da câmera
  quica: 0.3, quicaAcimaDe: 1.2, seguraNoQuique: 0.55, giraNoQuique: 0.5, quicaNoMuro: 0.4,
  arrasta: 5, deita: 60, seguraTombo: 10, // por segundo; a mola que deita a peça
  quieta: 0.3, deitada: 0.02, // parou de vez
  longeDoMuro: 0.7, peDoMorro: 12.5, // o chão é plano até aqui
};

// As coisas soltas na pista. Metros; "lado" é a partir do meio da pista, negativo para fora da curva.
export const LUGARES = {
  grupos,
  cones: { quantos: 3, vao: 1.5, lado: -7.3 },
  pilhas: { quantas: 3, pneus: 4, depois: 4.6, vao: 0.72, lado: -8.9 }, // depois: metros a partir do 1º cone
  placa: { depois: 10, lado: -8.5 },
};

export const TAMANHOS = {
  cone: { alto: 0.7, raio: 0.22, base: 0.05 }, // raio: metade da base quadrada
  pneu: { alto: 0.24, raio: 0.34, furo: 0.17, faixa: 0.08 },
  poste: { largura: 0.1, alto: 1, fundo: 0.1 },
  tabua: { largura: 1.1, alto: 0.4, fundo: 0.07 },
};

// Como elas caem. Quilos, metros e segundos. solta: quanto perdem por segundo, andando e girando.
export const QUEDA = {
  gravidade: 9.81,
  cone: { peso: 2, solta: [0.5, 1.2] }, pneu: { peso: 8, solta: [0.7, 1.6] }, placa: { peso: 3, solta: [0.6, 1.5] },
  atrito: { coisa: 0.7, chao: 0.9, muro: 0.3, carro: 0.3 }, quica: 0.2,
  sobeMax: 7, correMax: 38, giraMax: 18, // m/s e rad/s: seguram o exagero
  lenta: 3, freio: 5, // abaixo de 3 m/s perde 5 vezes mais: para logo, sem dormir à força
  pertoDoChao: 0.6, // o freio só vale daqui para baixo; é a altura do meio de uma tábua em pé
  preve: 0.3, // quantos metros à frente a física procura batida
  assenta: 3, // passos antes de dormir: o contato novo acorda
  muro: { alto: 12, grosso: 2, bloco: 3, sobra: 0.4 }, // mais alto que o desenhado, para nada sair da pista; sobra fecha a emenda na curva
  // O carro de lado. Frente reta de 12 cm, que empurra; dali para trás, rampa, que joga para cima. Desce além do chão: nada fica embaixo.
  carro: { meiaLargura: 0.95, perfil: [[-0.6, -2.75], [0.12, -2.75], [0.94, -1.2], [0.94, 2.15], [-0.6, 2.15]] }, // [altura, para trás]
};

export const CORES = {
  verde: '#22b862', verdeEscuro: '#13783f', laranja: '#ff9426', creme: '#fff4dc',
  roxo: '#a566ea', roxoEscuro: '#7a45bd', branco: '#f7f5ff',
  azulForte: '#1f7ff0', azulEscuro: '#174f9e', ouro: '#ffd400', ouroEscuro: '#b97a00',
  carvao: '#4a4d57', pneu: '#303138', metal: '#a3a9b4', vermelho: '#f0402f', amarelo: '#ffc93c',
  asfalto: '#9fa2b4', remendo: '#82859a', faixa: '#fbfaf5', azul: '#2f7fd1',
  grama: '#9ad455', gramaEscura: '#74b844', areia: '#f3dca0', pedra: '#c2ab91', mar: '#45b3cf', marClaro: '#c9eff2',
  copa: '#58b04c', copaClara: '#a9d04a', pinho: '#2f9468', tronco: '#a8703f',
  ceuAlto: '#8cc4ee', ceuBaixo: '#d8eef6', nuvem: '#fffdf8', nuvemSombra: '#b4bfd0', ilha: '#a9c3c4',
  coral: '#ff6f5b', turquesa: '#35c3b4', muro: '#f4f1e8',
  ...cores, ...daSkin, ...noMapa.cores, // as do mapa, as da skin e as da skin neste mapa
};

export const LUZ = { sol: '#fff3dd', forca: 2.75, ceu: '#f1f6ff', chao: '#dcd8c0', forcaDoCeu: 1.75, ...luz, ...noMapa.luz };
export const NEBLINA = neblina; // cor, e de quantos a quantos metros ela toma conta; sem ela, se vê até o fim

// O som. Giros por minuto, km/h e segundos.
export const SOM = {
  giro: { parado: 1000, sai: 2600, troca: 6300, reduz: 0.8 }, // reduz: quando a marcha de baixo já aguenta, com esta folga
  marchas: [45, 75, 105, 135, 175], // km/h em que cada uma chega ao giro da troca
  espera: 0.35, corta: 0.12, // entre 2 trocas; sem acelerar no começo da troca
  pega: 12, // por segundo: quanto o pedal alcança o som
  pneu: { de: 1.6, ate: 3 }, // m/s de lado: começa a cantar e canta tudo
  batida: { de: 6, ate: 110, curva: 0.8 }, // km/h; curva: menor que 1 levanta as leves, senão o motor as cobre
  // O pneu, em Hz: a nota começa em "de" e chega em "ate" quando ele canta tudo. outra: a nota do 2º pneu, em vezes a do 1º. treme e falha: quanto a nota e a força tremem.
  canto: { de: 620, ate: 880, outra: 1.19, treme: 45, falha: 0.35, sopro: 0.5, segue: 0.06,
    ritmo: { nota: 14, forca: 45 }, notas: 0.6, boca: { acima: 1.3, Q: 1.2 } }, // ritmo dos 2 tremores, em Hz; volume das notas; o filtro, em vezes a nota
  // As 3 batidas: leve, a que tira a asa e a que tira a roda (forças em DANO). dureza de 0 a 1; abafada e aberta em Hz; muda: sorteio na velocidade; baque: o peso do carro, um grave que desce.
  pancada: { durezas: [0.1, 0.55, 1], variacoes: 3, taxa: 48000, dura: 0.5, apaga: 0.05, abafada: 500, aberta: 7000, muda: 0.08, pico: 0.9, baque: { de: 150, ate: 55, some: 0.07, forca: 0.6 } },
  afina: [0.93, 1.07, 0.87], // o giro de cada rival, em vezes: iguais ao nosso, os 4 motores soariam como 1 só
  perto: 5, lado: 2, // metros: até onde o rival soa inteiro; e quanto o lado dele é suavizado
  aviso: { luz: { hertz: 440, dura: 0.18 }, largou: { hertz: 880, dura: 0.65 }, volume: 0.5, apaga: 0.02 }, // o bipe de cada luz e o da largada
  volume: { motor: 0.4, rival: 0.2, pneu: 0.36, batida: 1.3 },
  suave: 0.03, teto: 0.95, folga: 3, // segundos para mudar um volume; o máximo que sai; até quanto a soma pode passar de 1 sem cortar seco
};
