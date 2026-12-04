// Mascote: gato siamês 3D (PNG sem fundo).
// Humores: idle, listen, sing, sad → gato sentado; happy → gato comemorando.
// O movimento (inclinar, cantar, pular) é feito por CSS em cima da imagem.
function catSVG() {
  return `<img class="cat-sit" src="img/gato-sentado.png" alt="" draggable="false">` +
         `<img class="cat-happy" src="img/gato-feliz.png" alt="" draggable="false">`;
}
