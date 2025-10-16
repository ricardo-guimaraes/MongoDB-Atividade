use('reality');

db.createCollection("reality_show", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["nome", "emissora", "participantes"],
      properties: {
        nome: { bsonType: "string" },
        emissora: {
          bsonType: "object",
          required: ["nome", "audiencia_pontos"],
          properties: {
            nome: { bsonType: "string" },
            audiencia_pontos: { bsonType: ["double","int","long","decimal"] }
          }
        },
        participantes: {
          bsonType: "array",
          items: {
            bsonType: "object",
            required: ["nome", "idade", "premios_recebidos"],
            properties: {
              _id: { bsonType: "objectId" },
              nome: { bsonType: "string" },
              idade: { bsonType: ["int","long"] },
              premios_recebidos: {
                bsonType: "array",
                items: {
                  bsonType: "object",
                  required: ["premio_id", "valor"],
                  properties: {
                    premio_id: { bsonType: "objectId" },
                    valor: { bsonType: ["double","int","long","decimal"] }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
});

db.createCollection("premio", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["nome", "valor"],
      properties: {
        nome: { bsonType: "string" },
        valor: { bsonType: ["double","int","long","decimal"] }
      }
    }
  }
});

db.createCollection("voto", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["reality_id", "participante_id", "qtde"],
      properties: {
        reality_id: { bsonType: "objectId" },
        participante_id: { bsonType: "objectId" },
        qtde: { bsonType: ["int","long"] }
      }
    }
  }
});
