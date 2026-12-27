// Mascote: passarinho azul 3D (PNG sem fundo, img/passaro.webp).
// Humores: idle, listen, sing, sad, happy — o movimento (inclinar, cantar, pular) é feito por CSS em cima da imagem.
// (O nome catSVG ficou da primeira mascote, o gato siamês; as imagens do gato continuam em img/.)
function catSVG() {
  return `<img class="cat-sit" src="img/passaro.webp" alt="" draggable="false">` +
         `<img class="cat-happy" src="img/passaro.webp" alt="" draggable="false">`;
}
