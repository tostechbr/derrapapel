# Derrapapel

**Uma corrida desenhada a lápis, em 3D, no navegador. São 3 voltas, 3 rivais e muito pneu voando.**

*A hand-drawn 3D racing game that runs in your browser. The menus are in Portuguese.*

<img src="fotos/derrapapel.gif" width="100%" alt="Derrapapel em 3 cenas: a batida nos pneus da Praia, três carros lado a lado na Serra de brinquedo e a passagem pelo arco do Deserto">

Derrapa + papel: daí o nome.

## Jogar
1. Abra o [`jogar.html`](jogar.html) aqui no GitHub e clique em **Download raw file**, o botão de baixar.
2. Abra o arquivo com 2 cliques e aperte Enter.

É um arquivo só, de 281 KB, e nada para instalar. Precisa de teclado e de internet, porque o three.js e o Rapier vêm da rede. Testado só no Chrome, no Mac.

![O menu nos 2 visuais: a folha de caderno e a cartela de brinquedo](fotos/menu.jpg)

## 3 lugares, 2 visuais
A mesma corrida, no mesmo instante, com outra cara.

| | A lápis | De brinquedo |
|---|---|---|
| **Praia**<br>613&nbsp;m | ![Praia a lápis: o carro sai da pista e os pneus voam](fotos/praia-lapis.jpg) | ![A mesma batida, de brinquedo](fotos/praia-brinquedo.jpg) |
| **Serra**<br>771&nbsp;m | ![Serra a lápis: três carros lado a lado no grampo](fotos/serra-lapis.jpg) | ![O mesmo grampo, de brinquedo](fotos/serra-brinquedo.jpg) |
| **Deserto**<br>925&nbsp;m | ![Deserto a lápis: o arco de pedra por cima da reta](fotos/deserto-lapis.jpg) | ![O mesmo arco, de brinquedo](fotos/deserto-brinquedo.jpg) |

São telas do próprio jogo, sem retoque, com um robô de teste ao volante.

## Teclas
| Tecla | O que faz |
|---|---|
| Enter | Começa a corrida |
| Setas ou WASD | Dirigem. No menu, as setas escolhem o lugar e o visual |
| R | Conserta o carro e recomeça |
| M | Liga e desliga o som |
| Esc | Volta ao menu |

## Para andar na frente
- As 3 luzes da largada apagam num tempo sorteado: não adianta decorar.
- Na grama, o carro não passa de 60 km/h.
- Raspar no muro só atrasa. Bater de frente a mais de 40 km/h arranca a asa; a mais de 75, a roda.
- Sem uma roda, o carro puxa para um lado. O R conserta, mas a corrida recomeça.
- Quem vai na frente espera um pouco por você, e quem ficou para trás corre para alcançar.

## Como funciona
**O lápis.** O jogo monta uma cena 3D comum. Por cima, a placa de vídeo redesenha a tela inteira: acha as beiradas, risca as sombras e põe o grão do papel. O traço é refeito 6 vezes por segundo, por isso ele treme.

**O brinquedo.** As regras são as mesmas. Mudam o plástico, a luz de estúdio, o fundo desfocado de foto de miniatura e a chave de corda nos carros.

**Nada vem de arquivo.** Carro, pinheiro, montanha e torcida são formas feitas por código. Motor, pneu e batida são som gerado na hora.

**A direção** anda 120 passos por segundo, separada da tela: um quadro lento não muda o carro.

**Os rivais** veem a pista e os outros carros, e apertam as mesmas teclas que você.

**O que voa.** Cada pista tem de 90 a 108 peças soltas, entre cones, pneus e pedaços de placa. Quem calcula a queda é o Rapier.

## Onde está cada coisa
Tudo na pasta [`jogo`](jogo).

| Quero mudar | Arquivo |
|---|---|
| Velocidade, freio, dano, câmera, rivais | `numeros.js` |
| O traçado das pistas | `mapas.js` |
| A paisagem de cada lugar | `cena-praia.js`, `cena-serra.js`, `cena-deserto.js` |
| O traço a lápis e o plástico | `lapis.js`, `brinquedo.js` |
| Como o carro anda e como o rival pensa | `direcao.js`, `rivais.js` |
| Menu, placar e painel | `menu.js`, `placar.js`, `painel.js` |
| O som | `som.js`, `som-tela.js` |

Para ver a mudança, rode `python3 -m http.server` dentro dela e abra `http://localhost:8000`. O `jogar.html` é uma cópia pronta deste código num arquivo só: ele não muda junto.

## Créditos
- 3D: [three.js](https://github.com/mrdoob/three.js). Física das peças soltas: [Rapier](https://github.com/dimforge/rapier.js).
- Som do motor e da batida: [Starter-Kit-Racing](https://github.com/mrdoob/Starter-Kit-Racing), do mrdoob e do Kenney.
- Base do traço a lápis: [pencil-lines](https://github.com/mayacoda/pencil-lines) e [R3FSketchMaterial](https://github.com/abhishekmill/R3FSketchMaterial).
- Parte dos números de direção, dano e queda: [backroad-rally](https://github.com/jason-c-dev/backroad-rally).

As licenças dessas peças estão em [`LICENCAS.md`](LICENCAS.md). O resto do código ainda não tem licença escolhida.
