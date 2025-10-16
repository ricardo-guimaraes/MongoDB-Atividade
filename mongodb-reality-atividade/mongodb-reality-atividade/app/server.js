const express = require('express');
const path = require('path');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const MONGO_URI = "mongodb://127.0.0.1:27017";
const DB_NAME = "reality";
let db;

async function start() {
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  db = client.db(DB_NAME);
  app.listen(3000, () => console.log("API no ar em http://localhost:3000"));
}
start();

// 1) reality, participante e prêmios recebidos
app.get('/premios', async (req, res) => {
  const cur = db.collection('reality_show').aggregate([
    { $unwind: "$participantes" },
    {
      $lookup: {
        from: "premio",
        let: { pr_list: "$participantes.premios_recebidos" },
        pipeline: [
          {
            $match: {
              $expr: {
                $in: ["$_id", { $map: { input: "$$pr_list", as: "p", in: "$$p.premio_id" } }]
              }
            }
          }
        ],
        as: "premios_info"
      }
    },
    { $project: { _id: 0, reality: "$nome", participante: "$participantes.nome", premios: "$premios_info.nome" } }
  ]);
  res.json(await cur.toArray());
});

// 2) mais novo e mais velho por reality
app.get('/idade/:nome', async (req, res) => {
  const nome = req.params.nome;
  const cur = db.collection('reality_show').aggregate([
    { $match: { nome } },
    { $unwind: "$participantes" },
    { $group: { _id: "$nome", mais_novo: { $min: "$participantes.idade" }, mais_velho: { $max: "$participantes.idade" } } },
    { $project: { _id: 0, reality: "$_id", mais_novo: 1, mais_velho: 1 } }
  ]);
  res.json((await cur.toArray())[0] || {});
});

// 3) emissora e reality onde alguém ganhou prêmio >= valor
app.get('/maior/:valor', async (req, res) => {
  const valor = Number(req.params.valor);
  const cur = db.collection('reality_show').aggregate([
    { $unwind: "$participantes" },
    { $unwind: "$participantes.premios_recebidos" },
    { $match: { "participantes.premios_recebidos.valor": { $gte: valor } } },
    { $project: { _id: 0, emissora: "$emissora.nome", reality: "$nome" } },
    { $group: { _id: { emissora: "$emissora", reality: "$reality" } } },
    { $project: { _id: 0, emissora: "$_id.emissora", reality: "$_id.reality" } }
  ]);
  res.json(await cur.toArray());
});

// 4) total de prêmios por reality
app.get('/total', async (req, res) => {
  const cur = db.collection('reality_show').aggregate([
    { $unwind: "$participantes" },
    { $project: { nome: 1, qtd: { $size: "$participantes.premios_recebidos" } } },
    { $group: { _id: "$nome", total_premios: { $sum: "$qtd" } } },
    { $project: { _id: 0, reality: "$_id", total_premios: 1 } }
  ]);
  res.json(await cur.toArray());
});

// 5) soma de audiência por emissora
app.get('/audiencia', async (req, res) => {
  const cur = db.collection('reality_show').aggregate([
    { $group: { _id: "$emissora.nome", total_pontos: { $sum: "$emissora.audiencia_pontos" } } },
    { $project: { _id: 0, emissora: "$_id", total_pontos: 1 } }
  ]);
  res.json(await cur.toArray());
});

// Votação mínima
app.post('/voto', async (req, res) => {
  const { reality_id, participante_id } = req.body;
  await db.collection('voto').updateOne(
    { reality_id: new ObjectId(reality_id), participante_id: new ObjectId(participante_id) },
    { $inc: { qtde: 1 } },
    { upsert: true }
  );
  res.json({ ok: true });
});

app.get('/votos/:reality_id', async (req, res) => {
  const realityId = new ObjectId(req.params.reality_id);
  const cur = db.collection('voto').aggregate([
    { $match: { reality_id: realityId } },
    { $project: { _id: 0, participante_id: 1, qtde: 1 } }
  ]);
  res.json(await cur.toArray());
});

// --- LISTAR REALITIES (id + nome) ---
app.get('/realities', async (req, res) => {
  const realities = await db.collection('reality_show')
    .find({}, { projection: { nome: 1 } })
    .toArray();
  // normaliza o formato para {_id, nome}
  res.json(realities.map(r => ({ _id: r._id, nome: r.nome })));
});

// --- LISTAR PARTICIPANTES DE UM REALITY ---
app.get('/realities/:id/participants', async (req, res) => {
  const id = req.params.id;
  const r = await db.collection('reality_show').findOne(
    { _id: new ObjectId(id) },
    { projection: { participantes: 1 } }
  );
  if (!r) return res.status(404).json({ error: 'Reality não encontrado' });

  // devolve apenas {_id, nome} dos participantes
  res.json(r.participantes.map(p => ({ _id: p._id, nome: p.nome })));
});

