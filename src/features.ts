// Funcionalidades que se podem ligar (true) ou desligar (false) sem mexer no resto do jogo.
// Desligar só esconde: o que já estiver gravado nos jogos fica guardado e volta quando se ligar outra vez.
export const FEATURES = {
  bandeiras: true,   // plantar bandeiras e viajar depressa até elas
  animais: true,     // manadas de animais pelo mapa
  aviao: true,       // fazer um avião e voar pelo mundo
  barco: true,       // fazer um barco rápido, em vez da jangada
  foguetao: true,    // fazer um foguetão e dar a volta à Lua
  foto: true,        // pôr no boneco a cara de uma foto
  carrocas: true,    // domar animais e fazer uma carroça (só com os animais ligados)
  cercas: true,      // a habilidade de pecuária e as cercas que dão comida (só com as carroças ligadas)
  montar: true,      // montar o cavalo e um T-Rex do bando (só com as carroças ligadas)
  futebol: true,     // a habilidade de futebol, com a bola
  feijao: true,      // o pé de feijão da Dinamarca e o castelo dos gigantes (só com as carroças ligadas, para haver vacas domadas)
};
