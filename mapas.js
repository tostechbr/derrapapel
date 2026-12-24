// Os mapas: traçado, coisas soltas na pista, cores, luz e neblina de cada um. A paisagem fica em cena-<mapa>.js.
// Trechos em metros e graus, da largada em diante; raio negativo vira para a esquerda. Trocou um trecho, a volta tem que fechar de novo (o teste avisa).
// grupos: em que curva, e a quantos metros do começo dela, ficam os cones, os pneus e a placa.
export const MAPAS = {
  praia: {
    nome: 'Praia',
    trechos: [
      { reta: 30 }, { raio: 72, volta: 100 }, { reta: 60 }, { raio: 35, volta: 80 }, { reta: 96.019 },
      { raio: 35, volta: 90 }, { reta: 102.513 }, { raio: 35, volta: 90 }, { reta: 40 },
    ],
    grupos: [{ curva: 0, metro: 43 }, { curva: 0, metro: 88 }, { curva: 1, metro: 12 }, { curva: 2, metro: 14 }, { curva: 3, metro: 14 }],
  },
  serra: { // 3 grampos seguidos
    nome: 'Serra',
    doisMuros: true,
    trechos: [
      { reta: 45 }, { raio: 24, volta: 160 }, { reta: 65 }, { raio: -22, volta: 170 }, { reta: 50 }, { raio: 24, volta: 170 },
      { reta: 109.7091 }, { raio: 38, volta: 110 }, { reta: 116.4429 }, { raio: 34, volta: 90 }, { reta: 55 },
    ],
    grupos: [{ curva: 0, metro: 12 }, { curva: 1, metro: 11 }, { curva: 1, metro: 40 }, { curva: 2, metro: 12 }, { curva: 3, metro: 16 }, { curva: 4, metro: 14 }],
    cores: {
      ceuAlto: '#7fb0e6', ceuBaixo: '#e8f0f8', nuvemSombra: '#b9c6da', neve: '#fbfdff', pedra: '#93a0b4',
      grama: '#8fb98c', gramaEscura: '#5f9477', pinho: '#1f7058', tronco: '#8a5a3a',
    },
    luz: { sol: '#fff6e6', forca: 2.6, ceu: '#e9f1ff', chao: '#cbd6e6', forcaDoCeu: 1.8 },
    neblina: { cor: '#e2ebf5', de: 90, ate: 1100 },
  },
  deserto: { // retas longas e um gancho para a esquerda
    nome: 'Deserto',
    doisMuros: true,
    trechos: [
      { reta: 110 }, { raio: 80, volta: 100 }, { reta: 113.4843 }, { raio: 30, volta: 150 }, { reta: 30 }, { raio: -45, volta: 100 },
      { reta: 50 }, { raio: 42, volta: 100 }, { reta: 100.9086 }, { raio: 50, volta: 110 }, { reta: 55 },
    ],
    grupos: [{ curva: 0, metro: 32 }, { curva: 0, metro: 90 }, { curva: 1, metro: 13 }, { curva: 2, metro: 20 }, { curva: 3, metro: 17 }, { curva: 4, metro: 18 }],
    cores: {
      ceuAlto: '#22adbd', ceuBaixo: '#dff1e6', nuvemSombra: '#e3c9a8', asfalto: '#aaa3a8', remendo: '#8d848c',
      grama: '#f2b56b', gramaEscura: '#e2944f', pedra: '#d2603f', pedraEscura: '#a8432f', pedraClara: '#f0a66a', cacto: '#4c9a5c',
    },
    luz: { sol: '#ffe9c4', forca: 2.9, ceu: '#f3f6ff', chao: '#f0cfa0', forcaDoCeu: 1.6 },
    neblina: { cor: '#fbdcb0', de: 160, ate: 1500 },
  },
};

// Escolhido no endereço da página, ou em MAPA= nos testes.
const pedido = globalThis.process?.env?.MAPA ?? new URLSearchParams(globalThis.location?.search).get('mapa');
export const MAPA = Object.hasOwn(MAPAS, pedido) ? pedido : 'praia';
