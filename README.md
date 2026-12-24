# Derrapapel

**Uma corrida desenhada a lápis, que cabe numa página do navegador.**

Derrapa + papel. São 3 voltas contra 3 rivais, em 3 lugares e 2 visuais. O que está na beira da pista voa, e o carro perde asa e roda.

![O menu nos 2 visuais: lápis e brinquedo](fotos/menu.jpg)

| Praia, a lápis | Serra, de brinquedo |
|---|---|
| ![Praia, a lápis](fotos/praia-lapis.jpg) | ![Serra, de brinquedo](fotos/serra-brinquedo.jpg) |

As imagens são do jogo rodando, sem retoque.

## Como jogar
Baixe o [`jogar.html`](jogar.html) e abra com 2 cliques. Precisa de teclado e de internet; testado só no Chrome, no Mac.

| Tecla | O que faz |
|---|---|
| Enter | Começa a corrida |
| Setas ou WASD | Dirigem (no menu, as setas escolhem o lugar e o visual) |
| R | Conserta o carro e recomeça |
| M | Liga e desliga o som |
| Esc | Volta ao menu |

Batida forte arranca asa e roda, e o carro passa a puxar para um lado.

## Como mexer
Sem instalar nada: na pasta do jogo, rode `python3 -m http.server` e abra `http://localhost:8000`. Os números ficam em `numeros.js`, os lugares em `mapas.js` e os visuais em `skins.js`. O `jogar.html` é este mesmo código num arquivo só.

## Do que é feito
- 3D: [three.js](https://github.com/mrdoob/three.js). Coisas que voam: [Rapier](https://github.com/dimforge/rapier.js).
- Som do motor e da batida: [Starter-Kit-Racing](https://github.com/mrdoob/Starter-Kit-Racing), do mrdoob e do Kenney.
- Base do traço a lápis: [pencil-lines](https://github.com/mayacoda/pencil-lines) e [R3FSketchMaterial](https://github.com/abhishekmill/R3FSketchMaterial).
- Parte dos números de direção, dano e queda: [backroad-rally](https://github.com/jason-c-dev/backroad-rally).

Os avisos de licença estão em [`LICENCAS.md`](LICENCAS.md).
