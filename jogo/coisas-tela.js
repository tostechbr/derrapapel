// As coisas da pista na tela: 1 malha por forma, repetida em cada lugar que a física manda.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { material } from './acabamento.js';
import { caixa, pintar } from './carro.js';
import { COISAS } from './coisas.js';
import { criarFisica } from './fisica.js';
import { CORES, TAMANHOS } from './numeros.js';
import { naTela } from './soltas.js';

const GOMOS = 20; // lados do cone e do pneu
const LISTRAS_DO_CONE = [[0, 0.33, CORES.vermelho], [0.33, 0.58, CORES.faixa], [0.58, 1, CORES.vermelho]]; // partes da altura, da base à ponta
const PONTA = 0.02; // raio, em metros
const SETA = { comecos: [-0.32, 0.12], grossura: 0.2, avanco: 0.16, naFrente: 0.006 }; // metros, na tábua

function cone() {
  const { alto, raio, base } = TAMANHOS.cone;
  const altura = (parte) => base - alto / 2 + parte * (alto - base);
  const largo = (parte) => PONTA + (raio * 0.8 - PONTA) * (1 - parte);
  const listras = LISTRAS_DO_CONE.map(([de, ate, cor]) => {
    const [y0, y1] = [altura(de), altura(ate)];
    return pintar(new THREE.CylinderGeometry(largo(ate), largo(de), y1 - y0, GOMOS, 1, true).translate(0, (y0 + y1) / 2, 0), cor);
  });
  return [caixa([2 * raio, base, 2 * raio], [0, (base - alto) / 2, 0], CORES.carvao), ...listras];
}

// Cada trecho do perfil tem 1 cor só: a borda da faixa preta fica limpa.
function pneu() {
  const { alto, raio, furo, faixa } = TAMANHOS.pneu;
  const m = alto / 2;
  const [claro, preto] = [CORES.faixa, CORES.carvao];
  const perfil = [ // raio, altura e a cor dali até o próximo ponto
    [furo, -m * 0.8, claro], [furo + 0.04, -m, claro], [raio - faixa, -m, preto], [raio - 0.03, -m, preto], [raio, -m * 0.6, claro],
    [raio, m * 0.6, preto], [raio - 0.03, m, preto], [raio - faixa, m, claro], [furo + 0.04, m, claro], [furo, m * 0.8, claro], [furo, -m * 0.8],
  ];
  const forma = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), GOMOS);
  return [pintar(forma, (t) => perfil[Math.floor(t / 2) % (perfil.length - 1)][2])];
}

function poste() {
  const { largura, alto, fundo } = TAMANHOS.poste;
  return [caixa([largura, alto, fundo], [0, 0, 0], CORES.carvao)];
}

// Meia seta em cada tábua: na de baixo os riscos sobem para a direita, na de cima descem. Juntas, >>.
function tabua(deCima) {
  const { largura, alto, fundo } = TAMANHOS.tabua;
  const { comecos, grossura, avanco, naFrente } = SETA;
  const [embaixo, emcima] = deCima ? [avanco, 0] : [0, avanco];
  const riscos = comecos.map((x) => {
    const cantos = [[x + embaixo, 0], [x + embaixo + grossura, 0], [x + emcima + grossura, alto], [x + emcima, alto]];
    const forma = new THREE.ShapeGeometry(new THREE.Shape(cantos.map(([u, v]) => new THREE.Vector2(u, v))));
    return pintar(forma.translate(0, -alto / 2, fundo / 2 + naFrente), CORES.faixa);
  });
  return [caixa([largura, alto, fundo], [0, 0, 0], CORES.coral), ...riscos];
}

const DESENHOS = { cone, pneu, poste, tabuaDeBaixo: () => tabua(false), tabuaDeCima: () => tabua(true) };

function criarMalhas() {
  const feito = material('coisa');
  return Object.fromEntries(Object.entries(DESENHOS).map(([forma, desenhar]) => {
    const quantas = COISAS.filter((coisa) => coisa.forma === forma).length;
    const malha = new THREE.InstancedMesh(mergeGeometries(desenhar()), feito, quantas);
    // Sem corte por lugar: a conta do three.js vale para a pose em que a malha nasceu, e as coisas voam.
    Object.assign(malha, { castShadow: true, receiveShadow: true, frustumCulled: false });
    return [forma, malha];
  }));
}

export function criarCoisas(cena) {
  const fisica = criarFisica();
  const malhas = criarMalhas();
  cena.add(...Object.values(malhas));
  const casas = COISAS.map(({ forma }, i) => ({ malha: malhas[forma], vaga: COISAS.slice(0, i).filter((c) => c.forma === forma).length }));
  const [lugar, giro, matriz] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Matrix4()]; // só de mostrar()
  const [tamanho, giroDepois] = [new THREE.Vector3(1, 1, 1), new THREE.Quaternion()];
  let [antes, agora] = [[], []];

  // parte: quanto do caminho entre os 2 últimos passos já passou, como no carro.
  const mostrar = (parte) => {
    casas.forEach(({ malha, vaga }, i) => {
      lugar.copy(antes[i].lugar).lerp(agora[i].lugar, parte);
      giro.copy(antes[i].giro).slerp(giroDepois.copy(agora[i].giro), parte);
      malha.setMatrixAt(vaga, matriz.compose(lugar, giro, tamanho));
    });
    Object.values(malhas).forEach(({ instanceMatrix }) => { instanceMatrix.needsUpdate = true; });
  };

  const passo = (carros) => {
    fisica.passo(carros);
    [antes, agora] = [agora, fisica.poses()];
  };

  const voltar = () => {
    fisica.voltar();
    agora = fisica.poses();
    antes = agora;
    mostrar(0);
  };

  // Lê o que está desenhado, em objetos próprios: reaproveitar os de mostrar() mudaria o desenho.
  const estado = (camera) => COISAS.map(({ nome }, i) => {
    const [p, q, m] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Matrix4()];
    casas[i].malha.getMatrixAt(casas[i].vaga, m);
    m.decompose(p, q, new THREE.Vector3());
    return { nome, x: p.x, y: p.y, z: p.z, giro: q.toArray(), tela: naTela(p, camera) };
  });
  return { passo, voltar, mostrar, estado };
}
