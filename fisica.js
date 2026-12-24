// A física das coisas da pista, com o Rapier (Apache-2.0, Dimforge). Sem tela: recebe os carros a cada passo e diz onde cada coisa está.
// Os carros empurram as coisas; elas não empurram os carros, então a direção não muda.
import RAPIER from 'rapier';
import { COISAS } from './coisas.js';
import { CARROS, DANO, DIRECAO, PISTA, QUEDA, TAMANHOS } from './numeros.js';
import { naPista, TOTAL } from './pista.js';

await RAPIER.init();
const { ColliderDesc, RigidBodyDesc } = RAPIER;
const ESCONDIDO = [0, -60, 0]; // onde os carros esperam o 1º passo: debaixo do chão, longe de tudo

const giroEmY = (angulo) => ({ x: 0, y: Math.sin(angulo / 2), z: 0, w: Math.cos(angulo / 2) });

function moldeDoCone({ alto, raio }) {
  const base = [[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([x, z]) => [x * raio, -alto / 2, z * raio]);
  return ColliderDesc.convexHull(new Float32Array([...base, 0, alto / 2, 0]));
}

function moldeDaCoisa({ tipo, forma }) {
  if (tipo === 'cone') return moldeDoCone(TAMANHOS.cone);
  if (tipo === 'pneu') return ColliderDesc.cylinder(TAMANHOS.pneu.alto / 2, TAMANHOS.pneu.raio);
  const { largura, alto, fundo } = forma === 'poste' ? TAMANHOS.poste : TAMANHOS.tabua;
  return ColliderDesc.cuboid(largura / 2, alto / 2, fundo / 2);
}

function moldeDoCarro({ meiaLargura, perfil }) {
  const lados = [-meiaLargura, meiaLargura].flatMap((x) => perfil.flatMap(([y, z]) => [x, y, z]));
  return ColliderDesc.convexHull(new Float32Array(lados));
}

// O que nunca se mexe: chão sem fim e os dois lados da pista.
function porPista(mundo) {
  const { atrito, muro } = QUEDA;
  const fixo = mundo.createRigidBody(RigidBodyDesc.fixed());
  mundo.createCollider(new ColliderDesc(new RAPIER.HalfSpace({ x: 0, y: 1, z: 0 })).setFriction(atrito.chao), fixo);
  const direita = PISTA.doisMuros ? PISTA.muro : DANO.peDoMorro;
  const lados = [-PISTA.muro - muro.grosso / 2, direita + muro.grosso / 2];
  for (let s = muro.bloco / 2; s < TOTAL + muro.bloco / 2; s += muro.bloco) {
    for (const lado of lados) {
      const { x, z, rumo } = naPista(s, lado);
      const bloco = ColliderDesc.cuboid(muro.grosso / 2, muro.alto / 2, muro.bloco / 2 + muro.sobra);
      mundo.createCollider(bloco.setTranslation(x, muro.alto / 2, z).setRotation(giroEmY(-rumo)).setFriction(atrito.muro), fixo);
    }
  }
}

function porCoisa(mundo, coisa) {
  const { peso, solta: [anda, gira] } = QUEDA[coisa.tipo];
  const corpo = mundo.createRigidBody(RigidBodyDesc.dynamic()
    .setTranslation(coisa.x, coisa.y, coisa.z).setRotation(giroEmY(-coisa.rumo))
    .setLinearDamping(anda).setAngularDamping(gira).setSoftCcdPrediction(QUEDA.preve));
  mundo.createCollider(moldeDaCoisa(coisa).setMass(peso).setFriction(QUEDA.atrito.coisa).setRestitution(QUEDA.quica), corpo);
  return corpo;
}

function porCarro(mundo) {
  const corpo = mundo.createRigidBody(RigidBodyDesc.kinematicPositionBased().setTranslation(...ESCONDIDO));
  mundo.createCollider(moldeDoCarro(QUEDA.carro).setFriction(QUEDA.atrito.carro), corpo);
  return corpo;
}

// Monta uma vez, com tudo dormindo, e guarda. Recomeçar é abrir a cópia: repor posição à mão acordaria tudo.
function montar() {
  const mundo = new RAPIER.World({ x: 0, y: -QUEDA.gravidade, z: 0 });
  mundo.timestep = DIRECAO.passo;
  porPista(mundo);
  const corpos = COISAS.map((coisa) => porCoisa(mundo, coisa));
  const carros = [CARROS.nosso, ...CARROS.rivais].map(() => porCarro(mundo));
  for (let i = 0; i < QUEDA.assenta; i += 1) mundo.step();
  corpos.forEach((corpo) => corpo.sleep());
  const numeros = (lista) => lista.map(({ handle }) => handle);
  const guardado = { copia: mundo.takeSnapshot(), coisas: numeros(corpos), carros: numeros(carros) };
  mundo.free();
  return guardado;
}

// Nada sobe, corre ou gira além do limite.
function limitar(corpo, v, g) {
  const { sobeMax, correMax, giraMax } = QUEDA;
  const [corre, gira] = [Math.hypot(v.x, v.z), Math.hypot(g.x, g.y, g.z)];
  if (corre > correMax || v.y > sobeMax) {
    const parte = Math.min(1, correMax / corre);
    corpo.setLinvel({ x: v.x * parte, y: Math.min(v.y, sobeMax), z: v.z * parte }, false);
  }
  if (gira > giraMax) {
    const parte = giraMax / gira;
    corpo.setAngvel({ x: g.x * parte, y: g.y * parte, z: g.z * parte }, false);
  }
}

function frear(corpo, tipo, lenta) {
  const [anda, gira] = QUEDA[tipo].solta.map((n) => n * (lenta ? QUEDA.freio : 1));
  corpo.setLinearDamping(anda);
  corpo.setAngularDamping(gira);
}

function guiarCarro(corpo, { x, z, rumo }, primeira) {
  const [lugar, giro] = [{ x, y: 0, z }, giroEmY(-rumo)];
  if (primeira) { // aparece lá: vindo de longe, varreria a pista
    corpo.setTranslation(lugar, false);
    corpo.setRotation(giro, false);
    return;
  }
  corpo.setNextKinematicTranslation(lugar);
  corpo.setNextKinematicRotation(giro);
}

export function criarFisica() {
  const guardado = montar();
  const lentas = new Set(); // as que já estão com o freio
  let [mundo, corpos, carros, andou] = [null, [], [], false];

  const voltar = () => {
    mundo?.free();
    mundo = RAPIER.World.restoreSnapshot(guardado.copia);
    mundo.timestep = DIRECAO.passo; // a cópia não guarda o tamanho do passo
    corpos = guardado.coisas.map((handle) => mundo.getRigidBody(handle));
    carros = guardado.carros.map((handle) => mundo.getRigidBody(handle));
    andou = false;
    lentas.clear();
  };

  const conter = (corpo, i) => {
    if (corpo.isSleeping()) return;
    const v = corpo.linvel();
    const lenta = Math.hypot(v.x, v.z) < QUEDA.lenta && corpo.translation().y < QUEDA.pertoDoChao; // no ar, o freio faria flutuar
    if (lenta !== lentas.has(i)) {
      frear(corpo, COISAS[i].tipo, lenta);
      if (lenta) lentas.add(i); else lentas.delete(i);
    }
    limitar(corpo, v, corpo.angvel());
  };

  const passo = (doJogo) => {
    carros.forEach((corpo, i) => guiarCarro(corpo, doJogo[i], !andou));
    andou = true;
    mundo.step();
    corpos.forEach(conter);
  };

  const poses = () => corpos.map((corpo) => ({ lugar: corpo.translation(), giro: corpo.rotation() }));
  voltar();
  return { voltar, passo, poses };
}
