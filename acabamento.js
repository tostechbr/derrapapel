// Como a cor vira superfície em cada skin: o material e a quina dos blocos. O lápis redesenha a tela inteira por cima e só precisa da luz crua.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SKIN } from './skins.js';

const COMUM = { vertexColors: true, side: THREE.DoubleSide };
const QUINA = { parte: 0.32, max: 0.06, pedacos: 2 }; // da menor medida do bloco, até tantos metros
// Plástico: 0 é espelho, 1 é fosco. O verniz é a camada lisa por cima da cor.
const PLASTICOS = {
  carro: { roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.12 },
  coisa: { roughness: 0.42 },
  chao: { roughness: 0.78 },
  metal: { roughness: 0.28, metalness: 1 },
};

const lapis = {
  material: () => new THREE.MeshLambertMaterial(COMUM),
  bloco: (l, a, p) => new THREE.BoxGeometry(l, a, p),
};
const brinquedo = {
  material: (de) => new (PLASTICOS[de].clearcoat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ ...COMUM, ...PLASTICOS[de] }),
  bloco: (l, a, p) => new RoundedBoxGeometry(l, a, p, QUINA.pedacos, Math.min(QUINA.max, Math.min(l, a, p) * QUINA.parte)),
};

// material(de): uma das chaves de PLASTICOS.
export const { material, bloco } = { lapis, brinquedo }[SKIN];
