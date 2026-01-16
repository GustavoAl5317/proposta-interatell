/* ============================================================
   docs.js (arquivo único - versão limpa)
   ============================================================ */

/* ------------------------------
   Config
------------------------------ */
const DEBUG = false; // true para ver logs extras

function dlog(...args) {
  if (DEBUG) console.log(...args);
}

/* ------------------------------
   Helpers
------------------------------ */
function esc(s) {
  const v = String(s ?? '');
  return v
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function bx24Promise(method, params) {
  return new Promise((resolve, reject) => {
    BX24.callMethod(method, params, (res) => {
      if (res.error()) reject(res.error());
      else resolve(res.data());
    });
  });
}

function extractUserId(raw) {
  if (!raw) return null;

  if (typeof raw === "number") return raw > 0 ? raw : null;

  if (typeof raw === "string") {
    const n = Number(raw);
    return !isNaN(n) && n > 0 ? n : null;
  }

  if (Array.isArray(raw)) return extractUserId(raw[0]);

  if (typeof raw === "object") {
    if ("ID" in raw) return extractUserId(raw.ID);
    if ("VALUE" in raw) return extractUserId(raw.VALUE);
    if ("value" in raw) return extractUserId(raw.value);
  }

  return null;
}

/* ============================================================
   LISTA: salvarItensNaLista
   ============================================================ */
function salvarItensNaLista(dealId, quoteId) {
  // Garantir que LIST_ID está definido
  const LIST_ID_TO_USE = typeof LIST_ID !== 'undefined' ? LIST_ID : (window.LIST_ID || 55);
  
  console.log("═══════════════════════════════════════════════════════");
  console.log("[Lista] Iniciando salvamento na Lista 55");
  console.log("[Lista] LIST_ID usado:", LIST_ID_TO_USE);
  console.log("[Lista] Deal ID:", dealId);
  console.log("[Lista] Quote ID:", quoteId);
  console.log("═══════════════════════════════════════════════════════");
  
  const appState = window.AppState || {};
  const clientOpts = window.CLIENT_OPTIONS || CLIENT_OPTIONS || {};
  const selectedProducts =
    appState.SELECTED_PRODUCTS || window.SELECTED_PRODUCTS || SELECTED_PRODUCTS || {};
  const selectedServices =
    appState.SELECTED_SERVICES_CATALOG ||
    window.SELECTED_SERVICES_CATALOG ||
    SELECTED_SERVICES_CATALOG ||
    {};
  const manualServices =
    appState.MANUAL_SERVICES || window.MANUAL_SERVICES || MANUAL_SERVICES || [];

  const totalItems =
    Object.keys(selectedProducts).length +
    Object.keys(selectedServices).length +
    manualServices.length;

  console.log("[Lista] Total de itens para salvar:", totalItems);
  console.log("[Lista] Produtos:", Object.keys(selectedProducts).length);
  console.log("[Lista] Serviços:", Object.keys(selectedServices).length);
  console.log("[Lista] Serviços manuais:", manualServices.length);

  if (!totalItems) {
    console.warn("[Lista] ⚠️ Nenhum item para salvar.");
    return;
  }

  const F = window.LIST_FIELD_CODES || LIST_FIELD_CODES || {};
  console.log("[Lista] Campos mapeados disponíveis:", Object.keys(F).length);

  const NEGOCIO = F["NEGOCIO"];
  const PRODUTO = F["PRODUTO"];
  const VALOR_CUSTO = F["VALOR_CUSTO"];
  const VALOR_VENDA = F["VALOR_VENDA"];
  const QTD = F["QTD"];
  const MARGEM = F["MARGEM"];
  const QUOTE_FIELD = F["QUOTE"];
  const NEGOCIO_ID = F["NEGOCIO_ID"];
  const NOME_PRODUTO = F["NOME_PRODUTO"];
  const MOEDA = F["MOEDA"];
  const GRUPO = F["GRUPO"];
  const UF_FAT = F["UF_FATURAMENTO"];
  const ISENTO = F["ISENTO_ICMS"];
  const TIPO = F["TIPO_ITEM"];

  // Fornecedor
  const fornecedorData = window.FORNECEDOR_DATA || null;
  const FORNECEDOR_CNPJ = F["FORNECEDOR_CNPJ"];
  const FORNECEDOR_RAZAO = F["FORNECEDOR_RAZAO_SOCIAL"];
  const FORNECEDOR_FANTASIA = F["FORNECEDOR_NOME_FANTASIA"];
  const FORNECEDOR_IE = F["FORNECEDOR_IE"];
  const FORNECEDOR_ENDERECO = F["FORNECEDOR_ENDERECO"];
  const FORNECEDOR_CIDADE = F["FORNECEDOR_CIDADE"];
  const FORNECEDOR_UF = F["FORNECEDOR_UF"];
  const FORNECEDOR_CEP = F["FORNECEDOR_CEP"];
  const FORNECEDOR_TELEFONE = F["FORNECEDOR_TELEFONE"];
  const FORNECEDOR_EMAIL = F["FORNECEDOR_EMAIL"];

  let savedCount = 0;
  let errorCount = 0;

  function finalizeIfDone() {
    if (savedCount + errorCount === totalItems) {
      console.log("[Lista] Concluído:", {
        total: totalItems,
        salvos: savedCount,
        erros: errorCount,
      });
    }
  }

  function buildFornecedorFields(fields) {
    if (!fornecedorData) return;

    if (FORNECEDOR_CNPJ) fields[FORNECEDOR_CNPJ] = fornecedorData.cnpj || "";
    if (FORNECEDOR_RAZAO) fields[FORNECEDOR_RAZAO] = fornecedorData.razao_social || "";
    if (FORNECEDOR_FANTASIA) fields[FORNECEDOR_FANTASIA] = fornecedorData.nome_fantasia || "";
    if (FORNECEDOR_IE) fields[FORNECEDOR_IE] = fornecedorData.ie || "";

    const enderecoParts = [];
    if (fornecedorData.logradouro) enderecoParts.push(fornecedorData.logradouro);
    if (fornecedorData.numero) enderecoParts.push("nº " + fornecedorData.numero);
    if (fornecedorData.complemento) enderecoParts.push(fornecedorData.complemento);
    if (fornecedorData.bairro) enderecoParts.push(fornecedorData.bairro);
    const enderecoCompleto = enderecoParts.join(", ");

    if (FORNECEDOR_ENDERECO) fields[FORNECEDOR_ENDERECO] = enderecoCompleto;
    if (FORNECEDOR_CIDADE) fields[FORNECEDOR_CIDADE] = fornecedorData.municipio || "";
    if (FORNECEDOR_UF) fields[FORNECEDOR_UF] = fornecedorData.uf || "";
    if (FORNECEDOR_CEP) fields[FORNECEDOR_CEP] = fornecedorData.cep || "";
    if (FORNECEDOR_TELEFONE)
      fields[FORNECEDOR_TELEFONE] =
        fornecedorData.telefone1 || fornecedorData.telefone2 || "";
    if (FORNECEDOR_EMAIL) fields[FORNECEDOR_EMAIL] = fornecedorData.email || "";
  }

  function addLine(p) {
    const custo = Number(p?.COST) || 0;
    const venda = Number(p?.SALE || p?.PRICE) || 0;
    const qtd = Number(p?.QUANTITY) || 1;
    const margem = Number(p?.MARGEM || p?.MARGIN) || 0;
    const moeda = p?.CURRENCY_ID || "BRL";
    const grupo = p?.GROUP || "";

    const fields = { NAME: `Negócio #${dealId} - ${(p?.NAME || "")}` };

    if (NEGOCIO) fields[NEGOCIO] = Number(dealId);
    
    // NEGOCIO_ID - sempre salvar, usar fallback se não mapeado
    if (NEGOCIO_ID) {
      fields[NEGOCIO_ID] = String(dealId);
    } else {
      fields["NEGOCIO_ID"] = String(dealId); // Fallback: usar nome direto
    }
    
    if (QUOTE_FIELD) fields[QUOTE_FIELD] = Number(quoteId) || 0;
    if (PRODUTO && p?.ID) fields[PRODUTO] = Number(p.ID) || 0;

    if (VALOR_CUSTO) fields[VALOR_CUSTO] = custo;
    if (VALOR_VENDA) fields[VALOR_VENDA] = venda;
    if (QTD) fields[QTD] = qtd;
    if (MARGEM) fields[MARGEM] = margem;

    // NOME_PRODUTO - sempre salvar, usar fallback se não mapeado
    if (NOME_PRODUTO) {
      fields[NOME_PRODUTO] = p?.NAME || "";
    } else {
      fields["NOME_PRODUTO"] = p?.NAME || ""; // Fallback: usar nome direto
    }
    
    if (MOEDA) fields[MOEDA] = moeda;
    if (GRUPO) fields[GRUPO] = grupo;

    if (UF_FAT) fields[UF_FAT] = clientOpts.faturamentoUF || "SP";
    if (ISENTO) fields[ISENTO] = clientOpts.isentoICMS ? "Y" : "N";

    // compatibilidade: sempre 'PRODUTO'
    if (TIPO) fields[TIPO] = "PRODUTO";

    // Incluir dados completos da proposta em cada linha de produto
    const PAGAMENTO = F["PAGAMENTO"] || F["FORMA_PAGAMENTO"];
    const OBJETIVO = F["OBJETIVO"] || F["OBJETIVO_PROPOSTA"];
    const PRAZO_ENTREGA = F["PRAZO_ENTREGA"] || F["PRAZO_DE_ENTREGA"];
    const CNPJ_FATURAMENTO = F["CNPJ_FATURAMENTO"];
    const CNPJ_ENTREGA = F["CNPJ_ENTREGA"];
    
    if (clientOpts.proposalPagamento && PAGAMENTO) {
      fields[PAGAMENTO] = String(clientOpts.proposalPagamento).trim();
    }
    
    if (clientOpts.proposalObjective && OBJETIVO) {
      fields[OBJETIVO] = String(clientOpts.proposalObjective).trim();
    }
    
    // Validar prazo antes de salvar - BLOQUEAR valor 500
    if (clientOpts.proposalPrazoEntrega !== undefined && clientOpts.proposalPrazoEntrega !== null && clientOpts.proposalPrazoEntrega !== '') {
      const prazo = Number(clientOpts.proposalPrazoEntrega);
      if (!isNaN(prazo) && prazo > 0 && prazo < 1000 && prazo !== 500) {
        if (PRAZO_ENTREGA) {
          fields[PRAZO_ENTREGA] = prazo;
        }
      }
    }
    
    // CNPJ Faturamento - sempre salvar se tiver valor, usar fallback se não mapeado
    if (clientOpts.proposalCnpjFaturamento) {
      const cnpjValue = String(clientOpts.proposalCnpjFaturamento).trim();
      if (cnpjValue && cnpjValue !== '') {
        // Verificar se o campo mapeado não é um campo proibido
        const camposProibidosCheck = ['PREVIEW_TEXT', 'SORT', 'ACTIVE_FROM', 'ACTIVE_TO', 'DETAIL_TEXT', 'DETAIL_PICTURE', 'PREVIEW_PICTURE'];
        if (CNPJ_FATURAMENTO && !camposProibidosCheck.includes(CNPJ_FATURAMENTO)) {
          fields[CNPJ_FATURAMENTO] = cnpjValue;
          console.log("[Lista] ✅ CNPJ Faturamento será salvo:", cnpjValue, "no campo mapeado:", CNPJ_FATURAMENTO);
        } else {
          // Se o campo mapeado for proibido ou não existir, usar nome direto
          fields["CNPJ_FATURAMENTO"] = cnpjValue;
          console.warn("[Lista] ⚠️ Campo CNPJ_FATURAMENTO mapeado incorretamente (", CNPJ_FATURAMENTO, "), usando nome direto:", cnpjValue);
        }
      }
    } else {
      console.log("[Lista] ⚠️ CNPJ Faturamento não preenchido em CLIENT_OPTIONS");
    }
    
    // CNPJ Entrega
    if (clientOpts.proposalCnpjEntrega && CNPJ_ENTREGA) {
      fields[CNPJ_ENTREGA] = String(clientOpts.proposalCnpjEntrega).trim();
    }

    buildFornecedorFields(fields);

    // Limpar campos proibidos e garantir tipos corretos
    const camposProibidos = ['PREVIEW_TEXT', 'SORT', 'ACTIVE_FROM', 'ACTIVE_TO', 'DETAIL_TEXT', 'DETAIL_PICTURE', 'PREVIEW_PICTURE'];
    const cleanFields = {};
    
    // Garantir que NAME seja sempre string
    cleanFields.NAME = String(fields.NAME || `Negócio #${dealId} - ${(p?.NAME || "")}`);
    
    // Campos obrigatórios que devem ser sempre salvos (mesmo se vazios)
    // IMPORTANTE: Usar nomes diretos para garantir que sejam salvos
    const camposObrigatoriosNomes = ['NEGOCIO_ID', 'NOME_PRODUTO', 'CNPJ_FATURAMENTO'];
    
    // Copiar apenas campos válidos (não proibidos)
    Object.keys(fields).forEach(key => {
      // Verificar se é um campo proibido
      if (camposProibidos.includes(key)) {
        console.warn(`[Lista] ⚠️ Campo proibido removido: ${key}`);
        return;
      }
      
      // NAME já foi definido acima
      if (key === 'NAME') {
        return;
      }
      
      const value = fields[key];
      
      // Verificar se é um campo obrigatório (por nome direto)
      const isCampoObrigatorio = camposObrigatoriosNomes.includes(key);
      
      // Para campos obrigatórios, salvar mesmo se vazio (mas não null/undefined)
      if (isCampoObrigatorio) {
        if (value !== undefined && value !== null) {
          cleanFields[key] = value;
        }
      } else {
        // Para outros campos, manter apenas valores válidos (não vazios)
        if (value !== undefined && value !== null && value !== '') {
          cleanFields[key] = value;
        }
      }
    });
    
    // Garantir que campos obrigatórios estejam presentes (usar nomes diretos se não estiverem)
    if (!cleanFields["NEGOCIO_ID"] && fields["NEGOCIO_ID"]) {
      cleanFields["NEGOCIO_ID"] = fields["NEGOCIO_ID"];
    }
    if (!cleanFields["NOME_PRODUTO"] && fields["NOME_PRODUTO"]) {
      cleanFields["NOME_PRODUTO"] = fields["NOME_PRODUTO"];
    }
    if (!cleanFields["CNPJ_FATURAMENTO"] && fields["CNPJ_FATURAMENTO"]) {
      cleanFields["CNPJ_FATURAMENTO"] = fields["CNPJ_FATURAMENTO"];
    }
    
    // Log para debug dos campos obrigatórios
    console.log("[Lista] Campos obrigatórios verificados:", {
      NEGOCIO_ID: cleanFields["NEGOCIO_ID"] || "não encontrado",
      NOME_PRODUTO: cleanFields["NOME_PRODUTO"] || "não encontrado",
      CNPJ_FATURAMENTO: cleanFields["CNPJ_FATURAMENTO"] || "não encontrado",
      camposOriginais: {
        NEGOCIO_ID: fields["NEGOCIO_ID"],
        NOME_PRODUTO: fields["NOME_PRODUTO"],
        CNPJ_FATURAMENTO: fields["CNPJ_FATURAMENTO"]
      },
      camposMapeados: {
        NEGOCIO_ID: NEGOCIO_ID,
        NOME_PRODUTO: NOME_PRODUTO,
        CNPJ_FATURAMENTO: CNPJ_FATURAMENTO
      }
    });

    const uniqueCode = `deal_${dealId}_produto_${p?.ID || "manual"}_${Date.now()}_${Math.floor(
      Math.random() * 9999
    )}`;

    const addParams = {
      IBLOCK_TYPE_ID: "lists",
      IBLOCK_ID: LIST_ID_TO_USE, // Lista 55 - Lista de produtos/itens da proposta
      ELEMENT_CODE: uniqueCode,
      FIELDS: cleanFields, // Usar campos limpos
    };

    console.log("═══════════════════════════════════════════════════════");
    console.log("[Lista] Salvando produto na Lista 55 (ID:", LIST_ID_TO_USE, ")");
    console.log("[Lista] Campos originais:", Object.keys(fields).length, "campos");
    console.log("[Lista] Campos limpos:", Object.keys(cleanFields).length, "campos");
    console.log("[Lista] Parâmetros completos:", JSON.stringify(addParams, null, 2));
    console.log("[Lista] Dados do produto:", {
      produto: p?.NAME,
      produtoId: p?.ID,
      dealId: dealId,
      quoteId: quoteId,
      camposCompletos: {
        pagamento: clientOpts.proposalPagamento,
        objetivo: clientOpts.proposalObjective,
        prazoEntrega: clientOpts.proposalPrazoEntrega,
        cnpjFaturamento: clientOpts.proposalCnpjFaturamento,
        cnpjEntrega: clientOpts.proposalCnpjEntrega
      }
    });
    console.log("═══════════════════════════════════════════════════════");

    BX24.callMethod("lists.element.add", addParams, (res) => {
      if (res.error()) {
        errorCount++;
        console.error("═══════════════════════════════════════════════════════");
        console.error("[Lista] ❌ ERRO ao salvar produto:", p?.NAME || "(sem nome)");
        console.error("[Lista] Erro:", res.error());
        console.error("[Lista] LIST_ID usado:", LIST_ID_TO_USE);
        console.error("[Lista] Parâmetros enviados:", JSON.stringify(addParams, null, 2));
        console.error("═══════════════════════════════════════════════════════");
        if (typeof logBx24Error === "function") {
          logBx24Error("Salvar item na lista", res, {
            params: addParams,
            fields,
            item: p,
            dealId,
            quoteId,
          });
        }
        finalizeIfDone();
        return;
      }

      savedCount++;
      console.log("═══════════════════════════════════════════════════════");
      console.log("[Lista] ✅ Produto salvo com sucesso na Lista 55!");
      console.log("[Lista] Produto:", p?.NAME);
      console.log("[Lista] ID do elemento criado:", res.data());
      console.log("[Lista] LIST_ID usado:", LIST_ID_TO_USE);
      console.log("═══════════════════════════════════════════════════════");
      dlog("[Lista] Item salvo:", p?.NAME, "ID:", res.data());
      finalizeIfDone();
    });
  }

  Object.keys(selectedProducts).forEach((id) => addLine(selectedProducts[id]));
  Object.keys(selectedServices).forEach((id) => addLine(selectedServices[id]));
  manualServices.forEach((s) => addLine(s));
}

/* ============================================================
   SALVAR DADOS COMPLETOS DA PROPOSTA NA LISTA
   ============================================================ */
/**
 * Salva todos os dados da proposta em um registro único na lista
 * Isso permite que as versões carreguem todos os dados do sistema
 */
function salvarDadosCompletosPropostaNaLista(dealId, quoteId) {
  const clientOpts = window.CLIENT_OPTIONS || CLIENT_OPTIONS || {};
  const appState = window.AppState || {};
  const F = window.LIST_FIELD_CODES || LIST_FIELD_CODES || {};
  
  // Campos básicos
  const QUOTE_FIELD = F["QUOTE"] || F["QUOTE_ID"];
  const NEGOCIO = F["NEGOCIO"];
  const NEGOCIO_ID = F["NEGOCIO_ID"];
  
  // Campos de produtos (para salvar na mesma linha - OPÇÃO 2)
  const PRODUTO = F["PRODUTO"];
  const VALOR_CUSTO = F["VALOR_CUSTO"];
  const VALOR_VENDA = F["VALOR_VENDA"];
  const QTD = F["QTD"];
  const MARGEM = F["MARGEM"];
  const NOME_PRODUTO = F["NOME_PRODUTO"];
  const MOEDA = F["MOEDA"];
  const GRUPO = F["GRUPO"];
  
  // Campos de dados da proposta (precisam ser criados na lista)
  const PAGAMENTO = F["PAGAMENTO"] || F["FORMA_PAGAMENTO"];
  const OBJETIVO = F["OBJETIVO"] || F["OBJETIVO_PROPOSTA"];
  const PRAZO_ENTREGA = F["PRAZO_ENTREGA"] || F["PRAZO_DE_ENTREGA"];
  const CNPJ_FATURAMENTO = F["CNPJ_FATURAMENTO"];
  const CNPJ_ENTREGA = F["CNPJ_ENTREGA"];
  const UF_FATURAMENTO = F["UF_FATURAMENTO"] || F["UF_FAT"];
  const ISENTO_ICMS = F["ISENTO_ICMS"] || F["ISENTO"];
  
  // Obter produtos selecionados (OPÇÃO 2: salvar tudo em uma linha)
  const selectedProducts = appState.SELECTED_PRODUCTS || window.SELECTED_PRODUCTS || SELECTED_PRODUCTS || {};
  const selectedServices = appState.SELECTED_SERVICES_CATALOG || window.SELECTED_SERVICES_CATALOG || SELECTED_SERVICES_CATALOG || {};
  const manualServices = appState.MANUAL_SERVICES || window.MANUAL_SERVICES || MANUAL_SERVICES || [];
  
  // Pegar o primeiro produto para incluir na mesma linha
  const allProducts = [
    ...Object.values(selectedProducts),
    ...Object.values(selectedServices),
    ...manualServices
  ];
  
  const firstProduct = allProducts.length > 0 ? allProducts[0] : null;
  
  console.log("[Proposta Completa] Campos mapeados:", {
    PAGAMENTO,
    OBJETIVO,
    PRAZO_ENTREGA,
    CNPJ_FATURAMENTO,
    CNPJ_ENTREGA,
    UF_FATURAMENTO,
    ISENTO_ICMS,
    todosCampos: Object.keys(F)
  });
  
  // Verificar se já existe um registro para esta proposta
  // Se existir, atualizar; se não, criar novo
  const uniqueCode = `proposta_completa_${quoteId}`;
  
  // NAME deve ser uma string, não um número
  const fields = {
    NAME: String(`Dados completos da proposta #${quoteId} - Negócio #${dealId}`)
  };
  
  // Campos obrigatórios - validar antes de adicionar
  if (NEGOCIO) {
    const negocioValue = Number(dealId);
    if (!isNaN(negocioValue)) {
      fields[NEGOCIO] = negocioValue;
    } else {
      console.warn("[Proposta Completa] ⚠️ NEGOCIO inválido:", dealId);
    }
  }
  
  if (NEGOCIO_ID) {
    fields[NEGOCIO_ID] = String(dealId).trim();
  }
  
  if (QUOTE_FIELD) {
    const quoteValue = Number(quoteId);
    if (!isNaN(quoteValue)) {
      fields[QUOTE_FIELD] = quoteValue;
    } else {
      console.warn("[Proposta Completa] ⚠️ QUOTE_FIELD inválido:", quoteId);
    }
  }
  
  // OPÇÃO 2: Incluir dados do primeiro produto na mesma linha
  if (firstProduct) {
    const custo = Number(firstProduct?.COST) || 0;
    const venda = Number(firstProduct?.SALE || firstProduct?.PRICE) || 0;
    const qtd = Number(firstProduct?.QUANTITY) || 1;
    const margem = Number(firstProduct?.MARGEM || firstProduct?.MARGIN) || 0;
    const moeda = firstProduct?.CURRENCY_ID || "BRL";
    const grupo = firstProduct?.GROUP || "";
    
    if (PRODUTO && firstProduct?.ID) {
      fields[PRODUTO] = Number(firstProduct.ID) || 0;
    }
    
    if (VALOR_CUSTO) fields[VALOR_CUSTO] = custo;
    if (VALOR_VENDA) fields[VALOR_VENDA] = venda;
    if (QTD) fields[QTD] = qtd;
    if (MARGEM) fields[MARGEM] = margem;
    if (NOME_PRODUTO) fields[NOME_PRODUTO] = firstProduct?.NAME || "";
    if (MOEDA) fields[MOEDA] = moeda;
    if (GRUPO) fields[GRUPO] = grupo;
    
    console.log("[Proposta Completa] ✅ Dados do primeiro produto incluídos na linha:", {
      produto: firstProduct?.NAME,
      custo,
      venda,
      qtd,
      margem
    });
  } else {
    console.log("[Proposta Completa] ⚠️ Nenhum produto encontrado para incluir na linha");
  }
  
  // Dados da proposta - APENAS salvar se o campo estiver mapeado (existe na lista)
  // Não tentar salvar com nome direto para evitar erros 400
  
  if (clientOpts.proposalPagamento && PAGAMENTO) {
    fields[PAGAMENTO] = String(clientOpts.proposalPagamento).trim();
  } else if (clientOpts.proposalPagamento && !PAGAMENTO) {
    console.warn("[Proposta Completa] ⚠️ Campo PAGAMENTO não encontrado na lista. Valor não será salvo:", clientOpts.proposalPagamento);
  }
  
  if (clientOpts.proposalObjective && OBJETIVO) {
    fields[OBJETIVO] = String(clientOpts.proposalObjective).trim();
  } else if (clientOpts.proposalObjective && !OBJETIVO) {
    console.warn("[Proposta Completa] ⚠️ Campo OBJETIVO não encontrado na lista. Valor não será salvo:", clientOpts.proposalObjective);
  }
  
  // Validar prazo antes de salvar - garantir que não seja 500 (valor antigo/errado)
  if (clientOpts.proposalPrazoEntrega !== undefined && clientOpts.proposalPrazoEntrega !== null && clientOpts.proposalPrazoEntrega !== '') {
    const prazo = Number(clientOpts.proposalPrazoEntrega);
    // Ignorar valores suspeitos (como 500 que pode ser um valor padrão antigo)
    if (!isNaN(prazo) && prazo > 0 && prazo < 1000) { // Prazo razoável: entre 1 e 999 dias
      if (PRAZO_ENTREGA) {
        fields[PRAZO_ENTREGA] = prazo;
        console.log("[Proposta Completa] ✅ Prazo de entrega será salvo:", prazo);
      } else {
        console.warn("[Proposta Completa] ⚠️ Campo PRAZO_ENTREGA não encontrado na lista. Valor não será salvo:", prazo);
      }
    } else {
      console.warn("[Proposta Completa] ⚠️ Prazo inválido ou suspeito, não será salvo:", prazo, "(deve ser entre 1 e 999 dias)");
    }
  } else {
    console.log("[Proposta Completa] Prazo de entrega não preenchido, não será salvo");
  }
  
  // CNPJ Faturamento - sempre tentar salvar se tiver valor
  if (clientOpts.proposalCnpjFaturamento) {
    const cnpjValue = String(clientOpts.proposalCnpjFaturamento).trim();
    if (cnpjValue && cnpjValue !== '') {
      if (CNPJ_FATURAMENTO) {
        fields[CNPJ_FATURAMENTO] = cnpjValue;
        console.log("[Proposta Completa] ✅ CNPJ Faturamento será salvo:", cnpjValue);
      } else {
        // Fallback: usar nome direto se campo não estiver mapeado
        fields["CNPJ_FATURAMENTO"] = cnpjValue;
        console.warn("[Proposta Completa] ⚠️ Campo CNPJ_FATURAMENTO não mapeado, usando nome direto:", cnpjValue);
      }
    } else {
      console.log("[Proposta Completa] CNPJ Faturamento vazio, não será salvo");
    }
  } else {
    console.log("[Proposta Completa] CNPJ Faturamento não preenchido, não será salvo");
  }
  
  // CNPJ_ENTREGA - verificar se o campo existe antes de tentar salvar
  if (clientOpts.proposalCnpjEntrega && CNPJ_ENTREGA) {
    fields[CNPJ_ENTREGA] = String(clientOpts.proposalCnpjEntrega).trim();
  } else if (clientOpts.proposalCnpjEntrega && !CNPJ_ENTREGA) {
    console.warn("[Proposta Completa] ⚠️ Campo CNPJ_ENTREGA não encontrado na lista. Valor não será salvo:", clientOpts.proposalCnpjEntrega);
    console.warn("[Proposta Completa] 💡 Dica: Crie o campo CNPJ_ENTREGA na Lista 55 se precisar salvar este valor.");
  }
  
  // UF_FATURAMENTO e ISENTO_ICMS - apenas salvar se o campo existir
  if (clientOpts.faturamentoUF && UF_FATURAMENTO) {
    fields[UF_FATURAMENTO] = String(clientOpts.faturamentoUF).trim();
  }
  
  if (ISENTO_ICMS !== undefined && ISENTO_ICMS) {
    fields[ISENTO_ICMS] = clientOpts.isentoICMS ? "Y" : "N";
  }
  
  console.log("═══════════════════════════════════════════════════════");
  console.log("[Proposta Completa] Salvando dados na lista 55");
  console.log("[Proposta Completa] Deal ID:", dealId);
  console.log("[Proposta Completa] Quote ID:", quoteId);
  console.log("[Proposta Completa] CLIENT_OPTIONS completo:", JSON.stringify(clientOpts, null, 2));
  console.log("[Proposta Completa] Dados a serem salvos:", {
    fields: JSON.stringify(fields, null, 2),
    clientOpts: {
      proposalPagamento: clientOpts.proposalPagamento,
      proposalObjective: clientOpts.proposalObjective,
      proposalPrazoEntrega: clientOpts.proposalPrazoEntrega,
      proposalCnpjFaturamento: clientOpts.proposalCnpjFaturamento,
      proposalCnpjEntrega: clientOpts.proposalCnpjEntrega,
      faturamentoUF: clientOpts.faturamentoUF,
      isentoICMS: clientOpts.isentoICMS
    }
  });
  console.log("[Proposta Completa] ⚠️ Verificando se proposalPrazoEntrega será salvo:", {
    valor: clientOpts.proposalPrazoEntrega,
    tipo: typeof clientOpts.proposalPrazoEntrega,
    isUndefined: clientOpts.proposalPrazoEntrega === undefined,
    isNull: clientOpts.proposalPrazoEntrega === null,
    isEmpty: clientOpts.proposalPrazoEntrega === '',
    willSave: clientOpts.proposalPrazoEntrega !== undefined && clientOpts.proposalPrazoEntrega !== null && clientOpts.proposalPrazoEntrega !== ''
  });
  console.log("[Proposta Completa] Campos mapeados:", {
    QUOTE_FIELD,
    PAGAMENTO,
    OBJETIVO,
    PRAZO_ENTREGA,
    CNPJ_FATURAMENTO,
    CNPJ_ENTREGA,
    UF_FATURAMENTO,
    ISENTO_ICMS
  });
  console.log("[Proposta Completa] ⚠️ Verificando se proposalPrazoEntrega será salvo:", {
    valor: clientOpts.proposalPrazoEntrega,
    tipo: typeof clientOpts.proposalPrazoEntrega,
    isUndefined: clientOpts.proposalPrazoEntrega === undefined,
    isNull: clientOpts.proposalPrazoEntrega === null,
    isEmpty: clientOpts.proposalPrazoEntrega === '',
    willSave: clientOpts.proposalPrazoEntrega !== undefined && clientOpts.proposalPrazoEntrega !== null && clientOpts.proposalPrazoEntrega !== ''
  });
  console.log("═══════════════════════════════════════════════════════");
  
  // Primeiro, verificar se já existe um registro de dados completos (sem PRODUTO)
  const PRODUTO_FIELD_SEARCH = F["PRODUTO"];
  
  // Construir filtro para buscar apenas registros de dados completos
  const filter = {
    [QUOTE_FIELD]: Number(quoteId)
  };
  
  // Se tiver campo PRODUTO, filtrar apenas registros SEM produto (dados completos)
  if (PRODUTO_FIELD_SEARCH) {
    // Buscar registros onde PRODUTO está vazio, null, 0 ou não existe
    // Nota: Bitrix pode não suportar filtro direto por "vazio", então vamos buscar todos e filtrar depois
  }
  
  BX24.callMethod(
    "lists.element.get",
    {
      IBLOCK_TYPE_ID: "lists",
      IBLOCK_ID: LIST_ID,
      FILTER: filter,
      order: { ID: "DESC" },
    },
    function (checkRes) {
      if (checkRes.error()) {
        console.warn("[Proposta Completa] Erro ao verificar registro existente:", checkRes.error());
        // Continuar e criar novo
        createProposalDataRecord(dealId, quoteId, fields, uniqueCode);
        return;
      }
      
      const data = checkRes.data();
      const elements = Array.isArray(data) ? data : data?.elements || [];
      
      console.log("[Proposta Completa] Registros encontrados para QUOTE_ID:", quoteId, "- Total:", elements.length);
      
      // Procurar registro que NÃO tenha PRODUTO (é o registro de dados completos)
      // IMPORTANTE: Filtrar registros que têm PRODUTO preenchido (são produtos)
      let existingRecord = null;
      
      if (PRODUTO_FIELD_SEARCH) {
        // Buscar registro onde PRODUTO está vazio/null/0/undefined
        existingRecord = elements.find(el => {
          const produtoValue = el[PRODUTO_FIELD_SEARCH];
          const hasProduto = produtoValue !== undefined && produtoValue !== null && produtoValue !== '' && produtoValue !== 0;
          return !hasProduto; // Retornar apenas registros SEM produto
        });
        
        console.log("[Proposta Completa] Registros filtrados (sem PRODUTO):", elements.filter(el => {
          const produtoValue = el[PRODUTO_FIELD_SEARCH];
          return produtoValue === undefined || produtoValue === null || produtoValue === '' || produtoValue === 0;
        }).length);
      } else {
        // Se não tiver campo PRODUTO, usar o primeiro registro encontrado
        // Mas verificar pelo NAME para garantir que é o registro de dados completos
        existingRecord = elements.find(el => {
          const name = el.NAME || '';
          return name.includes('Dados completos da proposta');
        });
        
        if (!existingRecord && elements.length > 0) {
          existingRecord = elements[0];
        }
      }
      
      if (existingRecord && existingRecord.ID) {
        console.log("[Proposta Completa] ✅ Registro existente encontrado (ID:", existingRecord.ID, "). Atualizando...");
        // Atualizar registro existente
        updateProposalDataRecord(existingRecord.ID, fields);
      } else {
        console.log("[Proposta Completa] ⚠️ Nenhum registro de dados completos encontrado. Criando novo...");
        // Criar novo registro
        createProposalDataRecord(dealId, quoteId, fields, uniqueCode);
      }
    }
  );
}

/**
 * Cria um novo registro de dados completos da proposta
 */
function createProposalDataRecord(dealId, quoteId, fields, uniqueCode) {
  const F = window.LIST_FIELD_CODES || LIST_FIELD_CODES || {};
  
  // Limpar campos undefined, null ou vazios para evitar erros
  // Também remover campos que não devem ser salvos (PREVIEW_TEXT, SORT, ACTIVE_FROM, etc)
  const cleanFields = {};
  const camposProibidos = ['PREVIEW_TEXT', 'SORT', 'ACTIVE_FROM', 'ACTIVE_TO', 'DETAIL_TEXT', 'DETAIL_PICTURE', 'PREVIEW_PICTURE'];
  
  // Garantir que NAME seja sempre uma string válida
  cleanFields.NAME = String(`Dados completos da proposta #${quoteId} - Negócio #${dealId}`);
  
  // IMPORTANTE: Garantir que NEGOCIO seja número (dealId), não o NAME
  const NEGOCIO_FIELD = F["NEGOCIO"];
  if (NEGOCIO_FIELD) {
    cleanFields[NEGOCIO_FIELD] = Number(dealId);
  }
  
  Object.keys(fields).forEach(key => {
    // Ignorar campos proibidos
    if (camposProibidos.includes(key)) {
      console.warn(`[Proposta Completa] ⚠️ Campo proibido ignorado: ${key}`);
      return;
    }
    
    // NAME já foi definido acima, não sobrescrever
    if (key === 'NAME') {
      return;
    }
    
    // NEGOCIO já foi definido acima como número (dealId), não sobrescrever com texto
    if (key === NEGOCIO_FIELD || key === 'NEGOCIO') {
      return;
    }
    
    const value = fields[key];
    
    // Manter apenas valores válidos
    if (value !== undefined && value !== null && value !== '') {
      cleanFields[key] = value;
    }
  });
  
  const addParams = {
    IBLOCK_TYPE_ID: "lists",
    IBLOCK_ID: LIST_ID,
    ELEMENT_CODE: uniqueCode,
    FIELDS: cleanFields,
  };
  
  console.log("═══════════════════════════════════════════════════════");
  console.log("[Proposta Completa] Criando novo registro na lista 55");
  console.log("[Proposta Completa] Fields originais:", JSON.stringify(fields, null, 2));
  console.log("[Proposta Completa] Fields limpos (sem undefined/null/vazio):", JSON.stringify(cleanFields, null, 2));
  console.log("[Proposta Completa] Parâmetros completos:", JSON.stringify(addParams, null, 2));
  console.log("[Proposta Completa] Quote ID:", quoteId);
  console.log("[Proposta Completa] Deal ID:", dealId);
  console.log("[Proposta Completa] LIST_ID:", LIST_ID);
  console.log("═══════════════════════════════════════════════════════");
  
  BX24.callMethod("lists.element.add", addParams, (res) => {
    if (res.error()) {
      const errorData = res.error();
      console.error("═══════════════════════════════════════════════════════");
      console.error("[Proposta Completa] ❌ ERRO ao criar registro na lista 55");
      console.error("[Proposta Completa] Tipo de erro:", typeof errorData);
      
      // Tentar extrair informações do erro sem fazer JSON.stringify (pode ter referência circular)
      try {
        console.error("[Proposta Completa] Status:", errorData?.status);
        console.error("[Proposta Completa] Error:", errorData?.error);
        console.error("[Proposta Completa] Error description:", errorData?.ex?.error_description);
        console.error("[Proposta Completa] Error code:", errorData?.ex?.error);
        console.error("[Proposta Completa] Error message:", errorData?.ex?.error_message);
        if (errorData?.ex) {
          console.error("[Proposta Completa] Ex object keys:", Object.keys(errorData.ex));
        }
      } catch (e) {
        console.error("[Proposta Completa] Erro ao extrair detalhes:", e.message);
        console.error("[Proposta Completa] Erro bruto:", errorData);
      }
      console.error("[Proposta Completa] Fields tentados:", JSON.stringify(cleanFields, null, 2));
      console.error("[Proposta Completa] Quote ID:", quoteId);
      console.error("[Proposta Completa] Deal ID:", dealId);
      console.error("[Proposta Completa] LIST_ID:", LIST_ID);
      console.error("═══════════════════════════════════════════════════════");
      if (typeof logBx24Error === "function") {
        logBx24Error("Salvar dados completos da proposta", res, {
          params: addParams,
          fields,
          dealId,
          quoteId,
        });
      }
      return;
    }
    
    const newId = res.data();
    console.log("═══════════════════════════════════════════════════════");
    console.log("[Proposta Completa] ✅ Registro criado com sucesso na lista 55");
    console.log("[Proposta Completa] ID do registro:", newId);
    console.log("[Proposta Completa] Quote ID salvo:", quoteId);
    console.log("[Proposta Completa] Deal ID salvo:", dealId);
    console.log("═══════════════════════════════════════════════════════");
  });
}

/**
 * Atualiza um registro existente de dados completos da proposta
 */
function updateProposalDataRecord(elementId, fields) {
  const F = window.LIST_FIELD_CODES || LIST_FIELD_CODES || {};
  const PRODUTO_FIELD = F["PRODUTO"];
  
  // Limpar campos - remover campos de produtos e campos proibidos
  const cleanFields = {};
  const camposProibidos = ['PREVIEW_TEXT', 'SORT', 'ACTIVE_FROM', 'ACTIVE_TO', 'DETAIL_TEXT', 'DETAIL_PICTURE', 'PREVIEW_PICTURE'];
  const camposDeProduto = ['PRODUTO', 'VALOR_CUSTO', 'VALOR_VENDA', 'QTD', 'MARGEM', 'NOME_PRODUTO', 'MOEDA', 'GRUPO', 'TIPO_ITEM'];
  
  Object.keys(fields).forEach(key => {
    // Ignorar campos proibidos
    if (camposProibidos.includes(key)) {
      return;
    }
    
    // IMPORTANTE: Ignorar campos de produtos - este registro é apenas para dados completos
    if (camposDeProduto.includes(key) || key === PRODUTO_FIELD) {
      console.warn(`[Proposta Completa] ⚠️ Campo de produto ignorado ao atualizar: ${key}`);
      return;
    }
    
    const value = fields[key];
    
    // Manter apenas valores válidos
    if (value !== undefined && value !== null && value !== '') {
      cleanFields[key] = value;
    }
  });
  
  const updateParams = {
    IBLOCK_TYPE_ID: "lists",
    IBLOCK_ID: LIST_ID,
    ELEMENT_ID: elementId,
    FIELDS: cleanFields,
  };
  
  console.log("═══════════════════════════════════════════════════════");
  console.log("[Proposta Completa] Atualizando registro existente na lista 55");
  console.log("[Proposta Completa] Element ID:", elementId);
  console.log("[Proposta Completa] Fields originais:", JSON.stringify(fields, null, 2));
  console.log("[Proposta Completa] Fields limpos (sem campos de produto):", JSON.stringify(cleanFields, null, 2));
  console.log("═══════════════════════════════════════════════════════");
  
  BX24.callMethod("lists.element.update", updateParams, (res) => {
    if (res.error()) {
      console.error("═══════════════════════════════════════════════════════");
      console.error("[Proposta Completa] ❌ ERRO ao atualizar registro na lista 55");
      console.error("[Proposta Completa] Erro:", res.error());
      console.error("[Proposta Completa] Element ID:", elementId);
      console.error("[Proposta Completa] Fields tentados:", fields);
      console.error("═══════════════════════════════════════════════════════");
      if (typeof logBx24Error === "function") {
        logBx24Error("Atualizar dados completos da proposta", res, {
          params: updateParams,
          fields,
          elementId,
        });
      }
      return;
    }
    
    console.log("═══════════════════════════════════════════════════════");
    console.log("[Proposta Completa] ✅ Registro atualizado com sucesso na lista 55");
    console.log("[Proposta Completa] Element ID:", elementId);
    console.log("═══════════════════════════════════════════════════════");
  });
}

/* ============================================================
   QUOTE: generateQuote
   ============================================================ */
function generateQuote() {
  try {
    const deal = window.SELECTED_DEAL || SELECTED_DEAL;
    if (!deal || !deal.ID) {
      alert("Selecione um negócio primeiro.");
      return;
    }

    const clientOpts = window.CLIENT_OPTIONS || CLIENT_OPTIONS || {};
    const pagamento = (clientOpts.proposalPagamento || "").trim();
    if (!pagamento) {
      alert('Por favor, preencha o campo "Forma de pagamento" antes de gerar a proposta.');
      const pagamentoInput = document.getElementById("proposal-pagamento");
      if (pagamentoInput) {
        pagamentoInput.focus();
        pagamentoInput.style.borderColor = "#c62828";
      }
      return;
    }

    const appState = window.AppState || {};
    const selectedProducts =
      appState.SELECTED_PRODUCTS || window.SELECTED_PRODUCTS || SELECTED_PRODUCTS || {};
    const selectedServices =
      appState.SELECTED_SERVICES_CATALOG ||
      window.SELECTED_SERVICES_CATALOG ||
      SELECTED_SERVICES_CATALOG ||
      {};
    const manualServices =
      appState.MANUAL_SERVICES || window.MANUAL_SERVICES || MANUAL_SERVICES || [];

    const rows = [];

    // Produtos
    if (clientOpts.hasProducts !== false && Object.keys(selectedProducts).length > 0) {
      Object.keys(selectedProducts).forEach((id) => {
        const p = selectedProducts[id];
        if (p && p.ID) {
          rows.push({
            PRODUCT_ID: p.ID,
            PRICE: p.SALE || p.PRICE,
            QUANTITY: p.QUANTITY,
            CURRENCY_ID: p.CURRENCY_ID || "BRL",
          });
        }
      });
    }

    // Serviços
    if (
      clientOpts.hasServices !== false &&
      (Object.keys(selectedServices).length > 0 || manualServices.length > 0)
    ) {
      Object.keys(selectedServices).forEach((id) => {
        const s = selectedServices[id];
        if (s && s.ID) {
          rows.push({
            PRODUCT_ID: s.ID,
            PRICE: s.SALE || s.PRICE,
            QUANTITY: s.QUANTITY,
            CURRENCY_ID: s.CURRENCY_ID || "BRL",
          });
        }
      });

      manualServices.forEach((s) => {
        if (s && s.NAME) {
          rows.push({
            PRODUCT_NAME: s.NAME,
            PRICE: s.SALE || s.PRICE,
            QUANTITY: s.QUANTITY,
            CURRENCY_ID: s.CURRENCY_ID || "BRL",
          });
        }
      });
    }

    if (!rows.length) {
      alert("Adicione ao menos um produto ou serviço.");
      return;
    }

    let comments =
      "Opções do cliente:\n" +
      "• Faturamento: " +
      (clientOpts.faturamentoUF === "SP"
        ? "São Paulo (SP)"
        : "Outro estado: " + clientOpts.faturamentoUF) +
      "\n" +
      "• Isento de ICMS: " +
      (clientOpts.isentoICMS ? "Sim" : "Não") +
      "\n\n" +
      "Itens desta proposta:\n";

    Object.keys(selectedProducts).forEach((id) => {
      const p = selectedProducts[id];
      comments += `• PRODUTO — ${p.NAME} | Venda: ${p.SALE} | Moeda: ${p.CURRENCY_ID} | Qtd: ${p.QUANTITY}\n`;
    });
    Object.keys(selectedServices).forEach((id) => {
      const s = selectedServices[id];
      comments += `• SERVIÇO (catálogo) — ${s.NAME} | Venda: ${s.SALE} | Moeda: ${s.CURRENCY_ID} | Qtd: ${s.QUANTITY}\n`;
    });
    manualServices.forEach((s) => {
      comments += `• SERVIÇO (manual) — ${s.NAME} | Venda: ${s.SALE} | Moeda: ${s.CURRENCY_ID} | Qtd: ${s.QUANTITY}\n`;
    });

    const quoteFields = {
      TITLE: "Proposta para negócio #" + deal.ID + " - " + (deal.TITLE || ""),
      DEAL_ID: deal.ID,
      CURRENCY_ID: deal.CURRENCY_ID || "BRL",
      PRODUCT_ROWS: rows,
      COMMENTS: comments,
    };

    if (deal.CONTACT_ID) quoteFields.CONTACT_ID = deal.CONTACT_ID;
    if (deal.COMPANY_ID) quoteFields.COMPANY_ID = deal.COMPANY_ID;

    // UI de resultado
    let quoteResultEl = document.getElementById("quote-result");
    if (!quoteResultEl) {
      quoteResultEl = document.createElement("div");
      quoteResultEl.id = "quote-result";
      quoteResultEl.style.cssText =
        "margin-top:15px;padding:12px;border-radius:8px;background:#f5f5f5;color:#333;";
      const btnGenerate = document.getElementById("btn-generate");
      if (btnGenerate && btnGenerate.parentNode) {
        btnGenerate.parentNode.insertBefore(quoteResultEl, btnGenerate.nextSibling);
      }
    }

    quoteResultEl.innerText = "Gerando proposta...";
    quoteResultEl.style.display = "block";
    quoteResultEl.style.color = "#333";
    quoteResultEl.style.background = "#e3f2fd";

    BX24.callMethod("crm.quote.add", { fields: quoteFields }, (res) => {
      if (res.error()) {
        const errorMsg = "Erro ao gerar proposta: " + res.error();
        console.error(errorMsg, res);
        quoteResultEl.innerText = errorMsg;
        quoteResultEl.style.background = "#ffebee";
        quoteResultEl.style.color = "#c62828";
        alert(errorMsg);
        return;
      }

      const quoteId = res.data();

      quoteResultEl.innerText = "Proposta criada (ID " + quoteId + "). Atualizando título...";

      // Atualizar título para incluir ID
      const updatedTitle = "Proposta comercial " + quoteId;
      BX24.callMethod(
        "crm.quote.update",
        { id: quoteId, fields: { TITLE: updatedTitle } },
        () => {
          // continua independente de erro
          quoteResultEl.innerText = "Proposta criada (ID " + quoteId + "). Configurando produtos...";

          // timeout segurança
          let continued = false;
          const timeoutId = setTimeout(() => {
            if (continued) return;
            continued = true;
            console.warn("Timeout ao configurar produtos. Continuando...");
            continueAfterProductRows(deal.ID, quoteId, comments, quoteResultEl);
          }, 10000);

          BX24.callMethod("crm.deal.productrows.set", { id: deal.ID, rows }, (prodRes) => {
            clearTimeout(timeoutId);
            if (!continued) continued = true;

            if (prodRes.error()) {
              console.warn("Erro ao definir produtos do negócio:", prodRes.error());
              quoteResultEl.innerText =
                "Proposta criada (ID " +
                quoteId +
                "), mas erro ao configurar produtos: " +
                prodRes.error() +
                ". Continuando...";
            }

            continueAfterProductRows(deal.ID, quoteId, comments, quoteResultEl);
          });
        }
      );
    });
  } catch (error) {
    console.error("Erro ao gerar proposta:", error);
    alert("Erro ao gerar proposta: " + error.message);
    const quoteResultEl = document.getElementById("quote-result");
    if (quoteResultEl) {
      quoteResultEl.innerText = "Erro: " + error.message;
      quoteResultEl.style.background = "#ffebee";
      quoteResultEl.style.color = "#c62828";
    }
  }
}

// Flag para evitar duplicação de salvamento
let isSavingToDatabase = false;

function continueAfterProductRows(dealId, quoteId, comments, quoteResultEl) {
  // Proteção contra duplicação: se já está salvando, não executar novamente
  if (isSavingToDatabase) {
    console.warn("[Proposta] ⚠️ Salvamento já em andamento, ignorando chamada duplicada");
    return;
  }
  
  try {
    isSavingToDatabase = true;
    
    // IMPORTANTE: Capturar valores dos campos do formulário antes de salvar
    // Isso garante que valores digitados pelo usuário sejam salvos
    const prazoField = document.getElementById('proposal-prazo-entrega');
    if (prazoField) {
      const prazoValueStr = String(prazoField.value || '').trim();
      if (prazoValueStr && prazoValueStr !== '') {
        const prazoValue = Number(prazoValueStr);
        if (!isNaN(prazoValue) && prazoValue > 0 && prazoValue < 1000) {
          window.CLIENT_OPTIONS.proposalPrazoEntrega = prazoValue;
          console.log("[Proposta] ✅ Prazo capturado do campo do formulário:", prazoValue, "(tipo:", typeof prazoValue, ")");
        } else {
          console.warn("[Proposta] ⚠️ Prazo inválido no campo do formulário:", prazoValueStr, "- não será salvo");
          // Limpar se inválido
          window.CLIENT_OPTIONS.proposalPrazoEntrega = undefined;
        }
      } else {
        console.log("[Proposta] Campo de prazo vazio, não será salvo");
        window.CLIENT_OPTIONS.proposalPrazoEntrega = undefined;
      }
    } else {
      console.warn("[Proposta] ⚠️ Campo 'proposal-prazo-entrega' não encontrado no DOM");
    }
    
    const pagamentoField = document.getElementById('proposal-pagamento');
    if (pagamentoField && pagamentoField.value) {
      window.CLIENT_OPTIONS.proposalPagamento = String(pagamentoField.value).trim();
      console.log("[Proposta] Pagamento capturado do campo do formulário:", window.CLIENT_OPTIONS.proposalPagamento);
    }
    
    const objetivoField = document.getElementById('proposal-objective');
    if (objetivoField && objetivoField.value) {
      window.CLIENT_OPTIONS.proposalObjective = String(objetivoField.value).trim();
      console.log("[Proposta] Objetivo capturado do campo do formulário:", window.CLIENT_OPTIONS.proposalObjective);
    }
    
    const cnpjFaturamentoField = document.getElementById('proposal-cnpj-faturamento');
    if (cnpjFaturamentoField) {
      const cnpjValue = String(cnpjFaturamentoField.value || '').trim();
      if (cnpjValue && cnpjValue !== '') {
        window.CLIENT_OPTIONS.proposalCnpjFaturamento = cnpjValue;
        console.log("[Proposta] ✅ CNPJ Faturamento capturado do campo do formulário:", window.CLIENT_OPTIONS.proposalCnpjFaturamento);
      } else {
        console.log("[Proposta] Campo CNPJ Faturamento vazio, não será salvo");
        window.CLIENT_OPTIONS.proposalCnpjFaturamento = undefined;
      }
    } else {
      console.warn("[Proposta] ⚠️ Campo 'proposal-cnpj-faturamento' não encontrado no DOM");
    }
    
    const cnpjEntregaField = document.getElementById('proposal-cnpj-entrega');
    if (cnpjEntregaField && cnpjEntregaField.value) {
      window.CLIENT_OPTIONS.proposalCnpjEntrega = String(cnpjEntregaField.value).trim();
      console.log("[Proposta] CNPJ Entrega capturado do campo do formulário:", window.CLIENT_OPTIONS.proposalCnpjEntrega);
    }
    
    console.log("[Proposta] CLIENT_OPTIONS atualizado antes de salvar:", {
      proposalPrazoEntrega: window.CLIENT_OPTIONS.proposalPrazoEntrega,
      proposalPagamento: window.CLIENT_OPTIONS.proposalPagamento,
      proposalObjective: window.CLIENT_OPTIONS.proposalObjective,
      proposalCnpjFaturamento: window.CLIENT_OPTIONS.proposalCnpjFaturamento,
      proposalCnpjEntrega: window.CLIENT_OPTIONS.proposalCnpjEntrega
    });
    
    // Cada produto em uma linha, mas cada linha com todas as informações completas
    if (quoteResultEl) quoteResultEl.innerText = "Salvando itens na lista...";
    salvarItensNaLista(dealId, quoteId);

    if (quoteResultEl) quoteResultEl.innerText = "Gerando documento...";
    createDocumentAccordingToTemplate(CRM_TEMPLATE_ID, dealId, quoteId, comments);
    
    // Resetar flag após um delay para permitir novas operações
    setTimeout(() => {
      isSavingToDatabase = false;
    }, 5000);
  } catch (err) {
    console.error("Erro ao continuar processo:", err);
    isSavingToDatabase = false; // Resetar flag em caso de erro
    if (quoteResultEl) {
      quoteResultEl.innerText = "Erro ao continuar: " + err.message;
      quoteResultEl.style.background = "#ffebee";
      quoteResultEl.style.color = "#c62828";
    }
  }
}

/* ============================================================
   DOC: Template -> Entity -> Generate
   ============================================================ */
function createDocumentAccordingToTemplate(templateId, dealId, quoteId, comments) {
  const quoteResultEl = document.getElementById("quote-result");
  if (quoteResultEl) quoteResultEl.innerText = "Lendo template do documento...";

  BX24.callMethod("crm.documentgenerator.template.get", { id: templateId }, (tplRes) => {
    if (tplRes.error()) {
      const msg =
        "Proposta criada (ID " +
        quoteId +
        "), mas não consegui ler o template: " +
        tplRes.error();
      console.error(msg);
      if (quoteResultEl) {
        quoteResultEl.innerText = msg;
        quoteResultEl.style.background = "#fff3cd";
        quoteResultEl.style.color = "#856404";
      }
      return;
    }

    const tpl = tplRes.data().template || tplRes.data();
    let tplEntityId = tpl.entityTypeId || tpl.entity_type_id;
    if (Array.isArray(tplEntityId) && tplEntityId.length) tplEntityId = tplEntityId[0];

    const entityIdStr = String(tplEntityId || "");
    if (entityIdStr === "14") {
      generateDocumentForEntity(templateId, 14, quoteId, quoteId, comments, dealId);
    } else {
      generateDocumentForEntity(templateId, ENTITY_TYPE_ID_DEAL, dealId, quoteId, comments, dealId);
    }
  });
}

/* ============================================================
   Engenharia (SPA 178 / cat 5)
   ============================================================ */
function buscarDadosEngenharia(dealId) {
  return new Promise((resolve) => {
    try {
      const etapasValidas = [
        "DT178_5:NEW",
        "DT178_5:UC_KS47WB",
        "DT178_5:CLIENT",
        "DT178_5:UC_YQUEN1",
        "DT178_5:SUCCESS",
        "DT178_5:FAIL",
      ];

      BX24.callMethod(
        "crm.item.list",
        {
          entityTypeId: 178,
          filter: { parentId2: Number(dealId) },
          order: { id: "DESC" },
          select: ["id", "stageId", "assignedById", "title", "parentId2"],
        },
        (res) => {
          if (res.error()) return resolve(null);

          const data = res.data();
          const items = data?.items || [];
          if (!items.length) return resolve(null);

          const card = items[0];
          if (!etapasValidas.includes(card.stageId)) return resolve(null);

          const assignedById = card.assignedById;
          if (!assignedById) {
            return resolve({
              stageId: card.stageId,
              responsavelId: null,
              responsavelNome: null,
              responsavelEmail: null,
            });
          }

          BX24.callMethod("user.get", { ID: assignedById }, (userRes) => {
            const u = (!userRes.error() && userRes.data()?.[0]) ? userRes.data()[0] : null;

            resolve({
              stageId: card.stageId,
              responsavelId: assignedById,
              responsavelNome: u ? [u.NAME, u.LAST_NAME].filter(Boolean).join(" ") : null,
              responsavelEmail: u ? u.EMAIL || "" : null,
              responsavelPersonalPhone: u ? (u.PERSONAL_MOBILE || u.PERSONAL_PHONE || "") : null,
              responsavelWorkPhone: u ? u.WORK_PHONE || "" : null,
            });
          });
        }
      );
    } catch (e) {
      resolve(null);
    }
  });
}

/* ============================================================
   CONTROLE DE PROPOSTA: Versões
   ============================================================ */

// Cache de usuários para evitar múltiplas chamadas user.get
const userCache = {};

function getUserName(userId) {
  return new Promise((resolve) => {
    if (!userId) {
      resolve("");
      return;
    }

    // Verifica cache
    if (userCache[userId]) {
      resolve(userCache[userId]);
      return;
    }

    // Busca usuário
    BX24.callMethod("user.get", { ID: userId }, (res) => {
      if (res.error()) {
        dlog("[Controle Proposta] Erro ao buscar usuário:", userId, res.error());
        resolve("");
        return;
      }

      const u = (!res.error() && res.data()?.[0]) ? res.data()[0] : null;
      const nome = u ? [u.NAME, u.LAST_NAME].filter(Boolean).join(" ") : "";
      
      // Salva no cache
      if (nome) userCache[userId] = nome;
      
      resolve(nome);
    });
  });
}

/**
 * Busca todas as versões da proposta na lista
 * @param {number} dealId - ID do negócio
 * @param {number} quoteId - ID da proposta (opcional)
 * @returns {Promise<Array>} Array de elementos da lista
 */
function getAllVersionsFromList(dealId, quoteId) {
  return new Promise((resolve, reject) => {
    if (!dealId) {
      dlog("[Controle Proposta] dealId não fornecido");
      resolve([]);
      return;
    }

    // Priorizar VERSION_LIST_FIELD_CODES, depois LIST_FIELD_CODES
    const F = window.VERSION_LIST_FIELD_CODES || window.LIST_FIELD_CODES || LIST_FIELD_CODES || {};
    const DEAL_ID_FIELD = F["DEAL_ID"];
    const QUOTE_ID_FIELD = F["QUOTE"] || F["QUOTE_ID"];

    dlog("[Controle Proposta] Campos disponíveis:", Object.keys(F));
    dlog("[Controle Proposta] DEAL_ID_FIELD:", DEAL_ID_FIELD);
    dlog("[Controle Proposta] Deal ID:", dealId);

    if (!DEAL_ID_FIELD) {
      console.warn("[Controle Proposta] Campo DEAL_ID não encontrado. Campos disponíveis:", Object.keys(F));
      dlog("[Controle Proposta] Campo DEAL_ID não encontrado em LIST_FIELD_CODES");
      // Não retornar vazio, tentar buscar mesmo assim com o nome do campo
      // Pode ser que o campo tenha outro nome
      const possibleNames = ['DEAL_ID', 'NEGOCIO_ID', 'NEGOCIO', 'DEAL'];
      let foundField = null;
      for (const name of possibleNames) {
        if (F[name]) {
          foundField = F[name];
          console.log("[Controle Proposta] Usando campo alternativo:", name, "→", foundField);
          break;
        }
      }
      
      if (!foundField) {
        console.error("[Controle Proposta] Nenhum campo de negócio encontrado. Verifique a configuração da lista.");
        resolve([]);
        return;
      }
      
      // Usar o campo encontrado
      const filter = {};
      filter[foundField] = Number(dealId);
      
      const versionListId = window.VERSION_LIST_ID || VERSION_LIST_ID || 59;
      dlog("[Controle Proposta] Buscando versões com filtro alternativo:", filter);
      
      BX24.callMethod(
        "lists.element.get",
        {
          IBLOCK_TYPE_ID: "lists",
          IBLOCK_ID: versionListId,
          FILTER: filter,
        },
        (res) => {
          if (res.error()) {
            console.warn("[Controle Proposta] Erro ao buscar versões:", res.error());
            reject(res.error());
            return;
          }
          const data = res.data();
          const elements = Array.isArray(data) ? data : data?.elements || [];
          dlog("[Controle Proposta] Versões encontradas (alternativo):", elements.length);
          resolve(elements);
        }
      );
      return;
    }

    // Monta filtro - SEMPRE busca TODAS as versões do negócio (ignora quoteId)
    // Isso garante que todas as versões anteriores sejam exibidas
    const filter = {};
    filter[DEAL_ID_FIELD] = Number(dealId);

    // NÃO filtrar por quoteId para pegar TODAS as versões do negócio
    // if (quoteId && QUOTE_ID_FIELD) {
    //   filter[QUOTE_ID_FIELD] = Number(quoteId);
    // }

    dlog("[Controle Proposta] Buscando versões com filtro:", filter);

    const versionListId = window.VERSION_LIST_ID || VERSION_LIST_ID || 59;

    BX24.callMethod(
      "lists.element.get",
      {
        IBLOCK_TYPE_ID: "lists",
        IBLOCK_ID: versionListId,
        FILTER: filter,
      },
      (res) => {
        if (res.error()) {
          if (typeof logBx24Error === "function") {
            logBx24Error("Buscar versões da proposta", res, {
              dealId,
              quoteId,
              filter,
            });
          }
          console.warn("[Controle Proposta] Erro ao buscar versões:", res.error());
          reject(res.error());
          return;
        }

        const data = res.data();
        const elements = Array.isArray(data) ? data : data?.elements || [];

        dlog("[Controle Proposta] Versões encontradas:", elements.length);
        resolve(elements);
      }
    );
  });
}

/**
 * Função auxiliar para extrair valor de objeto Bitrix
 * Movida para fora de buildProposalControlRows para ser reutilizável por calculateNextVersion
 */
function extractValue(value) {
  if (value === undefined || value === null) return "";
  
  // Se for objeto
  if (typeof value === "object") {
    // Tenta várias propriedades comuns do Bitrix
    if (value.VALUE !== undefined) {
      const val = value.VALUE;
      // Se VALUE também for objeto, tenta extrair dele
      if (typeof val === "object" && val !== null) {
        if (val.NAME || val.name) {
          const nome = val.NAME || val.name || "";
          const sobrenome = val.LAST_NAME || val.lastName || val.last_name || "";
          return (nome + " " + sobrenome).trim();
        }
        return extractValue(val);
      }
      return String(val).trim();
    }
    if (value.value !== undefined) {
      const val = value.value;
      if (typeof val === "object" && val !== null) {
        if (val.NAME || val.name) {
          const nome = val.NAME || val.name || "";
          const sobrenome = val.LAST_NAME || val.lastName || val.last_name || "";
          return (nome + " " + sobrenome).trim();
        }
        return extractValue(val);
      }
      return String(val).trim();
    }
    if (value.TEXT !== undefined) return String(value.TEXT).trim();
    if (value.text !== undefined) return String(value.text).trim();
    
    // Se for objeto de usuário do Bitrix (tem NAME e/ou LAST_NAME)
    if (value.NAME || value.name) {
      const nome = value.NAME || value.name || "";
      const sobrenome = value.LAST_NAME || value.lastName || value.last_name || "";
      const fullName = (nome + " " + sobrenome).trim();
      if (fullName) return fullName;
    }
    if (value.FULL_NAME || value.fullName || value.full_name) {
      return String(value.FULL_NAME || value.fullName || value.full_name).trim();
    }
    
    // Se for array, pega o primeiro elemento
    if (Array.isArray(value) && value.length > 0) {
      return extractValue(value[0]);
    }
    
    // Se tiver apenas uma propriedade, usa ela
    const keys = Object.keys(value);
    if (keys.length === 1) {
      return extractValue(value[keys[0]]);
    }
    
    // Último recurso: converte o objeto para string (mas não [object Object])
    return "";
  }
  
  // Se for string ou número, retorna direto
  return String(value).trim();
}

/**
 * Monta as linhas da tabela de controle de proposta
 * @param {Array} elements - Elementos da lista
 * @returns {Promise<Array>} Array de objetos { DATA, VERSAO, AUTOR, ALTERACAO }
 */
async function buildProposalControlRows(elements) {
  if (!Array.isArray(elements) || elements.length === 0) {
    dlog("[Controle Proposta] Nenhum elemento para processar");
    return [];
  }

  // Priorizar VERSION_LIST_FIELD_CODES, depois LIST_FIELD_CODES
  const F = window.VERSION_LIST_FIELD_CODES || window.LIST_FIELD_CODES || LIST_FIELD_CODES || {};
  const VERSAO_FIELD = F["VERSAO"];
  const ALTERACAO_FIELD = F["ALTERACAO"];
  const DATA_FIELD = F["DATA"];
  const AUTOR_NOME_FIELD = F["AUTOR_NOME"];

  console.log("[Controle Proposta] Campos mapeados:", {
    VERSAO_FIELD,
    ALTERACAO_FIELD,
    DATA_FIELD,
    AUTOR_NOME_FIELD,
    todosCampos: Object.keys(F)
  });

  // Log do primeiro elemento para debug
  if (elements.length > 0) {
    console.log("[Controle Proposta] Estrutura do primeiro elemento:", elements[0]);
    console.log("[Controle Proposta] Chaves do primeiro elemento:", Object.keys(elements[0]));
    
    // Verificar se os campos estão vindo com prefixos
    const allKeys = Object.keys(elements[0]);
    const versaoKeys = allKeys.filter(k => k.toUpperCase().includes('VERSAO') || k.toUpperCase().includes('VERSION'));
    const alteracaoKeys = allKeys.filter(k => k.toUpperCase().includes('ALTERACAO') || k.toUpperCase().includes('ALTERATION'));
    const dataKeys = allKeys.filter(k => k.toUpperCase().includes('DATA') || k.toUpperCase().includes('DATE'));
    const autorKeys = allKeys.filter(k => k.toUpperCase().includes('AUTOR') || k.toUpperCase().includes('AUTHOR'));
    
    console.log("[Controle Proposta] Chaves que contêm 'VERSAO':", versaoKeys);
    console.log("[Controle Proposta] Chaves que contêm 'ALTERACAO':", alteracaoKeys);
    console.log("[Controle Proposta] Chaves que contêm 'DATA':", dataKeys);
    console.log("[Controle Proposta] Chaves que contêm 'AUTOR':", autorKeys);
  }

  const rows = [];

  // Processa cada elemento
  for (const elem of elements) {
    try {
      // VERSAO
      let versao = "";
      if (VERSAO_FIELD) {
        const versaoValue = elem[VERSAO_FIELD];
        versao = extractValue(versaoValue);
        if (versao) {
          console.log("[Controle Proposta] Versão encontrada no campo mapeado:", VERSAO_FIELD, "=", versao);
        }
      }
      
      // Se não encontrou pelo campo mapeado, tenta buscar diretamente
      if (!versao) {
        // Primeiro tenta pelos nomes exatos
        const possibleVersaoFields = ['VERSAO', 'VERSION', 'VER', 'NUMERO_VERSAO'];
        for (const fieldName of possibleVersaoFields) {
          if (elem[fieldName] !== undefined) {
            versao = extractValue(elem[fieldName]);
            if (versao) {
              console.log("[Controle Proposta] Versão encontrada no campo:", fieldName, "=", versao);
              break;
            }
          }
        }
        
        // Se ainda não encontrou, busca por chaves que contenham "VERSAO" ou "VERSION"
        if (!versao) {
          const allKeys = Object.keys(elem);
          for (const key of allKeys) {
            const upperKey = key.toUpperCase();
            if ((upperKey.includes('VERSAO') || upperKey.includes('VERSION')) && elem[key] !== undefined) {
              versao = extractValue(elem[key]);
              if (versao) {
                console.log("[Controle Proposta] Versão encontrada na chave:", key, "=", versao);
                break;
              }
            }
          }
        }
      }
      
      // Se ainda não encontrou versão, log de debug
      if (!versao) {
        console.warn("[Controle Proposta] ⚠️ Versão NÃO encontrada para elemento:", {
          ID: elem.ID,
          NAME: elem.NAME,
          camposDisponiveis: Object.keys(elem).filter(k => k.toUpperCase().includes('VER') || k.toUpperCase().includes('NUM')),
          elementoCompleto: elem
        });
      }

      // ALTERACAO
      let alteracao = "";
      if (ALTERACAO_FIELD) {
        const alteracaoValue = elem[ALTERACAO_FIELD];
        alteracao = extractValue(alteracaoValue);
      }
      
      // Se não encontrou pelo campo mapeado, tenta buscar diretamente
      if (!alteracao) {
        // Primeiro tenta pelos nomes exatos
        const possibleAlteracaoFields = ['ALTERACAO', 'ALTERATION', 'DESCRICAO', 'DESCRIÇÃO', 'MUDANCA', 'MUDANÇA'];
        for (const fieldName of possibleAlteracaoFields) {
          if (elem[fieldName] !== undefined) {
            alteracao = extractValue(elem[fieldName]);
            if (alteracao) {
              console.log("[Controle Proposta] Alteração encontrada no campo:", fieldName);
              break;
            }
          }
        }
        
        // Se ainda não encontrou, busca por chaves que contenham "ALTERACAO" ou "ALTERATION"
        if (!alteracao) {
          const allKeys = Object.keys(elem);
          for (const key of allKeys) {
            const upperKey = key.toUpperCase();
            if ((upperKey.includes('ALTERACAO') || upperKey.includes('ALTERATION') || upperKey.includes('DESCRICAO')) && elem[key] !== undefined) {
              alteracao = extractValue(elem[key]);
              if (alteracao) {
                console.log("[Controle Proposta] Alteração encontrada na chave:", key);
                break;
              }
            }
          }
        }
      }

      // DATA: prioridade: campo DATA, senão DATE_CREATE
      let dataStr = "";
      if (DATA_FIELD) {
        const dataValue = elem[DATA_FIELD];
        dataStr = extractValue(dataValue);
        if (dataStr) {
          console.log("[Controle Proposta] Data encontrada no campo mapeado:", DATA_FIELD, "=", dataStr);
        }
      }
      
      // Se não encontrou, tenta DATE_CREATE ou outros campos de data
      if (!dataStr) {
        if (elem.DATE_CREATE) {
          dataStr = String(elem.DATE_CREATE);
          console.log("[Controle Proposta] Data encontrada em DATE_CREATE:", dataStr);
        } else {
          // Primeiro tenta pelos nomes exatos
          const possibleDataFields = ['DATA', 'DATE', 'DATA_CRIACAO', 'DATA_CRIAÇÃO', 'CREATED_DATE'];
          for (const fieldName of possibleDataFields) {
            if (elem[fieldName] !== undefined) {
              dataStr = extractValue(elem[fieldName]);
              if (dataStr) {
                console.log("[Controle Proposta] Data encontrada no campo:", fieldName, "=", dataStr);
                break;
              }
            }
          }
          
          // Se ainda não encontrou, busca por chaves que contenham "DATA" ou "DATE"
          if (!dataStr) {
            const allKeys = Object.keys(elem);
            for (const key of allKeys) {
              const upperKey = key.toUpperCase();
              if ((upperKey.includes('DATA') || upperKey.includes('DATE')) && elem[key] !== undefined && !upperKey.includes('CREATED_BY')) {
                dataStr = extractValue(elem[key]);
                if (dataStr) {
                  console.log("[Controle Proposta] Data encontrada na chave:", key, "=", dataStr);
                  break;
                }
              }
            }
          }
        }
      }
      
      // Se ainda não encontrou, log de debug
      if (!dataStr) {
        console.warn("[Controle Proposta] ⚠️ Data NÃO encontrada para elemento:", {
          ID: elem.ID,
          NAME: elem.NAME,
          DATA_FIELD: DATA_FIELD,
          DATE_CREATE: elem.DATE_CREATE,
          camposDisponiveis: Object.keys(elem).filter(k => k.toUpperCase().includes('DATA') || k.toUpperCase().includes('DATE'))
        });
      }

      // Formata data para dd/mm/aaaa
      let dataFormatada = "";
      if (dataStr) {
        try {
          const date = new Date(dataStr);
          if (!isNaN(date.getTime())) {
            const day = String(date.getDate()).padStart(2, "0");
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const year = date.getFullYear();
            dataFormatada = `${day}/${month}/${year}`;
          }
        } catch (e) {
          dlog("[Controle Proposta] Erro ao formatar data:", dataStr, e);
        }
      }

      // AUTOR: prioridade: campo AUTOR_NOME, senão CREATED_BY -> user.get
      let autor = "";
      if (AUTOR_NOME_FIELD) {
        const autorValue = elem[AUTOR_NOME_FIELD];
        autor = extractValue(autorValue);
        
        // Se ainda é objeto, tenta extrair nome de objeto de usuário do Bitrix
        if (!autor && typeof autorValue === "object" && autorValue !== null) {
          // Objeto de usuário do Bitrix geralmente tem NAME e LAST_NAME
          if (autorValue.NAME || autorValue.name) {
            const nome = autorValue.NAME || autorValue.name || "";
            const sobrenome = autorValue.LAST_NAME || autorValue.lastName || autorValue.last_name || "";
            autor = (nome + " " + sobrenome).trim();
          }
          // Ou pode ter FULL_NAME
          if (!autor && (autorValue.FULL_NAME || autorValue.fullName || autorValue.full_name)) {
            autor = String(autorValue.FULL_NAME || autorValue.fullName || autorValue.full_name).trim();
          }
        }
      }
      
      // Se não encontrou pelo campo mapeado, tenta buscar diretamente
      if (!autor) {
        const possibleAutorFields = ['AUTOR_NOME', 'AUTOR', 'AUTHOR', 'CRIADO_POR', 'CREATED_BY_NAME'];
        for (const fieldName of possibleAutorFields) {
          if (elem[fieldName] !== undefined) {
            const autorValue = elem[fieldName];
            autor = extractValue(autorValue);
            
            // Se ainda é objeto, tenta extrair nome de objeto de usuário
            if (!autor && typeof autorValue === "object" && autorValue !== null) {
              if (autorValue.NAME || autorValue.name) {
                const nome = autorValue.NAME || autorValue.name || "";
                const sobrenome = autorValue.LAST_NAME || autorValue.lastName || autorValue.last_name || "";
                autor = (nome + " " + sobrenome).trim();
              }
              if (!autor && (autorValue.FULL_NAME || autorValue.fullName || autorValue.full_name)) {
                autor = String(autorValue.FULL_NAME || autorValue.fullName || autorValue.full_name).trim();
              }
            }
            
            if (autor) {
              console.log("[Controle Proposta] Autor encontrado no campo:", fieldName);
              break;
            }
          }
        }
      }
      
      // Se ainda não encontrou, tenta pelo CREATED_BY_ID
      if (!autor) {
        const createdById = extractUserId(elem.CREATED_BY_ID || elem.CREATED_BY);
        if (createdById) {
          const userName = await getUserName(createdById);
          // Garantir que getUserName retorna string, não objeto
          if (userName && typeof userName === "object") {
            const nome = userName.NAME || userName.name || "";
            const sobrenome = userName.LAST_NAME || userName.lastName || userName.last_name || "";
            autor = (nome + " " + sobrenome).trim();
          } else {
            autor = String(userName || "").trim();
          }
        }
      }
      
      // Garantir que autor não seja [object Object]
      if (autor && typeof autor === "object") {
        console.warn("[Controle Proposta] Autor ainda é objeto, tentando extrair:", autor);
        const nome = autor.NAME || autor.name || "";
        const sobrenome = autor.LAST_NAME || autor.lastName || autor.last_name || "";
        autor = (nome + " " + sobrenome).trim() || String(autor).replace(/\[object Object\]/g, "");
      }

      // Garantir que todos os valores sejam strings (não objetos)
      const rowData = {
        DATA: String(dataFormatada || "").trim(),
        VERSAO: String(versao || "").trim(),
        AUTOR: String(autor || "").trim(),
        ALTERACAO: String(alteracao || "").trim()
      };

      // Log de debug para cada linha processada
      console.log("[Controle Proposta] Linha processada:", {
        versao: rowData.VERSAO,
        alteracao: rowData.ALTERACAO,
        dataFormatada: rowData.DATA,
        autor: rowData.AUTOR,
        tipoVersao: typeof versao,
        tipoAutor: typeof autor,
        tipoAlteracao: typeof alteracao,
        tipoData: typeof dataFormatada
      });

      rows.push(rowData);
    } catch (error) {
      console.warn("[Controle Proposta] Erro ao processar elemento:", error, elem);
    }
  }

  // Ordena por VERSAO (ascendente: 1, 2, 3...)
  rows.sort((a, b) => {
    const vA = Number(a.VERSAO) || 0;
    const vB = Number(b.VERSAO) || 0;
    return vA - vB;
  });

  dlog("[Controle Proposta] Linhas montadas:", rows.length);
  return rows;
}

// Expor funções globalmente para uso em outros arquivos
window.getAllVersionsFromList = getAllVersionsFromList;
window.buildProposalControlRows = buildProposalControlRows;

/**
 * Calcula a próxima versão baseado nas versões existentes
 * @param {Array} elements - Elementos da lista
 * @returns {number} Próximo número de versão
 */
function calculateNextVersion(elements) {
  // Se não tem nada salvo ainda → começa na versão 1
  if (!Array.isArray(elements) || elements.length === 0) return 1;

  const F = window.VERSION_LIST_FIELD_CODES || window.LIST_FIELD_CODES || LIST_FIELD_CODES || {};
  const VERSAO_FIELD = F["VERSAO"];

  const used = new Set();

  for (const elem of elements) {
    let vStr = "";

    // 1) tenta pelo campo mapeado
    if (VERSAO_FIELD && elem[VERSAO_FIELD] !== undefined) {
      vStr = extractValue(elem[VERSAO_FIELD]);
    }

    // 2) fallback: tenta por nomes comuns
    if (!vStr) {
      const possible = ["VERSAO", "VERSION", "VER", "NUMERO_VERSAO"];
      for (const k of possible) {
        if (elem[k] !== undefined) {
          vStr = extractValue(elem[k]);
          if (vStr) break;
        }
      }
    }

    // 3) fallback final: procura qualquer chave que contenha "VERSAO"/"VERSION"
    if (!vStr) {
      for (const key of Object.keys(elem)) {
        const up = key.toUpperCase();
        if (up.includes("VERSAO") || up.includes("VERSION")) {
          vStr = extractValue(elem[key]);
          if (vStr) break;
        }
      }
    }

    const vNum = parseInt(String(vStr || "").trim(), 10);
    if (Number.isFinite(vNum) && vNum > 0) used.add(vNum);
  }

  // Retorna o menor inteiro positivo que NÃO existe ainda
  let next = 1;
  while (used.has(next)) next++;

  console.log("[Controle Proposta] Próxima versão (sequencial):", next, "| Já usadas:", [...used].sort((a,b)=>a-b));
  return next;
}

/**
 * Salva uma nova versão na lista
 * @param {number} dealId - ID do negócio
 * @param {number} quoteId - ID da proposta (opcional)
 * @param {number} versao - Número da versão
 * @param {string} alteracao - Descrição da alteração
 * @param {string} autorNome - Nome do autor (opcional, será buscado se não fornecido)
 * @returns {Promise<number>} ID do elemento criado
 */
function saveNewVersion(dealId, quoteId, versao, alteracao, autorNome) {
  return new Promise((resolve, reject) => {
    if (!dealId || !versao) {
      reject(new Error("dealId e versao são obrigatórios"));
      return;
    }

    // Função auxiliar para tentar salvar
    const trySave = () => {
      // Priorizar VERSION_LIST_FIELD_CODES, depois LIST_FIELD_CODES
      const F = window.VERSION_LIST_FIELD_CODES || window.LIST_FIELD_CODES || LIST_FIELD_CODES || {};
      const DEAL_ID_FIELD = F["DEAL_ID"];
      const QUOTE_ID_FIELD = F["QUOTE"] || F["QUOTE_ID"];
      const VERSAO_FIELD = F["VERSAO"];
      const ALTERACAO_FIELD = F["ALTERACAO"];
      const AUTOR_NOME_FIELD = F["AUTOR_NOME"];
      const DATA_FIELD = F["DATA"];

      console.log("[Controle Proposta] saveNewVersion - Campos disponíveis:", Object.keys(F));
      console.log("[Controle Proposta] saveNewVersion - Campos mapeados:", {
        DEAL_ID_FIELD,
        VERSAO_FIELD,
        ALTERACAO_FIELD,
        AUTOR_NOME_FIELD,
        DATA_FIELD
      });

      if (!DEAL_ID_FIELD || !VERSAO_FIELD || !ALTERACAO_FIELD) {
        // Se os campos não estão carregados, tenta carregar
        if (typeof loadVersionListFields === 'function' && !window.VERSION_LIST_FIELD_CODES) {
          console.log("[Controle Proposta] saveNewVersion - Campos não encontrados, tentando carregar...");
          loadVersionListFields(() => {
            // Tenta novamente após carregar
            trySave();
          });
          return;
        }
        
        console.error("[Controle Proposta] saveNewVersion - Campos não encontrados. Todos os campos disponíveis:", F);
        reject(
          new Error(
            "Campos obrigatórios não encontrados: DEAL_ID, VERSAO, ALTERACAO. Verifique se os campos da lista de versionamento foram carregados."
          )
        );
        return;
      }

      // Continua com o salvamento...
      const fields = {};
      
      // Campos obrigatórios
      if (DEAL_ID_FIELD) {
        fields[DEAL_ID_FIELD] = Number(dealId);
      }
      if (VERSAO_FIELD) {
        fields[VERSAO_FIELD] = Number(versao);
      }
      if (ALTERACAO_FIELD) {
        fields[ALTERACAO_FIELD] = String(alteracao || "").trim();
      }

      // Campos opcionais
      if (QUOTE_ID_FIELD && quoteId) {
        fields[QUOTE_ID_FIELD] = Number(quoteId);
        console.log("[Controle Proposta] QUOTE_ID salvo:", {
          QUOTE_ID_FIELD: QUOTE_ID_FIELD,
          quoteId: quoteId,
          valorSalvo: fields[QUOTE_ID_FIELD]
        });
      } else {
        console.warn("[Controle Proposta] QUOTE_ID NÃO salvo:", {
          QUOTE_ID_FIELD: QUOTE_ID_FIELD,
          quoteId: quoteId,
          temCampo: !!QUOTE_ID_FIELD,
          temQuoteId: !!quoteId
        });
      }

      if (AUTOR_NOME_FIELD && autorNome) {
        fields[AUTOR_NOME_FIELD] = String(autorNome).trim();
      }

      // Se campo DATA existir, usar data atual
      if (DATA_FIELD) {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");
        fields[DATA_FIELD] = `${year}-${month}-${day}`;
      }
      
      // Validação final antes de enviar
      if (!fields[DEAL_ID_FIELD]) {
        console.error("[Controle Proposta] Erro: DEAL_ID_FIELD não foi mapeado corretamente");
        reject(new Error("Campo DEAL_ID não encontrado ou não mapeado"));
        return;
      }
      if (!fields[VERSAO_FIELD] && fields[VERSAO_FIELD] !== 0) {
        console.error("[Controle Proposta] Erro: VERSAO_FIELD não foi mapeado corretamente");
        reject(new Error("Campo VERSAO não encontrado ou não mapeado"));
        return;
      }
      if (!fields[ALTERACAO_FIELD]) {
        console.error("[Controle Proposta] Erro: ALTERACAO_FIELD não foi mapeado corretamente");
        reject(new Error("Campo ALTERACAO não encontrado ou não mapeado"));
        return;
      }

      const uniqueCode = `versao_${dealId}_${quoteId || 0}_${versao}_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
      
      // Nome do elemento (obrigatório para listas do Bitrix) - deve estar dentro de FIELDS
      const elementName = `Versão ${versao} - Negócio #${dealId}`;
      
      // Adicionar NAME dentro de FIELDS (obrigatório, seguindo o padrão de salvarItensNaLista)
      fields.NAME = elementName;

      const versionListId = window.VERSION_LIST_ID || VERSION_LIST_ID || 59;

      const addParams = {
        IBLOCK_TYPE_ID: "lists",
        IBLOCK_ID: versionListId,
        ELEMENT_CODE: uniqueCode,
        FIELDS: fields,
      };
      
      console.log("[Controle Proposta] addParams completo:", JSON.stringify(addParams, null, 2));
      console.log("[Controle Proposta] NAME dentro de fields:", fields.NAME);

      console.log("[Controle Proposta] saveNewVersion - Salvando com:", {
        versionListId,
        fields,
        dealId,
        versao,
        alteracao,
        addParams
      });

      // Verificar se todos os campos obrigatórios estão presentes
      console.log("[Controle Proposta] Verificação de campos:", {
        DEAL_ID_FIELD: DEAL_ID_FIELD ? `${DEAL_ID_FIELD} = ${fields[DEAL_ID_FIELD]}` : "NÃO ENCONTRADO",
        VERSAO_FIELD: VERSAO_FIELD ? `${VERSAO_FIELD} = ${fields[VERSAO_FIELD]}` : "NÃO ENCONTRADO",
        ALTERACAO_FIELD: ALTERACAO_FIELD ? `${ALTERACAO_FIELD} = ${fields[ALTERACAO_FIELD]}` : "NÃO ENCONTRADO",
        todosCampos: Object.keys(fields),
        todosValores: fields
      });

      dlog("[Controle Proposta] Salvando nova versão:", addParams);

      BX24.callMethod("lists.element.add", addParams, (res) => {
        if (res.error()) {
          const errorData = res.error();
          console.error("[Controle Proposta] Erro detalhado ao salvar versão:", {
            error: errorData,
            status: errorData?.status,
            ex: errorData?.ex,
            addParams: addParams,
            fields: fields,
            versionListId: versionListId
          });
          
          if (typeof logBx24Error === "function") {
            logBx24Error("Salvar nova versão da proposta", res, {
              dealId,
              quoteId,
              versao,
              alteracao,
              fields,
              addParams,
              versionListId
            });
          }
          
          // Tentar extrair mensagem de erro mais detalhada
          let errorMessage = "Erro ao salvar versão";
          if (errorData?.ex?.error_description) {
            errorMessage += ": " + errorData.ex.error_description;
          } else if (errorData?.ex?.error) {
            errorMessage += ": " + errorData.ex.error;
          } else if (typeof errorData === "string") {
            errorMessage += ": " + errorData;
          }
          
          console.error("[Controle Proposta] " + errorMessage);
          reject(new Error(errorMessage));
          return;
        }

        const elementId = res.data();
        dlog("[Controle Proposta] Nova versão salva, ID:", elementId);
        resolve(elementId);
      });
    };

    // Tenta salvar
    trySave();
  });
}

/* ============================================================
   generateDocumentForEntity (limpo)
   ============================================================ */
function generateDocumentForEntity(
  templateId,
  entityTypeId,
  entityId,
  quoteId,
  comments,
  dealIdForUpload
) {
  const clientOpts = window.CLIENT_OPTIONS || CLIENT_OPTIONS || {};
  const deal = window.SELECTED_DEAL || SELECTED_DEAL;

  const values = {
    QUOTE_ID: quoteId,
    QUOTE_COMMENTS: comments,
  };

  if (clientOpts.proposalPagamento) values.ufCrmFormaPagamento = clientOpts.proposalPagamento.trim();
  if (clientOpts.proposalObjective) values.ufCrmObjetivoProposta = clientOpts.proposalObjective.trim();

  if (clientOpts.proposalPrazoEntrega !== undefined && clientOpts.proposalPrazoEntrega !== null && clientOpts.proposalPrazoEntrega !== "") {
    const prazoNum = Number(clientOpts.proposalPrazoEntrega);
    if (!isNaN(prazoNum) && prazoNum >= 0) values.ufCrmPrazoDeEntrega = prazoNum;
  }

  // CNPJ de Faturamento e Entrega
  if (clientOpts.proposalCnpjFaturamento) {
    values.CnpjFaturamento = clientOpts.proposalCnpjFaturamento.trim();
  }
  if (clientOpts.proposalCnpjEntrega) {
    values.CnpjEntrega = clientOpts.proposalCnpjEntrega.trim();
  }

  // Calcular totais de produtos e serviços
  let totalBRL = 0;
  let totalUSD = 0;
  
  // Função auxiliar para formatar dinheiro (simplificada)
  function formatMoneyValue(value, currency) {
    const num = Number(value) || 0;
    if (currency === 'USD') {
      return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
    return num.toFixed(2).replace(/\./g, ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  // Buscar todos os itens selecionados
  if (typeof window.getAllSelectedItemsForFinalSpecs === 'function') {
    const items = window.getAllSelectedItemsForFinalSpecs() || [];
    
    items.forEach(function(item) {
      const r = item.ref || {};
      const qty = Number(r.QUANTITY || 1);
      const unit = Number(r.SALE || r.PRICE || 0);
      const total = unit * qty;
      const cur = (r.CURRENCY_ID || 'BRL').toUpperCase();
      
      if (cur === 'USD') {
        totalUSD += total;
      } else {
        totalBRL += total;
      }
    });
  }

  // Adicionar variáveis de totais ao template
  values.TotalBRL = totalBRL;
  values.TotalUSD = totalUSD;
  values.TotalBRLFormatado = formatMoneyValue(totalBRL, 'BRL');
  values.TotalUSDFormatado = formatMoneyValue(totalUSD, 'USD');
  values.TotalGeral = totalBRL + totalUSD; // Soma simples (sem conversão de moeda)
  values.TotalGeralFormatado = formatMoneyValue(totalBRL + totalUSD, 'BRL');
  
  // Total geral formatado com ambas as moedas
  let totalGeralTexto = '';
  if (totalBRL > 0) {
    totalGeralTexto += `BRL ${formatMoneyValue(totalBRL, 'BRL')}`;
  }
  if (totalUSD > 0) {
    if (totalGeralTexto) totalGeralTexto += ' + ';
    totalGeralTexto += `USD ${formatMoneyValue(totalUSD, 'USD')}`;
  }
  values.TotalGeralTexto = totalGeralTexto || '0,00';

  // Empresa
  if (window.COMPANY_DATA) {
    const company = window.COMPANY_DATA;
    const CF = window.COMPANY_CUSTOM_FIELDS || {};

    values.CompanyTitle = company.TITLE || company.COMPANY_TITLE || values.CompanyTitle || "";

    if (company.ADDRESS) values.CompanyAddress = company.ADDRESS;
    if (company.ADDRESS_CITY) values.CompanyCity = company.ADDRESS_CITY;
    if (company.ADDRESS_REGION) values.CompanyRegion = company.ADDRESS_REGION;
    if (company.ADDRESS_POSTAL_CODE) values.CompanyPostalCode = company.ADDRESS_POSTAL_CODE;

    if (CF.CNPJ && company[CF.CNPJ]) {
      const cnpj = company[CF.CNPJ];
      values.CompanyCNPJ = typeof cnpj === "string" ? cnpj : (cnpj?.VALUE || cnpj?.value || "");
    }
    if (CF.IE && company[CF.IE]) {
      const ie = company[CF.IE];
      values.CompanyIE = typeof ie === "string" ? ie : (ie?.VALUE || ie?.value || "");
    }
  } else if (deal?.COMPANY_TITLE) {
    values.CompanyTitle = deal.COMPANY_TITLE;
  }

  function buscarResponsavel(cb) {
    const responsavelId = extractUserId(deal?.ASSIGNED_BY_ID);
    if (!responsavelId) return cb();

    BX24.callMethod("user.get", { ID: responsavelId }, (respRes) => {
      const u = (!respRes.error() && respRes.data()?.[0]) ? respRes.data()[0] : null;
      if (u) {
        values.ufCrmResponsavel = [u.NAME, u.LAST_NAME].filter(Boolean).join(" ");
        values.ufCrmResponsavelEmail = u.EMAIL || "";
        values.ufCrmResponsavelPersonalPhone = u.PERSONAL_MOBILE || u.PERSONAL_PHONE || "";
        values.ufCrmResponsavelWorkPhone = u.WORK_PHONE || "";
      }
      cb();
    });
  }

  function buscarSupervisor(cb) {
    const supervisorId = extractUserId(deal?.UF_CRM_1765550733);
    if (!supervisorId) return cb();

    BX24.callMethod("user.get", { ID: supervisorId }, (userRes) => {
      const u = (!userRes.error() && userRes.data()?.[0]) ? userRes.data()[0] : null;
      if (u) {
        values.ufCrmSupervisorNome = [u.NAME, u.LAST_NAME].filter(Boolean).join(" ");
        values.ufCrmSupervisorEmail = u.EMAIL || "";
        values.ufCrmSupervisorPersonalPhone = u.PERSONAL_MOBILE || u.PERSONAL_PHONE || "";
        values.ufCrmSupervisorWorkPhone = u.WORK_PHONE || "";
      }
      cb();
    });
  }

  function buscarGerentePorId(gerenteId, cb) {
    if (!gerenteId) return cb();

    BX24.callMethod("user.get", { ID: gerenteId }, (gerenteRes) => {
      const g = (!gerenteRes.error() && gerenteRes.data()?.[0]) ? gerenteRes.data()[0] : null;
      if (g) {
        values.ufCrmGerenteResponsavel = [g.NAME, g.LAST_NAME].filter(Boolean).join(" ");
        values.ufCrmGerenteResponsavelEmail = g.EMAIL || "";
        values.ufCrmGerenteResponsavelPersonalPhone = g.PERSONAL_MOBILE || g.PERSONAL_PHONE || "";
        values.ufCrmGerenteResponsavelWorkPhone = g.WORK_PHONE || "";
      }
      cb();
    });
  }

  function buscarGerenteDoResponsavel(cb) {
    const responsavelId = extractUserId(deal?.ASSIGNED_BY_ID);
    if (!responsavelId) return cb();

    BX24.callMethod("user.get", { ID: responsavelId }, (respRes) => {
      const responsavel = (!respRes.error() && respRes.data()?.[0]) ? respRes.data()[0] : null;
      if (!responsavel) return cb();

      // 1) tenta via UF_* do usuário
      const gerenteId =
        extractUserId(responsavel.UF_HEAD_ID) ||
        extractUserId(responsavel.UF_MANAGER_ID) ||
        extractUserId(responsavel.UF_CRM_MANAGER_ID);

      if (gerenteId) return buscarGerentePorId(gerenteId, cb);

      // 2) fallback via departamento
      const departmentId = extractUserId(responsavel.UF_DEPARTMENT);
      if (!departmentId) return cb();

      BX24.callMethod("department.get", { ID: departmentId }, (deptRes) => {
        if (deptRes.error()) return cb();

        const list = deptRes.data() || [];
        const dept = Array.isArray(list) ? list[0] : list;

        const headId = extractUserId(dept?.UF_HEAD);
        if (headId) return buscarGerentePorId(headId, cb);

        cb();
      });
    });
  }

  // Função para buscar e preencher controle de proposta
  async function buscarControleProposta() {
    try {
      const dealId = deal?.ID || dealIdForUpload;
      if (!dealId) {
        dlog("[Controle Proposta] dealId não disponível, pulando busca de versões");
        return;
      }

      dlog("[Controle Proposta] Buscando versões para dealId:", dealId, "quoteId:", quoteId);

      // Busca todas as versões (SEM filtrar por quoteId para pegar TODAS as versões do negócio)
      const elements = await getAllVersionsFromList(dealId, null);
      
      console.log("[Controle Proposta] Elementos encontrados na busca:", elements.length, elements);

      // Monta as linhas da tabela
      let rows = await buildProposalControlRows(elements);
      
      console.log("[Controle Proposta] Linhas montadas ANTES de adicionar nova:", rows.length, rows);

      // Verifica se deve criar nova versão
      // Usa proposalAlteracao como descrição da alteração
      const alteracaoTexto = (clientOpts.proposalAlteracao || "").trim();
      const shouldCreateNewVersion = alteracaoTexto !== "";

      if (shouldCreateNewVersion) {
        dlog("[Controle Proposta] Criando nova versão...");

        // Calcula próxima versão
        const nextVersion = calculateNextVersion(elements);

        // Busca nome do autor atual
        const currentUser = window.CURRENT_USER || null;
        let autorNome = "";
        if (currentUser && currentUser.ID) {
          autorNome = await getUserName(currentUser.ID);
        }

        // Cria linha para nova versão (será adicionada no topo)
        const now = new Date();
        const day = String(now.getDate()).padStart(2, "0");
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const year = now.getFullYear();
        const dataFormatada = `${day}/${month}/${year}`;

        const newRow = {
          DATA: dataFormatada,
          VERSAO: String(nextVersion),
          AUTOR: autorNome || "",
          ALTERACAO: alteracaoTexto,
        };

        // Adiciona no final do array (será ordenado depois)
        rows.push(newRow);
        
        // Reordena após adicionar nova versão (ascendente: 1, 2, 3...)
        rows.sort((a, b) => {
          const vA = Number(a.VERSAO) || 0;
          const vB = Number(b.VERSAO) || 0;
          return vA - vB;
        });

        // Salva a nova versão na lista (assíncrono, não bloqueia geração do documento)
        console.log("[Controle Proposta] Salvando nova versão com:", {
          dealId: dealId,
          quoteId: quoteId,
          nextVersion: nextVersion,
          alteracaoTexto: alteracaoTexto,
          autorNome: autorNome
        });
        
        saveNewVersion(dealId, quoteId, nextVersion, alteracaoTexto, autorNome)
          .then((elementId) => {
            dlog("[Controle Proposta] Nova versão salva com sucesso, ID:", elementId);
            console.log("[Controle Proposta] Versão salva - Deal ID:", dealId, "Quote ID:", quoteId, "Versão:", nextVersion);
          })
          .catch((error) => {
            console.warn("[Controle Proposta] Erro ao salvar nova versão (não crítico):", error);
          });
      }

      // Garantir que todos os valores sejam strings (não objetos)
      const rowsForTemplate = rows.map(row => {
        return {
          DATA: String(row.DATA || "").trim(),
          VERSAO: String(row.VERSAO || "").trim(),
          AUTOR: String(row.AUTOR || "").trim(),
          ALTERACAO: String(row.ALTERACAO || "").trim()
        };
      });

      // Adiciona ao values para o template
      // Tentar múltiplas formas de passar os dados para compatibilidade
      values.ProposalControl = rowsForTemplate;
      
      // Alternativa 1: Passar como string formatada (caso o Bitrix não suporte arrays)
      if (rowsForTemplate.length > 0) {
// compacta, profissional e ocupa pouco espaço
const versoesTexto = rowsForTemplate.map((r) => {
  const autor = (r.AUTOR || "").replace(/\s+/g, " ").trim();
  const alteracao = (r.ALTERACAO || "").replace(/\s+/g, " ").trim();

  // corta se for muito grande
  const alteracaoCurta =
    alteracao.length > 160 ? alteracao.slice(0, 160) + "..." : alteracao;

  return `Versão ${r.VERSAO} | ${r.DATA} | ${autor}\r\n${alteracaoCurta}`;
}).join("\r\n\r\n");

values.ProposalControlTexto = versoesTexto;

        // ✅ Envia SOMENTE as linhas (<tr>...</tr>) para o template montar a tabela
const proposalControlRowsHtml = rowsForTemplate.map((row, idx) => {
  const bgColor = idx % 2 === 0 ? "#ffffff" : "#e0f2fe";
  const borderColor = "#bfdbfe";

  return `
    <tr style="background-color:${bgColor};">
      <td style="padding:10px 12px;border:1px dotted ${borderColor};color:#1f2937;font-size:12px;">
        ${esc(row.DATA || "—")}
      </td>
      <td style="padding:10px 12px;border:1px dotted ${borderColor};color:#1f2937;font-size:12px;">
        ${esc(row.VERSAO || "—")}
      </td>
      <td style="padding:10px 12px;border:1px dotted ${borderColor};color:#1f2937;font-size:12px;">
        ${esc(row.AUTOR || "—")}
      </td>
      <td style="padding:10px 12px;border:1px dotted ${borderColor};color:#1f2937;font-size:12px;">
        ${esc(row.ALTERACAO || "—")}
      </td>
    </tr>
  `;
}).join("");

// ✅ novo campo que o template vai usar
values.ProposalControlRows = proposalControlRowsHtml;

      }

      console.log("[Controle Proposta] Tabela preenchida com", rowsForTemplate.length, "versões");
      console.log("[Controle Proposta] Dados para o template:", JSON.stringify(rowsForTemplate, null, 2));
      
      dlog("[Controle Proposta] Tabela preenchida com", rowsForTemplate.length, "versões");
    } catch (error) {
      console.warn("[Controle Proposta] Erro ao buscar versões (não crítico):", error);
      // Em caso de erro, deixa vazio (não quebra a geração do documento)
      values.ProposalControl = [];
    }
  }

  // Engenharia + responsável + gerente + supervisor + controle proposta -> cria doc
  const runCreate = async () => {
    // Busca controle de proposta antes de criar o documento
    await buscarControleProposta();
    createDocumentWithValues(templateId, entityTypeId, entityId, values, dealIdForUpload, quoteId);
  };

  if (deal?.ID) {
    buscarDadosEngenharia(deal.ID)
      .then((eng) => {
        if (eng) {
          values.ufCrmEngStageId = eng.stageId || "";
          values.ufCrmEngRespNome = eng.responsavelNome || "";
          values.ufCrmEngRespEmail = eng.responsavelEmail || "";
          values.ufCrmEngRespPersonalPhone = eng.responsavelPersonalPhone || "";
          values.ufCrmEngRespWorkPhone = eng.responsavelWorkPhone || "";
        }

        buscarResponsavel(() => {
          buscarGerenteDoResponsavel(() => {
            buscarSupervisor(runCreate);
          });
        });
      })
      .catch(() => {
        buscarResponsavel(() => {
          buscarGerenteDoResponsavel(() => {
            buscarSupervisor(runCreate);
          });
        });
      });
  } else {
    buscarResponsavel(() => {
      buscarGerenteDoResponsavel(() => {
        buscarSupervisor(runCreate);
      });
    });
  }
}

/* ============================================================
   createDocumentWithValues + fetchMetaAndUpload
   ============================================================ */
function createDocumentWithValues(templateId, entityTypeId, entityId, values, dealIdForUpload, quoteId) {
  // logs grandes só se DEBUG=true
  dlog("Valores para template:", values);

  // Log detalhado para ProposalControl
  console.log("═══════════════════════════════════════════════════════");
  console.log("[Document Generator] 📋 Valores sendo enviados ao template:");
  console.log("═══════════════════════════════════════════════════════");
  console.log("  - ProposalControl existe?", "ProposalControl" in values);
  console.log("  - Tipo:", Array.isArray(values.ProposalControl) ? "Array" : typeof values.ProposalControl);
  if (Array.isArray(values.ProposalControl)) {
    console.log("  - Total de versões:", values.ProposalControl.length);
    if (values.ProposalControl.length > 0) {
      console.log("  ✅ Primeira versão:", values.ProposalControl[0]);
      console.log("  ✅ JSON completo:", JSON.stringify(values.ProposalControl, null, 2));
    } else {
      console.log("  ⚠️ ProposalControl está VAZIO!");
    }
  } else if (values.ProposalControl) {
    console.log("  ⚠️ ProposalControl não é um array! Tipo:", typeof values.ProposalControl);
    console.log("  ⚠️ Valor:", values.ProposalControl);
  } else {
    console.log("  ⚠️ ProposalControl não existe em values!");
  }
  console.log("═══════════════════════════════════════════════════════");
  console.log("✅ ProposalControlRows existe?", "ProposalControlRows" in values);
  console.log("✅ ProposalControlRows tamanho:", (values.ProposalControlRows || "").length);
  console.log("✅ ProposalControlRows preview:", (values.ProposalControlRows || "").slice(0, 200));
  
  console.log("═══════════════════════════════════════════════════════");
  console.log("📝 ProposalControlTexto existe?", "ProposalControlTexto" in values);
  if ("ProposalControlTexto" in values) {
    console.log("✅ ProposalControlTexto tamanho:", (values.ProposalControlTexto || "").length);
    console.log("✅ ProposalControlTexto preview:", (values.ProposalControlTexto || "").slice(0, 300));
  } else {
    console.log("⚠️ ProposalControlTexto NÃO existe em values!");
  }


  BX24.callMethod(
    
    "crm.documentgenerator.document.add",
    { templateId, entityTypeId, entityId, values },
    (resDoc) => {
      if (resDoc.error()) {
        const el = document.getElementById("quote-result");
        if (el) el.innerText = "Proposta criada (ID " + quoteId + "), mas erro ao gerar o documento: " + resDoc.error();
        return;
      }

      const data = resDoc.data();
      const docId = data.document ? data.document.id : data.id;
      fetchMetaAndUpload(docId, dealIdForUpload, quoteId);
    }
  );
}

function fetchMetaAndUpload(docId, dealId, quoteId) {
  const quoteResultEl = document.getElementById("quote-result");

  BX24.callMethod("crm.documentgenerator.document.get", { id: docId }, (getRes) => {
    if (getRes.error()) {
      if (quoteResultEl) {
        quoteResultEl.innerText = "Documento gerado (ID " + docId + "), mas não consegui pegar metadados: " + getRes.error();
        quoteResultEl.style.background = "#fff3cd";
        quoteResultEl.style.color = "#856404";
      }
      return;
    }

    BX24.callMethod(
      "crm.documentgenerator.document.enablepublicurl",
      { id: docId, status: 1 },
      (pubRes) => {
        if (pubRes.error()) {
          if (quoteResultEl) {
            quoteResultEl.innerText = "Documento gerado, mas não consegui habilitar link público: " + pubRes.error();
            quoteResultEl.style.background = "#fff3cd";
            quoteResultEl.style.color = "#856404";
          }
          return;
        }

        const d = pubRes.data().document || pubRes.data();
        const publicUrl = d.publicUrl || d.public_url;

        if (publicUrl) {
          if (quoteResultEl) {
            quoteResultEl.innerHTML = `
              <div style="padding:12px;border-radius:8px;background:#e8f5e9;color:#2e7d32;">
                <div style="margin-bottom:10px;font-weight:600;">
                  ✅ Proposta criada (ID ${quoteId}) e documento gerado (ID ${docId})
                </div>
                <a href="${publicUrl}" target="_blank"
                   style="display:inline-block;padding:10px 20px;background:#4caf50;color:white;text-decoration:none;border-radius:6px;font-weight:600;text-align:center;">
                  📄 Abrir documento
                </a>
              </div>
            `;
            quoteResultEl.style.background = "#e8f5e9";
            quoteResultEl.style.color = "#2e7d32";
          }
          console.log("Link público do documento:", publicUrl);
        } else {
          if (quoteResultEl) {
            quoteResultEl.innerText =
              "Proposta criada (ID " +
              quoteId +
              ") e documento gerado (ID " +
              docId +
              "), mas não foi possível obter o link público.";
            quoteResultEl.style.background = "#fff3cd";
            quoteResultEl.style.color = "#856404";
          }
        }
      }
    );
  });
}

/* ============================================================
   logBx24Error (mantido - grande, mas útil)
   ============================================================ */
function logBx24Error(context, res, extra) {
  const deal = window.SELECTED_DEAL || SELECTED_DEAL || {};
  const clientOpts = window.CLIENT_OPTIONS || CLIENT_OPTIONS || {};
  const company = window.COMPANY_DATA || {};
  const contact = window.CONTACT_DATA || {};
  const appState = window.AppState || {};

  const selectedProducts =
    appState.SELECTED_PRODUCTS || window.SELECTED_PRODUCTS || SELECTED_PRODUCTS || {};
  const selectedServices =
    appState.SELECTED_SERVICES_CATALOG ||
    window.SELECTED_SERVICES_CATALOG ||
    SELECTED_SERVICES_CATALOG ||
    {};
  const manualServices =
    appState.MANUAL_SERVICES || window.MANUAL_SERVICES || MANUAL_SERVICES || [];

  function extractCNPJ(value) {
    if (!value) return "";
    if (typeof value === "string") return value;
    if (typeof value === "object") return value.VALUE || value.value || "";
    return String(value || "");
  }

  function extractAddress(company) {
    return {
      cep: company.ADDRESS_POSTAL_CODE || "",
      endereco: company.ADDRESS || "",
      endereco_numero: "",
      bairro: company.ADDRESS_PROVINCE || "",
      cidade: company.ADDRESS_CITY || "",
      estado: (company.ADDRESS_REGION || "").toUpperCase().slice(0, 2) || "",
      codigo_pais: "1058",
      email: "",
    };
  }

  function determineProposalType() {
    const hasProducts = Object.keys(selectedProducts).length > 0;
    const hasServices = Object.keys(selectedServices).length > 0 || manualServices.length > 0;
    if (hasProducts && hasServices) return "PRODUTO-SOFTWARE";
    if (hasServices) return "SOFTWARE";
    return "PRODUTO";
  }

  const produtos = [];

  Object.keys(selectedProducts).forEach((id) => {
    const p = selectedProducts[id];
    if (!p) return;
    produtos.push({
      codigo: (p.PARTNUMBER || String(p.ID || "")).trim(),
      descricao: (p.NAME || "").trim() || "-",
      natureza: (p.ITEM_TYPE || "HW").toUpperCase(),
      qtd: Number(p.QUANTITY || 1),
      valor_unitario: Number(p.SALE || p.PRICE || 0),
      unidade: "UN",
      ncm: (p.NCM || "").trim(),
    });
  });

  Object.keys(selectedServices).forEach((id) => {
    const s = selectedServices[id];
    if (!s) return;
    produtos.push({
      codigo: (s.PARTNUMBER || String(s.ID || "")).trim(),
      descricao: (s.NAME || "").trim() || "-",
      natureza: (s.ITEM_TYPE || "SRV").toUpperCase(),
      qtd: Number(s.QUANTITY || 1),
      valor_unitario: Number(s.SALE || s.PRICE || 0),
      unidade: "UN",
      ncm: (s.NCM || "").trim(),
    });
  });

  manualServices.forEach((s) => {
    if (!s || !s.NAME) return;
    produtos.push({
      codigo: "",
      descricao: (s.NAME || "").trim(),
      natureza: "SRV",
      qtd: Number(s.QUANTITY || 1),
      valor_unitario: Number(s.SALE || s.PRICE || 0),
      unidade: "UN",
      ncm: "",
    });
  });

  const companyCNPJ = extractCNPJ(company[window.COMPANY_CUSTOM_FIELDS?.CNPJ]);
  const companyAddress = extractAddress(company);

  console.groupCollapsed(`❌ [${context}] Erro no Bitrix24 API`);
  console.log("📋 Resposta completa (res):", res);
  console.log("🔴 Erro (res.error()):", res.error());
  console.log("📦 Dados (res.data()):", res.data());

  if (extra?.params) console.log("📤 Parâmetros enviados:", extra.params);
  if (extra?.fields) console.log("📋 Campos montados:", extra.fields);
  if (extra?.item) console.log("📦 Item:", extra.item);
  if (extra?.dealId) console.log("💼 Deal ID:", extra.dealId);
  if (extra?.quoteId) console.log("📄 Quote ID:", extra.quoteId);

  console.log("🧾 Contexto:", {
    type: determineProposalType(),
    cliente: {
      cnpj: companyCNPJ,
      razao: company.TITLE || company.COMPANY_TITLE || "",
      email: contact.EMAIL || (Array.isArray(contact.EMAIL) && contact.EMAIL[0]?.VALUE) || "",
      endereco: companyAddress,
    },
    produtos,
    clientOpts,
    deal: { ID: deal.ID, ASSIGNED_BY_ID: deal.ASSIGNED_BY_ID },
  });

  console.groupEnd();
}
