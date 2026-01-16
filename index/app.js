import express from "express";
import axios from "axios";

const app = express();

// CORS - DEVE VIR ANTES DE TUDO
app.use((req, res, next) => {
  // Headers CORS
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization, ngrok-skip-browser-warning, X-Requested-With");
  res.header("Access-Control-Max-Age", "3600");
  
  // Responder imediatamente para requisições OPTIONS (preflight)
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  
  next();
});

// Aceitar JSON
app.use(express.json({ limit: "25mb" }));

// --------- ROTA EXISTENTE: DOWNLOAD DO BITRIX ----------
app.post("/bitrix-download", async (req, res) => {
  // Garantir headers CORS na resposta
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, ngrok-skip-browser-warning");
  
  const { url, filename } = req.body || {};
  if (!url) {
    return res.status(400).json({ error: "url obrigatória" });
  }

  try {
    const response = await axios.get(url, { responseType: "arraybuffer" });
    const base64 = Buffer.from(response.data, "binary").toString("base64");

    return res.json({
      base64,
      filename: filename || "documento.docx",
    });
  } catch (err) {
    return res.status(500).json({ error: "erro ao baixar do Bitrix: " + err.message });
  }
});

// Utilidades
function sanitizeCNPJ(c) {
  return (c || "").replace(/\D/g, "");
}

// --------- ROTA: CONSULTA CNPJ VIA HUB DO DESENVOLVEDOR ----------
app.post("/cnpj-lookup", async (req, res) => {
  // Garantir headers CORS na resposta
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, ngrok-skip-browser-warning");
  
  try {
    const { cnpj } = req.body || {};
    const clean = sanitizeCNPJ(cnpj);

    if (!clean || clean.length !== 14) {
      return res.status(400).json({ error: "CNPJ inválido" });
    }

    console.log("🔎 Consultando CNPJ via Hub do Desenvolvedor:", clean);

    const token ="195692290QTYboVtpaN353316496";
    // Adicionar parâmetro ie=1 para obter Inscrição Estadual em tempo real
    const apiUrl = `http://ws.hubdodesenvolvedor.com.br/v2/cnpj/?cnpj=${clean}&token=${token}&ie=1`;
    
    // Log completo da URL que está sendo consultada
    console.log("═══════════════════════════════════════════════════════");
    console.log("🌐 [HUB API] URL COMPLETA DA CONSULTA:");
    console.log("   URL COMPLETA:", apiUrl);
    console.log("   Token usado:", token);
    console.log("   Token (primeiros 10 chars):", token.substring(0, 10) + "...");
    console.log("   Token (últimos 10 chars):", "..." + token.substring(token.length - 10));
    console.log("   CNPJ consultado:", clean);
    console.log("   Base URL: http://ws.hubdodesenvolvedor.com.br/v2/cnpj/");
    console.log("═══════════════════════════════════════════════════════");
    
    try {
      const resp = await axios.get(apiUrl);

      const apiData = resp.data;

      console.log("📥 [HUB API] Resposta recebida - Status HTTP:", resp.status);
      console.log("📥 [HUB API] Dados da resposta:", JSON.stringify(apiData, null, 2));
      
      // Verificar se há erro na resposta ANTES de processar
      if (apiData && apiData.message) {
        console.log("⚠️ [HUB API] Mensagem da API:", apiData.message);
      }
      if (apiData && apiData.return) {
        console.log("⚠️ [HUB API] Status retornado:", apiData.return);
        if (apiData.return === "NOK") {
          console.error("❌ [HUB API] API retornou NOK - Verifique o token e saldo!");
          console.error("❌ [HUB API] Mensagem:", apiData.message || "Sem mensagem");
          return res.status(400).json({
            error: apiData.message || "Erro na API do Hub",
            details: apiData
          });
        }
      }
      
      // Verificar se a API retornou sucesso
      if (!apiData.status || apiData.return !== "OK" || !apiData.result) {
        console.error("❌ [HUB API] Resposta inválida ou sem dados");
        return res.status(400).json({
          error: "CNPJ não encontrado ou erro na API",
          details: apiData
        });
      }
      
      // Continuar processamento normal
      const d = apiData.result;

      // Debug: log do que a API retornou (especialmente IE)
      console.log("📋 Dados brutos da API:", JSON.stringify(d, null, 2));
    
      // A IE vem em inscricoes_estaduais quando o parâmetro ie=1 é usado
      // IMPORTANTE: inscricoes_estaduais está dentro de result (d), não em apiData
      const inscricoesEstaduais = d.inscricoes_estaduais || {};
      const ieUfOrigem = inscricoesEstaduais.ie_uf_origem || null;
      const outrasIEs = inscricoesEstaduais.outras_ies || [];
      
      console.log("🔍 IE encontrada na API:", {
        inscricoes_estaduais: inscricoesEstaduais,
        ie_uf_origem: ieUfOrigem,
        outras_ies: outrasIEs,
        total_outras_ies: outrasIEs.length
      });

      // Mapear campos da API do Hub do Desenvolvedor para o formato esperado
      // A API pode retornar campos com nomes diferentes, então vamos tentar várias variações
      const result = {
      cnpj: d.numero_de_inscricao || d.cnpj || clean,
      razao_social: d.nome || d.razao_social || d.razao || '',
      nome_fantasia: d.fantasia || d.nome_fantasia || '',
      abertura: d.abertura || d.data_abertura || '',
      natureza_juridica: d.natureza_juridica || '',
      situacao: d.situacao || d.situacao_cadastral || '',
      capital_social: d.capital_social || '',

      // Endereço - tentar diferentes variações de nomes de campos
      cep: ((d.cep || d.CEP || '') + '').replace(/\D/g, ""),
      logradouro: d.logradouro || d.endereco || d.rua || '',
      numero: d.numero || d.num || '',
      complemento: d.complemento || '',
      bairro: d.bairro || '',
      municipio: d.municipio || d.cidade || '',
      uf: (d.uf || d.UF || '').toUpperCase(),

      // Telefones - pode vir em diferentes formatos
      telefone1: d.telefone || d.telefone1 || d.ddd_telefone_1 || '',
      telefone2: d.telefone2 || d.ddd_telefone_2 || '',
      email: d.email || d.mail || '',

      // IE da API do Hub do Desenvolvedor
      // A IE pode vir em inscricoes_estaduais.ie_uf_origem ou em outras_ies[]
      // IMPORTANTE: inscricoes_estaduais está dentro de result (d), não em apiData
      ie: (() => {
        const inscricoesEstaduais = d.inscricoes_estaduais || {};
        let ieValue = null;
        
        // 1. Tentar primeiro ie_uf_origem (IE principal)
        if (inscricoesEstaduais.ie_uf_origem && String(inscricoesEstaduais.ie_uf_origem).trim() !== '') {
          ieValue = inscricoesEstaduais.ie_uf_origem;
          console.log("✅ IE encontrada em ie_uf_origem:", ieValue);
        }
        
        // 2. Se não encontrou, buscar em outras_ies (preferir ativado: "1", senão a primeira disponível)
        if (!ieValue && inscricoesEstaduais.outras_ies && Array.isArray(inscricoesEstaduais.outras_ies) && inscricoesEstaduais.outras_ies.length > 0) {
          console.log("🔍 Buscando IE em outras_ies, total:", inscricoesEstaduais.outras_ies.length);
          
          // Primeiro tentar encontrar uma IE ativada
          const ieAtivada = inscricoesEstaduais.outras_ies.find(ie => ie.ativado === "1" || ie.ativado === 1);
          if (ieAtivada && ieAtivada.numero && String(ieAtivada.numero).trim() !== '') {
            ieValue = ieAtivada.numero;
            console.log("✅ IE encontrada em outras_ies (ativada):", ieValue);
          } else {
            // Se não encontrou ativada, pegar a primeira disponível
            const primeiraIE = inscricoesEstaduais.outras_ies[0];
            if (primeiraIE && primeiraIE.numero && String(primeiraIE.numero).trim() !== '') {
              ieValue = primeiraIE.numero;
              console.log("✅ IE encontrada em outras_ies (primeira disponível):", ieValue);
            }
          }
        }
        
        // 3. Fallback: tentar campos diretos no result (caso a API retorne de outra forma)
        if (!ieValue) {
          ieValue = d.inscricao_estadual || d.ie || d.IE || null;
          if (ieValue) {
            console.log("✅ IE encontrada em campos diretos do result:", ieValue);
          }
        }
        
        const ieString = (ieValue && String(ieValue).trim()) || '';
        if (ieString.length === 0) {
          console.log("⚠️ Nenhuma IE encontrada na API");
        }
        return ieString.length > 0 ? ieString : null;
      })(),
      // Se não tiver IE (null ou vazio), é isento
      isento_icms: (() => {
        const inscricoesEstaduais = d.inscricoes_estaduais || {};
        let ieValue = null;
        
        // 1. Tentar primeiro ie_uf_origem (IE principal)
        if (inscricoesEstaduais.ie_uf_origem && String(inscricoesEstaduais.ie_uf_origem).trim() !== '') {
          ieValue = inscricoesEstaduais.ie_uf_origem;
        }
        
        // 2. Se não encontrou, buscar em outras_ies (preferir ativado: "1", senão a primeira disponível)
        if (!ieValue && inscricoesEstaduais.outras_ies && Array.isArray(inscricoesEstaduais.outras_ies) && inscricoesEstaduais.outras_ies.length > 0) {
          // Primeiro tentar encontrar uma IE ativada
          const ieAtivada = inscricoesEstaduais.outras_ies.find(ie => ie.ativado === "1" || ie.ativado === 1);
          if (ieAtivada && ieAtivada.numero && String(ieAtivada.numero).trim() !== '') {
            ieValue = ieAtivada.numero;
          } else {
            // Se não encontrou ativada, pegar a primeira disponível
            const primeiraIE = inscricoesEstaduais.outras_ies[0];
            if (primeiraIE && primeiraIE.numero && String(primeiraIE.numero).trim() !== '') {
              ieValue = primeiraIE.numero;
            }
          }
        }
        
        // 3. Fallback: tentar campos diretos no result
        if (!ieValue) {
          ieValue = d.inscricao_estadual || d.ie || d.IE || null;
        }
        
        const ieString = (ieValue && String(ieValue).trim()) || '';
        return ieString.length === 0;
      })(),

        bruto: d, // opcional (bom para debug)
      };

      // Debug: log do resultado final
      console.log("✅ Resultado final processado:", {
        cnpj: result.cnpj,
        ie: result.ie,
        isento_icms: result.isento_icms
      });

      return res.json(result);
    } catch (error) {
      console.error("═══════════════════════════════════════════════════════");
      console.error("❌ [HUB API] ERRO AO FAZER REQUISIÇÃO:");
      console.error("   Mensagem:", error.message);
      console.error("   URL tentada:", apiUrl);
      if (error.response) {
        console.error("   Status HTTP:", error.response.status);
        console.error("   Dados do erro:", JSON.stringify(error.response.data, null, 2));
      }
      console.error("═══════════════════════════════════════════════════════");
      
      if (error.response) {
        return res.status(error.response.status || 500).json({
          error: "Erro na API do Hub do Desenvolvedor",
          message: error.message,
          details: error.response.data,
        });
      }

      return res.status(500).json({ 
        error: "Erro interno ao consultar CNPJ",
        message: error.message
      });
    }
  } catch (err) {
    console.error("❌ Erro geral na rota CNPJ:", err.message);
    return res.status(500).json({ 
      error: "Erro interno ao processar requisição",
      message: err.message
    });
  }
});

// --------- INICIAR SERVIDOR ----------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("🚀 Backend rodando na porta", PORT);
});
