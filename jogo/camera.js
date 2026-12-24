// A câmera atrás do carro: só conta. Parada na largada, dá o enquadramento aprovado na etapa 1.
import { CAMERA, CARROS, DIRECAO } from './numeros.js';

const rad = (graus) => (graus * Math.PI) / 180;
const NO_REPOUSO = rad(CAMERA.giro + CARROS.nosso.giro); // na largada ela não olha bem para onde o bico aponta
const SAIU = 10; // m/s em que ela já está alinhada com o bico

export function cameraNaLargada(balanco) {
  return { rumo: rad(CAMERA.giro + balanco * CAMERA.balanco), atras: CAMERA.atras, abertura: CAMERA.abertura };
}

export function seguir(camera, carro, dt) {
  const rapido = Math.min(1, Math.abs(carro.v) / (DIRECAO.topo / 3.6));
  const alvo = carro.rumo + NO_REPOUSO * Math.max(0, 1 - Math.abs(carro.v) / SAIU);
  const [gira, afasta] = [1 - Math.exp(-CAMERA.segue * dt), 1 - Math.exp(-CAMERA.zoom * dt)];
  const chegar = (de, parado, correndo) => de + (parado + (correndo - parado) * rapido - de) * afasta;
  return {
    rumo: camera.rumo + (alvo - camera.rumo) * gira,
    atras: chegar(camera.atras, CAMERA.atras, CAMERA.atrasRapido),
    abertura: chegar(camera.abertura, CAMERA.abertura, CAMERA.aberturaRapida),
  };
}
