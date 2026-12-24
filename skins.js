// As skins: a mesma corrida com outra cara. Só nome, cores, luz e neblina; o desenho de cada uma fica em lapis.js e brinquedo.js, e o material em acabamento.js.
// O que não está aqui vem de numeros.js e do mapa. Nenhuma regra do jogo lê a skin.
export const SKINS = {
  lapis: { nome: 'Lápis' },
  brinquedo: {
    nome: 'Brinquedo',
    cores: {
      verde: '#0fb14c', verdeEscuro: '#067a35', laranja: '#ff7a00', creme: '#fff1d0',
      roxo: '#8a3df0', roxoEscuro: '#5f22b8', azulForte: '#0a62f5', azulEscuro: '#0a3fa8', ouro: '#ffc400', ouroEscuro: '#d98a00',
      carvao: '#2c2f3a', pneu: '#1b1c22', metal: '#c9cedb', vermelho: '#f21d1d', amarelo: '#ffc400',
      asfalto: '#5a6084', remendo: '#4c5173', faixa: '#ffffff', azul: '#f21d1d',
      copa: '#2fbf3f', copaClara: '#8fdc2a', pinho: '#0d9a5b', tronco: '#a35a22', muro: '#ffffff', coral: '#ff4a3d', turquesa: '#00bfb0',
    },
    mapas: {
      praia: {
        cores: { grama: '#6fd034', gramaEscura: '#3fae2c', areia: '#ffd98a', pedra: '#e0a466', mar: '#0aa5e8', marClaro: '#8ee6ff', ceuAlto: '#6cc6ff', ceuBaixo: '#e6f7ff', nuvem: '#ffffff', nuvemSombra: '#c4dcf2', ilha: '#7fcfc0' },
        luz: { sol: '#fff1dc', forca: 2.6, ceu: '#ffffff', chao: '#ffe6bf', forcaDoCeu: 0.7 },
      },
      serra: {
        cores: { grama: '#a9e0a0', gramaEscura: '#5fbf7a', pedra: '#8fa3cf', neve: '#ffffff', pinho: '#0b8f60', tronco: '#95521f', ceuAlto: '#7db8ff', ceuBaixo: '#eef6ff', nuvemSombra: '#c9d8f2' },
        luz: { sol: '#fff6e6', forca: 2.5, ceu: '#ffffff', chao: '#dfeaff', forcaDoCeu: 0.7 },
      },
      deserto: {
        cores: { grama: '#ffb14a', gramaEscura: '#f58a1f', pedra: '#ec5a2a', pedraEscura: '#b93317', pedraClara: '#ffb469', cacto: '#1fa84a', asfalto: '#6a5f7d', remendo: '#5b516d', ceuAlto: '#19c0cc', ceuBaixo: '#eafbe9', nuvemSombra: '#ffd9ad' },
        luz: { sol: '#ffe9c8', forca: 2.7, ceu: '#ffffff', chao: '#ffd9a0', forcaDoCeu: 0.6 },
      },
    },
  },
};

// Escolhida no endereço da página, ou em SKIN= nos testes.
const pedida = globalThis.process?.env?.SKIN ?? new URLSearchParams(globalThis.location?.search).get('skin');
export const SKIN = Object.hasOwn(SKINS, pedida) ? pedida : 'lapis';
