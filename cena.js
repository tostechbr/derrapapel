// Monta a cena: a luz, os carros na largada, a paisagem do mapa escolhido e os enfeites da skin. O traço do lápis não passa por aqui.
import * as THREE from 'three';
import { criarCarro, juntar } from './carro.js';
import { criarContato, criarCorda, criarEncaixes, criarGigantes } from './cena-brinquedo.js';
import * as deserto from './cena-deserto.js';
import * as praia from './cena-praia.js';
import * as serra from './cena-serra.js';
import { rad } from './cenario.js';
import { MAPA } from './mapas.js';
import { CARROS, CORES, LUZ, NEBLINA } from './numeros.js';
import { naPista } from './pista.js';
import { SKIN } from './skins.js';

const PAISAGENS = { praia, serra, deserto };
const SOMBRA = { largura: 68, altura: 72, pontos: 2048, adiante: 14 }; // metros que a sombra cobre

function criarLuz() {
  const sol = new THREE.DirectionalLight(LUZ.sol, LUZ.forca);
  sol.position.set(-17, 24, 27);
  sol.target.position.set(4, 0, -14);
  sol.castShadow = true;
  sol.shadow.mapSize.set(SOMBRA.pontos, SOMBRA.pontos);
  sol.shadow.radius = 3;
  sol.shadow.bias = -0.0006;
  sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -34, right: 34, top: 38, bottom: -34, near: 1, far: 150 });
  return { sol, luzes: [sol, sol.target, new THREE.HemisphereLight(LUZ.ceu, LUZ.chao, LUZ.forcaDoCeu)] };
}

// A sombra só cobre um pedaço do chão: a luz anda com o carro, em pontos inteiros da sombra, senão a borda treme.
function criarSeguidorDeLuz(sol) {
  const [luz0, alvo0] = [sol.position.clone(), sol.target.position.clone()];
  const giro = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(luz0, alvo0, new THREE.Vector3(0, 1, 0)));
  const volta = giro.clone().invert();
  const [px, py] = [SOMBRA.largura / SOMBRA.pontos, SOMBRA.altura / SOMBRA.pontos];
  const centro = ({ x, z, rumo }) => new THREE.Vector3(x + Math.sin(rumo) * SOMBRA.adiante, 0, z - Math.cos(rumo) * SOMBRA.adiante);
  let inicio = null;
  return (carro) => {
    const agora = centro(carro);
    inicio ??= agora.clone();
    const anda = agora.sub(inicio).applyQuaternion(volta);
    anda.set(Math.round(anda.x / px) * px, Math.round(anda.y / py) * py, anda.z).applyQuaternion(giro);
    sol.position.copy(luz0).add(anda);
    sol.target.position.copy(alvo0).add(anda);
  };
}

// base, listra e asa bem diferentes entre si: de longe só se vê a cor.
const PINTURAS = {
  roxo: { base: CORES.roxo, escura: CORES.roxoEscuro, listra: CORES.branco, clara: CORES.branco, asa: CORES.roxo },
  azul: { base: CORES.azulForte, escura: CORES.azulEscuro, listra: CORES.branco, clara: CORES.branco, asa: CORES.azulForte },
  amarelo: { base: CORES.ouro, escura: CORES.ouroEscuro, listra: CORES.carvao, clara: CORES.creme, asa: CORES.ouro },
};

function porNaPista(carro, { lado, adiante, giro }) {
  const p = naPista(adiante, lado);
  carro.grupo.position.set(p.x, 0.012, p.z);
  carro.grupo.rotation.y = -p.rumo + rad(giro);
  carro.grupo.updateMatrixWorld();
  return carro;
}

function virarBrinquedo(carro) {
  const corda = criarCorda();
  carro.casca.add(corda);
  carro.grupo.add(criarContato());
  return { ...carro, corda };
}

const ENFEITES = {
  lapis: { carro: (carro) => carro, paisagem: () => [] },
  brinquedo: { carro: virarBrinquedo, paisagem: (altura) => [juntar(criarEncaixes(), { de: 'chao', sombra: false }), juntar(criarGigantes(altura))] },
};

export function criarCena() {
  const cena = new THREE.Scene();
  const { nosso, rivais } = CARROS;
  const { sol, luzes } = criarLuz();
  const carros = [
    porNaPista(criarCarro({ base: CORES.verde, escura: CORES.verdeEscuro, listra: CORES.laranja, clara: CORES.creme, asa: CORES.laranja }, rad(nosso.volante), true), nosso),
    ...rivais.map((rival) => porNaPista(criarCarro(PINTURAS[rival.nome], rad(rival.volante), false), rival)),
  ].map(ENFEITES[SKIN].carro);
  if (NEBLINA) cena.fog = new THREE.Fog(NEBLINA.cor, NEBLINA.de, NEBLINA.ate);
  const { criarPaisagem, altura } = PAISAGENS[MAPA];
  cena.add(...luzes, ...carros.map(({ grupo }) => grupo), ...criarPaisagem(), ...ENFEITES[SKIN].paisagem(altura));
  return { cena, carros, moverLuz: criarSeguidorDeLuz(sol) };
}
