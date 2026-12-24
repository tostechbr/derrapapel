// Como o carro anda. Só conta, sem tela: recebe o carro e as teclas, devolve o carro 1 passo depois.
// Volante que demora e endurece com a velocidade: números de github.com/jason-c-dev/backroad-rally (MIT).
// Sem roda, o carro puxa para o lado: ideia de src/game/damage.ts, do mesmo repo (MIT, Copyright (c) 2026 jason-c-dev).
// Carro que desliza antes de seguir o bico: ideia de github.com/OpenDCAI/GameFactory-3A (Apache-2.0).
import { CARROS, DANO, DIRECAO as D, PISTA } from './numeros.js';
import { naPista, ondeNaPista } from './pista.js';

const rad = (graus) => (graus * Math.PI) / 180;
const limitar = (v, min, max) => Math.min(max, Math.max(min, v));
const MS = 1 / 3.6;
const PARADO = 0.05;
const LIMITE_DIREITO = PISTA.doisMuros ? D.limiteFora : D.limiteDentro;

// O carro parado na vaga dele.
export function naVaga({ lado, adiante, giro, volante }) {
  const p = naPista(adiante, lado);
  return {
    x: p.x, z: p.z, rumo: p.rumo - rad(giro), volante: -volante / D.volanteMax,
    v: 0, vx: 0, vz: 0, s: adiante, lado, grama: false, tocando: '', encostados: [], batidas: 0, // encostados: o muro e os carros em que já estava encostado
    soltas: [], forca: 0, normal: { x: 0, z: 0 }, // o que caiu e a última batida: força e para onde ela empurrou
  };
}

export const naLargada = () => naVaga(CARROS.nosso);

export function travaDoVolante(v) {
  const kmh = Math.abs(v) / MS;
  return D.volanteRapido + (1 - D.volanteRapido) / (1 + (kmh / D.volanteMetade) ** 2);
}

export const anguloDasRodas = ({ volante, v }) => volante * travaDoVolante(v) * rad(D.volanteMax);

function virarVolante(volante, tecla, dt) {
  const voltando = tecla === 0 || tecla * volante < 0;
  const passo = (voltando ? D.volanteVolta : D.volanteVai) * dt;
  return volante + limitar(tecla - volante, -passo, passo);
}

function novaVelocidade(v, { acelera, freia }, grama, dt) {
  const topo = D.topo * MS;
  const ateZero = (perda) => Math.sign(v) * Math.max(0, Math.abs(v) - perda * dt);
  let nova = ateZero(D.solto);
  if (freia) nova = v > PARADO ? ateZero(D.freio) : Math.max(-D.re * MS, v - D.forcaRe * dt);
  else if (acelera) nova = v < -PARADO ? ateZero(D.freio) : v + D.motor * (1 - (v / topo) ** 2) * dt;
  return grama && nova > D.gramaMax * MS ? Math.max(D.gramaMax * MS, nova - D.gramaSegura * dt) : nova;
}

export const faltaRoda = ({ soltas }) => soltas.some((nome) => nome.startsWith('roda'));

function puxao({ soltas }) {
  const faltam = (lado) => soltas.filter((nome) => nome.startsWith('roda') && nome.endsWith(lado)).length;
  return (faltam('direita') - faltam('esquerda')) * DANO.puxa;
}

function andar(c, teclas, dt) {
  const volante = virarVolante(c.volante, Number(teclas.direita) - Number(teclas.esquerda), dt);
  const v = novaVelocidade(c.v, teclas, c.grama, dt);
  const teto = (D.aderencia * (c.grama ? D.aderenciaGrama : 1)) / Math.max(Math.abs(v), 1);
  const giro = limitar((v / D.entreEixos) * Math.tan(anguloDasRodas({ volante: volante + puxao(c), v })), -teto, teto);
  const rumo = c.rumo + giro * dt;
  const segue = 1 - Math.exp(-D.desliza * dt);
  const vx = c.vx + (Math.sin(rumo) * v - c.vx) * segue;
  const vz = c.vz + (-Math.cos(rumo) * v - c.vz) * segue;
  return { ...c, volante, v, rumo, vx, vz, x: c.x + vx * dt, z: c.z + vz * dt };
}

// O carro é medido por 3 bolas em fila: bico, meio e traseira.
const bolas = ({ x, z, rumo }) => [D.bola, 0, -D.bola]
  .map((q) => ({ q, x: x + q * Math.sin(rumo), z: z - q * Math.cos(rumo) }));

function noMuro(c) {
  const toques = bolas(c).map((b) => {
    const { lado, rumo } = ondeNaPista(b.x, b.z);
    const fora = -D.limiteFora - lado;
    const dentro = lado - LIMITE_DIREITO;
    const sinal = fora > dentro ? 1 : -1;
    return { q: b.q, fundo: Math.max(fora, dentro), nx: sinal * Math.cos(rumo), nz: sinal * Math.sin(rumo), em: 'muro', quem: 'muro', arranca: sinal > 0 || PISTA.doisMuros }; // sem muro à direita, ali a barreira é invisível
  });
  return toques.reduce((a, b) => (b.fundo > a.fundo ? b : a));
}

// A distância de cada bola de "um" até a linha do meio do outro: sem vão entre bolas para um carro se prender.
const ateALinha = (um, outro) => bolas(um).map(({ q, x, z }) => {
  const [sen, cos] = [Math.sin(outro.rumo), -Math.cos(outro.rumo)];
  const ao = limitar((x - outro.x) * sen + (z - outro.z) * cos, -D.bola, D.bola);
  const [dx, dz] = [x - outro.x - ao * sen, z - outro.z - ao * cos];
  const longe = Math.max(Math.hypot(dx, dz), 1e-6);
  return { q, ao, longe, nx: dx / longe, nz: dz / longe };
});

// Mede dos 2 lados: medindo só as bolas de um, quem leva o bico no meio do flanco não sentiria a batida.
function noCarro(c, outro) {
  const doOutro = ateALinha(outro, c).map(({ ao, longe, nx, nz }) => ({ q: ao, longe, nx: -nx, nz: -nz }));
  const { longe, ...perto } = [...ateALinha(c, outro), ...doOutro].reduce((a, b) => (b.longe < a.longe ? b : a));
  return { ...perto, fundo: 2 * D.raioDaBola - longe, em: 'rival', quem: outro.nome ?? 'rival', arranca: true, outro };
}

// A 1ª da lista que ainda está no carro, se o tipo não chegou ao limite.
function proxima(nomes, soltas, limite) {
  const inteiras = nomes.filter((nome) => !soltas.includes(nome));
  return nomes.length - inteiras.length < limite ? inteiras.slice(0, 1) : [];
}

// O que a batida arranca: começa pela ponta e pelo lado que bateram.
function arrancar({ rumo, v, soltas }, { q, nx, nz }, forca) {
  if (forca <= DANO.asa) return soltas;
  const deBico = q === 0 ? v >= 0 : q > 0;
  const naEsquerda = nx * Math.cos(rumo) + nz * Math.sin(rumo) >= 0;
  const pontas = deBico ? ['frente', 'tras'] : ['tras', 'frente'];
  const lados = naEsquerda ? ['esquerda', 'direita'] : ['direita', 'esquerda'];
  const asa = proxima(pontas.map((ponta) => `asa-${ponta}`), soltas, DANO.asasMax);
  const rodas = lados.flatMap((lado) => pontas.map((ponta) => `roda-${ponta}-${lado}`));
  return [...soltas, ...asa, ...(forca > DANO.roda ? proxima(rodas, soltas, DANO.rodasMax) : [])];
}

function danificar(c, toque, contra) {
  const forca = -contra / MS;
  return { forca, normal: { x: toque.nx, z: toque.nz }, soltas: toque.arranca ? arrancar(c, toque, forca) : c.soltas };
}

const encosta = ({ fundo }) => fundo > -D.encosta;
const virada = ({ q, nx, nz }, c, dt) => Math.sign(q * (nx * Math.cos(c.rumo) + nz * Math.sin(c.rumo))) * D.giroBatida * dt;

// Dois carros do mesmo peso: conta a diferença de velocidade, e cada um leva metade.
function esbarrar(c, toque, dt) {
  const { nx, nz, em, quem, outro } = toque;
  const contra = Math.min(0, (c.vx - outro.vx) * nx + (c.vz - outro.vz) * nz);
  const muda = (contra * (1 + D.quicaNoCarro)) / 2;
  const sai = Math.max(0, toque.fundo) / 2;
  const primeira = !c.encostados.includes(quem);
  const dano = primeira ? danificar(c, toque, muda) : {};
  return {
    ...c, ...dano, tocando: em, batidas: c.batidas + Number(primeira),
    x: c.x + nx * sai, z: c.z + nz * sai, vx: c.vx - muda * nx, vz: c.vz - muda * nz,
    v: c.v - muda * (nx * Math.sin(c.rumo) - nz * Math.cos(c.rumo)),
    rumo: c.rumo + (contra < 0 ? virada(toque, c, dt) : 0),
  };
}

// Empurra para fora, alinha o bico (sem isso, seta segurada prende o carro no muro) e tira a parte da velocidade que ia contra o obstáculo.
function bater(c, toque, dt) {
  const { q, nx, nz, em, quem } = toque;
  const fundo = Math.max(0, toque.fundo);
  const [sen, cos] = [Math.sin(c.rumo), Math.cos(c.rumo)];
  const contra = Math.min(0, c.vx * nx + c.vz * nz);
  const rumo = c.rumo + (contra < 0 ? virada(toque, c, dt) : 0);
  const primeira = !c.encostados.includes(quem);
  const [vx, vz] = [c.vx - contra * nx, c.vz - contra * nz];
  const bico = nx * sen - nz * cos;
  const corte = c.v * bico < 0 ? bico ** 2 * (primeira ? 1 : Math.min(1, D.seguraContra * dt)) : 0;
  const livre = c.v * (1 - corte);
  const v = Math.sign(livre) * Math.max(0, Math.abs(livre) - (contra < 0 ? D.raspa * dt : 0));
  const x = c.x + nx * fundo + q * (sen - Math.sin(rumo)); // gira em volta da ponta que tocou
  const z = c.z + nz * fundo - q * (cos - Math.cos(rumo));
  const dano = primeira ? danificar(c, toque, contra) : {};
  return { ...c, ...dano, rumo, vx, vz, v, x, z, tocando: em, batidas: c.batidas + Number(primeira) };
}

// Depois de andar, confere em que o carro encostou.
function encostar(andou, outros, dt) {
  const muro = noMuro(andou);
  const carros = outros.map((outro) => noCarro(andou, outro)).filter(encosta);
  const livre = !encosta(muro) && !carros.length;
  const esbarrou = carros.reduce((c, toque) => esbarrar(c, toque, dt), andou);
  const solto = encosta(muro) ? bater(esbarrou, muro, dt) : esbarrou;
  const { s, lado } = ondeNaPista(solto.x, solto.z);
  const encostados = [...carros, ...(encosta(muro) ? [muro] : [])].map(({ quem }) => quem);
  return { ...solto, s, lado, grama: Math.abs(lado) > D.ondeEhGrama, tocando: livre ? '' : solto.tocando, encostados };
}

// Todos andam primeiro e só depois conferem quem tocou em quem: os 2 lados de uma batida fazem a mesma conta.
export function andarTodos(carros, teclas, dt) {
  const andaram = carros.map((carro, i) => andar(carro, teclas[i], dt));
  return andaram.map((carro, i) => encostar(carro, andaram.filter((_, j) => j !== i), dt));
}

export const passo = (carro, teclas, dt) => andarTodos([carro], [teclas], dt)[0];
