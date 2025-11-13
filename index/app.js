import express from "express";
import axios from "axios";

const app = express();

// 1) aceitar JSON
app.use(express.json({ limit: "25mb" }));

// 2) habilitar CORS pra qualquer origem (pode afinar depois)
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*"); // ou o domínio do seu Bitrix
  res.header("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

// 3) rota que o front chama
app.post("/bitrix-download", async (req, res) => {
  const { url, filename } = req.body || {};
  if (!url) {
    return res.status(400).json({ error: "url obrigatória" });
  }

  console.log("📥 Baixando do Bitrix:", url);

  try {
    const response = await axios.get(url, {
      responseType: "arraybuffer",
    });

    const base64 = Buffer.from(response.data, "binary").toString("base64");

    console.log("✅ Download ok, devolvendo base64");
    return res.json({
      base64,
      filename: filename || "documento.docx",
    });
  } catch (err) {
    console.error("❌ Erro ao baixar do Bitrix:", err.message);
    return res
      .status(500)
      .json({ error: "erro ao baixar do Bitrix: " + err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("🚀 Proxy Bitrix rodando na porta", PORT);
});
