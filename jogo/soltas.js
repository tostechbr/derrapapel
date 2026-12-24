// As peças soltas na tela: copia a lista da conta. O que está na lista voa pela cena e some do carro; lista vazia, carro inteiro.
import * as THREE from 'three';
import { PECAS } from './pecas.js';

const FORA_DA_TELA = { x: -1, y: -1 };

// Em que ponto da tela aparece um lugar do mundo.
export function naTela(lugar, camera) {
  const p = lugar.clone().project(camera);
  return Math.abs(p.z) > 1 ? FORA_DA_TELA : { x: ((p.x + 1) / 2) * innerWidth, y: ((1 - p.y) / 2) * innerHeight };
}

export function criarSoltas(cena, doCarro) {
  // Prontas desde o começo: criar forma na hora da batida daria um engasgo.
  const formas = Object.entries(doCarro).map(([nome, { geometry, material }]) => {
    const forma = new THREE.Mesh(geometry, material);
    Object.assign(forma, { name: nome, castShadow: true, receiveShadow: true, visible: false });
    forma.rotation.order = 'YXZ'; // primeiro tomba, depois vira o rumo
    forma.userData = { parada: false, meia: new THREE.Vector3(...PECAS[nome].meia) };
    return forma;
  });
  cena.add(...formas);
  const voando = () => formas.filter(({ visible }) => visible);

  const mostrar = (pecas) => {
    for (const forma of formas) {
      const peca = pecas.find(({ nome }) => nome === forma.name);
      forma.visible = Boolean(peca);
      doCarro[forma.name].visible = !peca;
      if (!peca) continue;
      forma.position.set(peca.x, peca.y, peca.z);
      forma.rotation.y = -peca.rumo;
      forma.rotation[PECAS[peca.nome].eixo] = peca.tombo;
      forma.userData.parada = peca.parada;
      forma.updateMatrixWorld();
    }
  };

  const estado = (camera) => ({
    pecas: voando().map((forma) => ({ nome: forma.name, ...forma.position, parada: forma.userData.parada, tela: naTela(forma.position, camera) })),
    noCarro: Object.keys(doCarro).filter((nome) => doCarro[nome].visible),
  });
  return { mostrar, voando, estado };
}
