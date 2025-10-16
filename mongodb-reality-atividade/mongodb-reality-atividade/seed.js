use('reality');

// 50 prêmios (simples)
db.premio.deleteMany({});
const premios = [];
for (let i = 1; i <= 50; i++) {
  premios.push({ nome: `Premio ${i}`, valor: 1000 * i });
}
db.premio.insertMany(premios);

// 3 realities × 10 participantes
db.reality_show.deleteMany({});
function makeParticipantes(prefixo) {
  const arr = [];
  for (let i = 1; i <= 10; i++) {
    arr.push({
      _id: new ObjectId(),
      nome: `${prefixo} Participante ${i}`,
      idade: 18 + i,
      premios_recebidos: []
    });
  }
  return arr;
}

db.reality_show.insertMany([
  {
    nome: "Casa do Desafio",
    emissora: { nome: "Canal X", audiencia_pontos: 12.5 },
    participantes: makeParticipantes("Casa")
  },
  {
    nome: "Ilhados",
    emissora: { nome: "Rede Y", audiencia_pontos: 9.2 },
    participantes: makeParticipantes("Ilha")
  },
  {
    nome: "Confinados",
    emissora: { nome: "TV Z", audiencia_pontos: 14.1 },
    participantes: makeParticipantes("Conf")
  }
]);

// Dar alguns prêmios só pra viabilizar as consultas do exercício
const p = db.premio.find().limit(5).toArray();
db.reality_show.updateOne(
  { nome: "Casa do Desafio", "participantes.nome": "Casa Participante 1" },
  { $push: { "participantes.$.premios_recebidos": { premio_id: p[0]._id, valor: p[0].valor } } }
);
db.reality_show.updateOne(
  { nome: "Casa do Desafio", "participantes.nome": "Casa Participante 1" },
  { $push: { "participantes.$.premios_recebidos": { premio_id: p[1]._id, valor: p[1].valor } } }
);
db.reality_show.updateOne(
  { nome: "Confinados", "participantes.nome": "Conf Participante 2" },
  { $push: { "participantes.$.premios_recebidos": { premio_id: p[4]._id, valor: p[4].valor } } }
);
