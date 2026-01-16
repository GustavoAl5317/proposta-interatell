// js/deals.js

// Cache para evitar chamadas duplicadas da API
window.LAST_SENT_CNPJ_BY_DEAL = window.LAST_SENT_CNPJ_BY_DEAL || {};

// IDs do negócio e empresa selecionados (para uso quando Step Cliente for exibido)
window.SELECTED_DEAL_ID = window.SELECTED_DEAL_ID || null;
window.SELECTED_COMPANY_ID = window.SELECTED_COMPANY_ID || null;

// Carrega o usuário atual se ainda não estiver disponível
function ensureCurrentUser(cb) {
  if (window.CURRENT_USER && window.CURRENT_USER.ID) {
    cb(window.CURRENT_USER);
    return;
  }

  BX24.callMethod("user.current", {}, function (res) {
    if (res.error()) {
      console.warn("Erro ao carregar usuário atual:", res.error());
      cb(null);
      return;
    }
    window.CURRENT_USER = res.data();
    cb(window.CURRENT_USER);
  });
}

// Definir e expor loadDeals imediatamente
window.loadDeals = function loadDeals(filterText) {
  const dealListEl = document.getElementById("deal-list");
  if (!dealListEl) {
    console.error("[loadDeals] Elemento deal-list não encontrado!");
    return;
  }

  console.log("[loadDeals] Carregando negócios...", filterText || "(sem filtro)");
  dealListEl.innerHTML = "Carregando negócios...";

  ensureCurrentUser(function (user) {
    const filter = {};

    // ✅ garante: só meus negócios
    const uid = user && user.ID ? Number(user.ID) : null;
    if (uid) filter["=ASSIGNED_BY_ID"] = uid;

    // filtro por título
    if (filterText && filterText.trim() !== "")
      filter["%TITLE"] = filterText.trim();

    // etapas desejadas
    filter["=STAGE_ID"] = ["PREPAYMENT_INVOICE", "EXECUTING"];

    BX24.callMethod(
      "crm.deal.list",
      {
        filter,
        order: { DATE_CREATE: "DESC" },
        select: [
          "ID",
          "TITLE",
          "OPPORTUNITY",
          "CURRENCY_ID",
          "CONTACT_ID",
          "COMPANY_ID",
          "STAGE_ID",
          "CATEGORY_ID",
        ],
      },
      function (res) {
        if (res.error()) {
          dealListEl.innerHTML =
            "Erro ao carregar negócios: " + res.error();
          return;
        }

        const deals = res.data() || [];
        console.log("[loadDeals] Negócios encontrados:", deals.length);
        
        if (!deals.length) {
          dealListEl.innerHTML = "Nenhum negócio encontrado nessas etapas.";
          return;
        }

        let html = "";
        
        deals.forEach(function (d) {
          html +=
            "" +
            '<div class="deal-item" data-id="' +
            d.ID +
            '">' +
            '<div class="deal-title">#' +
            d.ID +
            " - " +
            (d.TITLE || "(sem título)") +
            "</div>" +
            '<div class="deal-meta">Valor: ' +
            (d.OPPORTUNITY || 0) +
            " " +
            (d.CURRENCY_ID || "") +
            "</div>" +
            '<div class="deal-meta">Stage: ' +
            (d.STAGE_ID || "-") +
            "</div>" +
            "</div>";
        });

        dealListEl.innerHTML = html;
        console.log("[loadDeals] HTML gerado, total de itens:", dealListEl.querySelectorAll(".deal-item").length);

        dealListEl.querySelectorAll(".deal-item").forEach(function (el) {
          el.addEventListener("click", function () {
            const id = this.getAttribute("data-id");
            if (id) {
            dealListEl
              .querySelectorAll(".deal-item")
              .forEach((e) => e.classList.remove("active"));
            this.classList.add("active");
            selectDeal(id);
            }
          });
        });
      }
    );
  });
};

function selectDeal(dealId) {
  const statusBar = document.getElementById("status-bar");
  if (statusBar) statusBar.innerText = "Carregando negócio #" + dealId + "...";

  BX24.callMethod(
    "crm.deal.get",
    {
      id: dealId,
      select: [
        "ID",
        "TITLE",
        "OPPORTUNITY",
        "CURRENCY_ID",
        "CONTACT_ID",
        "COMPANY_ID",
        "STAGE_ID",
        "CATEGORY_ID",
        "ASSIGNED_BY_ID",
        "UF_CRM_1765550733",
      ],
    },
    function (res) {
      if (res.error()) {
        if (statusBar)
          statusBar.innerText = "Erro ao carregar negócio: " + res.error();
        return;
      }

      window.SELECTED_DEAL = res.data();

      const dealTitle = document.getElementById("deal-title");
      const dealIdEl = document.getElementById("deal-id");
      const dealOpp = document.getElementById("deal-opportunity");

      if (dealTitle) dealTitle.innerText = window.SELECTED_DEAL.TITLE || "-";
      if (dealIdEl) dealIdEl.innerText = window.SELECTED_DEAL.ID || "-";
      if (dealOpp) {
        dealOpp.innerText =
          (window.SELECTED_DEAL.OPPORTUNITY || 0) +
          " " +
          (window.SELECTED_DEAL.CURRENCY_ID || "");
      }

      if (statusBar) statusBar.innerText = "Negócio carregado.";

      // Limpar cache de CNPJ quando seleciona um novo negócio
      // Isso garante que ao voltar para um negócio, os dados sejam buscados novamente
      const cacheKey = String(dealId);
      if (window.LAST_SENT_CNPJ_BY_DEAL[cacheKey]) {
        console.log("[DEAL] Limpando cache de CNPJ para deal:", dealId);
        delete window.LAST_SENT_CNPJ_BY_DEAL[cacheKey];
      }

      if (typeof window.resetClientEntities === "function") {
        window.resetClientEntities();
      } else {
        window.COMPANY_DATA = null;
        window.CONTACT_DATA = null;
        window.CLIENT_OPTIONS = {
          faturamentoUF: "SP",
          isentoICMS: false,
          hasProducts: true,
          hasServices: true,
        };
      }

      const dealCompany = document.getElementById("deal-company");
      if (dealCompany) {
        dealCompany.innerText = window.SELECTED_DEAL.COMPANY_ID
          ? "ID " + window.SELECTED_DEAL.COMPANY_ID
          : "—";
      }

      let pending = 0;

      if (window.SELECTED_DEAL.COMPANY_ID) {
        pending++;

        // Monta lista de campos customizados para solicitar
        const customFields = [];
        if (window.COMPANY_CUSTOM_FIELDS) {
          if (window.COMPANY_CUSTOM_FIELDS.CNPJ)
            customFields.push(window.COMPANY_CUSTOM_FIELDS.CNPJ);
          if (window.COMPANY_CUSTOM_FIELDS.IE)
            customFields.push(window.COMPANY_CUSTOM_FIELDS.IE);
        }
        // Campos de isenção
        if (
          window.COMPANY_ISENTO_FIELDS &&
          Array.isArray(window.COMPANY_ISENTO_FIELDS)
        ) {
          customFields.push(...window.COMPANY_ISENTO_FIELDS);
        }

        // Campos padrão + customizados
        const selectFields = [
          "ID",
          "TITLE",
          "COMPANY_TITLE",
          "ADDRESS",
          "ADDRESS_CITY",
          "ADDRESS_REGION",
          "ADDRESS_POSTAL_CODE",
          "ADDRESS_PROVINCE",
          ...customFields,
        ];

        BX24.callMethod(
          "crm.company.get",
          {
            id: window.SELECTED_DEAL.COMPANY_ID,
            select: selectFields,
          },
          function (cRes) {
            if (!cRes.error()) {
              window.COMPANY_DATA = cRes.data();

              // Garante que os dados sejam atualizados imediatamente (step1-deal-client.js)
              if (typeof window.prefillClientOptionsFromCompany === "function") {
                window.prefillClientOptionsFromCompany(window.COMPANY_DATA);
              }

              // ✅ Salvar IDs para uso quando Step Cliente for exibido
              window.SELECTED_DEAL_ID = Number(dealId);
              window.SELECTED_COMPANY_ID = Number(window.SELECTED_DEAL.COMPANY_ID);

              // ⚠️ Não buscar Hub aqui (o Step Cliente chama)
              // verificarIEAutomaticamente(window.COMPANY_DATA); // desativado por padrão
            } else {
              console.error("Erro ao carregar empresa:", cRes.error());
            }
            if (--pending <= 0) afterDealEntitiesLoaded();
          }
        );
      }

      if (window.SELECTED_DEAL.CONTACT_ID) {
        pending++;
        BX24.callMethod(
          "crm.contact.get",
          { id: window.SELECTED_DEAL.CONTACT_ID },
          function (ctRes) {
            if (!ctRes.error()) {
              window.CONTACT_DATA = ctRes.data();
            }
            if (--pending <= 0) afterDealEntitiesLoaded();
          }
        );
      }

      if (pending === 0) {
        afterDealEntitiesLoaded();
      }

      // Ir para o Step 5 (Versão) primeiro quando selecionar um negócio
      if (typeof window.showStep === "function") window.showStep(5);
    }
  );
}

/**
 * Função chamada quando o usuário entra no Step Cliente
 * Busca CNPJ via Requisites e atualiza com dados da API do Hub
 */
function onEnterStepCliente() {
  console.log("[CLIENTE] Entrou no step cliente → iniciando busca CNPJ e Hub");

  // Validar se temos os IDs necessários
  const dealId = window.SELECTED_DEAL_ID;
  const companyId = window.SELECTED_COMPANY_ID;

  if (!dealId || !companyId) {
    console.warn(
      "[CLIENTE] ⚠️ Deal ID ou Company ID não disponíveis. Deal:",
      dealId,
      "Company:",
      companyId
    );
    return;
  }

  console.log("[CLIENTE] Deal ID:", dealId, "Company ID:", companyId);

  // Buscar CNPJ via Requisites
  fetchCompanyCNPJFromRequisite(companyId, dealId, function (cnpj) {
    if (!cnpj || String(cnpj).length !== 14) {
      console.warn(
        "[CLIENTE] ⚠️ CNPJ não encontrado ou inválido. Não será possível atualizar com dados do Hub."
      );
      return;
    }

    console.log("[CNPJ] ✅ Achou CNPJ via RQ_VAT_ID:", cnpj);

    // Chamar API do Hub e atualizar Step Cliente
    atualizarStepClienteComAPIHub(cnpj, dealId);
  });
}

/**
 * Busca CNPJ da empresa via Requisites (bloco "Razão Social / CNPJ")
 * @param {number} companyId - ID da empresa
 * @param {number} dealId - ID do negócio (para cache)
 * @param {function} callback - Callback com o CNPJ encontrado (ou null)
 */
function fetchCompanyCNPJFromRequisite(companyId, dealId, callback) {
  if (!companyId || !dealId) {
    console.log("[CNPJ] companyId ou dealId não fornecido");
    if (callback) callback(null);
    return;
  }

  console.log(
    "[CNPJ] Buscando CNPJ via Requisites para companyId:",
    companyId,
    "dealId:",
    dealId
  );

  BX24.callMethod(
    "crm.requisite.list",
    {
      filter: {
        "=ENTITY_TYPE_ID": 4, // 4 = Company (empresa)
        "=ENTITY_ID": Number(companyId),
      },
      select: ["ID", "RQ_VAT_ID"],
      order: { ID: "ASC" },
    },
    function (res) {
      if (res.error()) {
        console.warn("[CNPJ] Erro ao buscar requisites:", res.error());
        if (callback) callback(null);
        return;
      }

      const requisites = res.data() || [];
      console.log("[CNPJ] Requisites encontrados:", requisites.length);

      // Procurar o primeiro requisite com RQ_VAT_ID preenchido
      let cnpj = null;
      for (let i = 0; i < requisites.length; i++) {
        const req = requisites[i];
        const rqInn = req.RQ_VAT_ID;

        console.log(
          "[CNPJ] Requisite #" + req.ID + " - RQ_VAT_ID bruto:",
          rqInn
        );

        if (rqInn) {
          // Normalizar para apenas dígitos
          const cnpjNormalizado = String(rqInn).replace(/\D/g, "");
          console.log("[CNPJ] CNPJ normalizado:", cnpjNormalizado);

          // Validar 14 dígitos
          if (cnpjNormalizado.length === 14) {
            cnpj = cnpjNormalizado;
            console.log("[CNPJ] ✅ CNPJ válido encontrado:", cnpj);
            break;
          } else {
            console.log(
              "[CNPJ] ⚠️ RQ_VAT_ID não tem 14 dígitos:",
              cnpjNormalizado.length
            );
          }
        }
      }

      if (!cnpj) {
        console.log("[CNPJ] ❌ Nenhum CNPJ válido encontrado nos requisites");
      }

      if (callback) callback(cnpj);
    }
  );
}

/**
 * Extrai IE do payload do Hub (json completo ou json.result)
 * Regras:
 * 1) prioridade: inscricoes_estaduais.ie_uf_origem
 * 2) senão: alguma outras_ies com ativado === '1'
 * 3) senão: vazio (isento)
 */
/**
 * Atualiza o Step Cliente com dados da API do Hub do Desenvolvedor
 * @param {string} cnpj - CNPJ normalizado (14 dígitos)
 * @param {number} dealId - ID do negócio (para cache)
 */
function atualizarStepClienteComAPIHub(cnpj, dealId) {
  if (!cnpj || String(cnpj).length !== 14) {
    console.warn("[HUB] CNPJ inválido para consulta:", cnpj);
    return;
  }

  const cacheKey = String(dealId);
  // Verificar cache: se já foi consultado E temos COMPANY_DATA atualizado, apenas atualizar exibição
  // Caso contrário, buscar novamente (pode ter mudado de negócio ou dados não estão atualizados)
  if (window.LAST_SENT_CNPJ_BY_DEAL[cacheKey] === cnpj && window.COMPANY_DATA) {
    // Verificar se COMPANY_DATA tem os dados do Hub (IE no campo customizado ou endereço completo)
    const temDadosHub = (window.COMPANY_CUSTOM_FIELDS?.IE && window.COMPANY_DATA[window.COMPANY_CUSTOM_FIELDS.IE]) ||
                        (window.COMPANY_DATA.ADDRESS && window.COMPANY_DATA.ADDRESS_CITY);
    
    if (temDadosHub) {
      console.log(
        "[HUB] CNPJ já foi consultado para este deal e dados estão atualizados, apenas atualizando exibição:",
        cnpj
      );
      // Apenas atualizar exibição, não buscar novamente
      atualizarStepClienteExibicao();
      // Tentar preencher formulário também com dados existentes
      const dataFromCompany = {
        cnpj: cnpj,
        razao_social: window.COMPANY_DATA.TITLE || '',
        nome_fantasia: window.COMPANY_DATA.COMPANY_TITLE || '',
        cep: window.COMPANY_DATA.ADDRESS_POSTAL_CODE || '',
        logradouro: window.COMPANY_DATA.ADDRESS || '',
        bairro: window.COMPANY_DATA.ADDRESS_PROVINCE || '',
        municipio: window.COMPANY_DATA.ADDRESS_CITY || '',
        uf: window.COMPANY_DATA.ADDRESS_REGION || '',
        ie: window.COMPANY_CUSTOM_FIELDS?.IE ? window.COMPANY_DATA[window.COMPANY_CUSTOM_FIELDS.IE] || '' : ''
      };
      preencherFormularioCadastroComRetry(dataFromCompany);
      return; // Não buscar novamente
    } else {
      console.log("[HUB] ⚠️ Cache encontrado mas dados do Hub não estão completos, buscando novamente");
      // Limpar cache para forçar busca
      delete window.LAST_SENT_CNPJ_BY_DEAL[cacheKey];
    }
  }

  const hubUrl = window.HUB_API_URL;

  if (!hubUrl || typeof hubUrl !== "string" || hubUrl.trim() === "") {
    console.error("[HUB] ❌ HUB_API_URL não definido. Abortando chamada.");
    atualizarStepClienteComDadosBitrix();
    return;
  }

  if (
    hubUrl.includes("cdn.bitrix24.com.br") ||
    hubUrl.endsWith(".js") ||
    hubUrl.endsWith(".html") ||
    (hubUrl.endsWith(".json") && !hubUrl.includes("/cnpj-lookup"))
  ) {
    console.error("[HUB] ❌ URL inválida (CDN ou arquivo estático):", hubUrl);
    atualizarStepClienteComDadosBitrix();
    return;
  }

  console.log("═══════════════════════════════════════════════════════");
  console.log("[HUB] Enviando requisição para API do Hub do Desenvolvedor");
  console.log("[HUB] CNPJ:", cnpj);
  console.log("[HUB] Deal ID:", dealId);
  console.log("[HUB] URL do backend (frontend → backend):", hubUrl);
  console.log("[HUB] Payload enviado:", { cnpj: cnpj });
  console.log("═══════════════════════════════════════════════════════");

  postJSON(hubUrl, { cnpj: cnpj }, function (err, json) {
    if (err) {
      console.error("[HUB] ❌ Erro ao consultar API:", err);
      atualizarStepClienteComDadosBitrix();
      return;
    }

    if (json && json.error) {
      console.error("[HUB] ❌ Erro retornado pela API:", json.error);
      atualizarStepClienteComDadosBitrix();
      return;
    }

    const data = json.data || json;

    // IE vem pronta do backend
    const ieExtraida = data.ie || '';
    

    console.log("[HUB] ✅ Resposta recebida da API");
    console.log("[HUB] Status:", data.status || data.return || "OK");
    console.log("[HUB] Razão Social:", data.razao_social || data.nome || "—");
    console.log("[HUB] IE (extraída):", ieExtraida || "Não possui");

    // Atualizar cache
    window.LAST_SENT_CNPJ_BY_DEAL[cacheKey] = cnpj;

    // Garantir CNPJ no data para preenchimento de formulário
    data.cnpj = cnpj;

    // Atualizar COMPANY_DATA (memória) para o Step Cliente (fonte única de verdade)
    if (window.COMPANY_DATA) {
      // principais
      if (data.razao_social || data.nome)
        window.COMPANY_DATA.TITLE = data.razao_social || data.nome;

      if (data.nome_fantasia || data.fantasia)
        window.COMPANY_DATA.COMPANY_TITLE = data.nome_fantasia || data.fantasia;

      if (data.cep) window.COMPANY_DATA.ADDRESS_POSTAL_CODE = data.cep;
      if (data.logradouro) window.COMPANY_DATA.ADDRESS = data.logradouro;
      if (data.bairro) window.COMPANY_DATA.ADDRESS_PROVINCE = data.bairro;
      if (data.municipio || data.cidade)
        window.COMPANY_DATA.ADDRESS_CITY = data.municipio || data.cidade;
      if (data.uf) window.COMPANY_DATA.ADDRESS_REGION = data.uf;

      // CNPJ em campo customizado (se mapeado)
      if (window.COMPANY_CUSTOM_FIELDS?.CNPJ) {
        window.COMPANY_DATA[window.COMPANY_CUSTOM_FIELDS.CNPJ] = cnpj;
      }

      // IE em campo customizado (se mapeado)
      if (window.COMPANY_CUSTOM_FIELDS?.IE) {
        window.COMPANY_DATA[window.COMPANY_CUSTOM_FIELDS.IE] = ieExtraida || "";
      }
    }

    // Atualizar Step Cliente (campos de exibição cli-*) via step1-deal-client.js
    atualizarStepClienteExibicao();

    // Preencher formulário de cadastro (cad-*) se existir (com retry)
    preencherFormularioCadastroComRetry(data);
  });
}

/**
 * Atualiza Step Cliente com dados do Bitrix (fallback)
 */
function atualizarStepClienteComDadosBitrix() {
  if (window.COMPANY_DATA && typeof window.preencherCadastroEmpresaFromBitrix === "function") {
    window.preencherCadastroEmpresaFromBitrix(window.COMPANY_DATA);
    console.log("[CLIENTE] Step Cliente atualizado com dados do Bitrix (fallback)");
  } else if (window.COMPANY_DATA && typeof preencherCadastroEmpresaFromBitrix === "function") {
    preencherCadastroEmpresaFromBitrix(window.COMPANY_DATA);
    console.log("[CLIENTE] Step Cliente atualizado com dados do Bitrix (fallback, sem window)");
  }

  // Mesmo no fallback, tenta atualizar os campos de exibição do Step Cliente
  atualizarStepClienteExibicao();
}

/**
 * Atualiza campos de exibição do Step Cliente (cli-*)
 * Fonte única: window.COMPANY_DATA + window.CONTACT_DATA (step1-deal-client.js)
 */
function atualizarStepClienteExibicao() {
  if (
    typeof window.preencherResumoClienteFromEntities === "function" &&
    window.COMPANY_DATA
  ) {
    console.log("[CLIENTE] ✅ Atualizando Step Cliente via COMPANY_DATA");
    window.preencherResumoClienteFromEntities(
      window.COMPANY_DATA,
      window.CONTACT_DATA
    );
  } else {
    console.warn(
      "[CLIENTE] ⚠️ preencherResumoClienteFromEntities não disponível ou COMPANY_DATA ausente"
    );
  }
}

/**
 * Preenche formulário de cadastro (campos cad-*) com retry para aguardar DOM aparecer
 * @param {object} data - Dados (Hub) para preencher campos de cadastro
 */
function preencherFormularioCadastroComRetry(data) {
  if (!data) return;

  let tentativas = 0;
  const maxTentativas = 10;
  const intervalo = 150; // ms

  function tentarPreencher() {
    tentativas++;

    const primeiroCampo =
      document.getElementById("cad-cnpj") || document.getElementById("cad-razao");

    if (primeiroCampo) {
      console.log(
        "[CLIENTE] Form encontrado? sim, tentativa " +
          tentativas +
          "/" +
          maxTentativas
      );
      preencherFormularioCadastroSeDisponivel(data);
      return;
    }

    console.log(
      "[CLIENTE] Form encontrado? não, tentativa " +
        tentativas +
        "/" +
        maxTentativas
    );

    if (tentativas < maxTentativas) {
      setTimeout(tentarPreencher, intervalo);
    } else {
      console.warn(
        "[CLIENTE] ⚠️ Formulário não encontrado após " + maxTentativas + " tentativas"
      );
      const stepCliente = document.getElementById("step-2");
      if (stepCliente) {
        const todosIds = Array.from(stepCliente.querySelectorAll("[id]")).map(
          (el) => el.id
        );
        console.log("[CLIENTE] IDs disponíveis no Step Cliente:", todosIds);
      }
    }
  }

  tentarPreencher();
}

/**
 * Preenche formulário de cadastro (campos cad-*) se os campos estiverem disponíveis no DOM
 * @param {object} data - Dados (Hub) para preencher campos de cadastro
 */
function preencherFormularioCadastroSeDisponivel(data) {
  if (!data) return;

  // Formatar CNPJ para exibição
  let cnpjFormatado = data.cnpj || "";
  if (cnpjFormatado && cnpjFormatado.length === 14 && /^\d+$/.test(cnpjFormatado)) {
    cnpjFormatado = cnpjFormatado.replace(
      /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
      "$1.$2.$3/$4-$5"
    );
  }

  // IE deve vir da COMPANY_DATA (fonte única), não de data.ie
  const ieFromCompany =
    window.COMPANY_CUSTOM_FIELDS?.IE && window.COMPANY_DATA
      ? String(window.COMPANY_DATA[window.COMPANY_CUSTOM_FIELDS.IE] || "")
      : "";

  // Se você tiver função pronta, usa ela (mas ainda passa "data" do Hub)
  if (typeof window.preencherCadastroEmpresaFromGov === "function") {
    window.preencherCadastroEmpresaFromGov(data);
    console.log("[CLIENTE] ✅ Formulário de cadastro preenchido com dados do Hub");
    return;
  } else if (typeof preencherCadastroEmpresaFromGov === "function") {
    preencherCadastroEmpresaFromGov(data);
    console.log(
      "[CLIENTE] ✅ Formulário de cadastro preenchido com dados do Hub (sem window)"
    );
    return;
  }

  // Fallback: preencher campos manualmente
  const campos = {
    "cad-cnpj": cnpjFormatado || "",
    "cad-razao": data.razao_social || data.nome || "",
    "cad-fantasia": data.nome_fantasia || data.fantasia || "",
    "cad-cep": data.cep || "",
    "cad-logradouro": data.logradouro || "",
    "cad-numero": data.numero || "",
    "cad-bairro": data.bairro || "",
    "cad-cidade": data.municipio || data.cidade || "",
    "cad-uf": (data.uf || "").toUpperCase(),
    "cad-ie": ieFromCompany || "",
  };

  let atualizados = 0;
  for (const [id, valor] of Object.entries(campos)) {
    const el = document.getElementById(id);
    if (el) {
      el.value = valor;
      atualizados++;
    }
  }

  if (atualizados > 0) {
    console.log(
      "[CLIENTE] ✅ Formulário de cadastro preenchido manualmente (" +
        atualizados +
        " campos)"
    );

    // Atualizar visibilidade IE se a função existir
    if (typeof atualizarVisibilidadeIE === "function") {
      atualizarVisibilidadeIE();
    } else if (typeof window.atualizarVisibilidadeIE === "function") {
      window.atualizarVisibilidadeIE();
    }

    // Atualizar status se existir
    const statusEl = document.getElementById("cadastro-status");
    if (statusEl) {
      statusEl.style.color = "#1e9407ff";
      statusEl.innerText = "Dados atualizados automaticamente via API";
    }
  }
}

// Expor funções globalmente para uso no wizard.js
window.preencherFormularioCadastroSeDisponivel = preencherFormularioCadastroSeDisponivel;
window.onEnterStepCliente = onEnterStepCliente;

/**
 * (Opcional) Mantida apenas por compatibilidade.
 * Agora a IE vem do Hub quando entra no Step Cliente.
 */
function verificarIEAutomaticamente() {
  // DESATIVADO: IE agora vem exclusivamente do Hub (onEnterStepCliente)
  return;
}

function afterDealEntitiesLoaded() {
  // Garante que CLIENT_OPTIONS existe
  if (!window.CLIENT_OPTIONS || typeof window.CLIENT_OPTIONS !== "object") {
    window.CLIENT_OPTIONS = {
      faturamentoUF: "SP",
      isentoICMS: false,
      hasProducts: true,
      hasServices: true,
    };
  }

  // Atualiza dados do cliente a partir da empresa
  if (typeof window.prefillClientOptionsFromCompany === "function" && window.COMPANY_DATA) {
    window.prefillClientOptionsFromCompany(window.COMPANY_DATA);
  }

  // Atualiza resumo do cliente no step 2
  if (typeof window.preencherResumoClienteFromEntities === "function") {
    window.preencherResumoClienteFromEntities(window.COMPANY_DATA, window.CONTACT_DATA);
  }

  // Preenche formulário de cadastro (se existir) com Bitrix (antes do Hub)
  if (window.COMPANY_DATA && typeof window.preencherCadastroEmpresaFromBitrix === "function") {
    window.preencherCadastroEmpresaFromBitrix(window.COMPANY_DATA);
  }

  // Emite evento de mudança
  if (typeof window.emitAppChange === "function") {
    window.emitAppChange("deal");
  } else {
    document.dispatchEvent(new CustomEvent("app:changed", { detail: { source: "deal" } }));
  }

  // Se estiver no step 5, atualiza a revisão
  if (window.CURRENT_STEP === 5 && typeof window.renderStep5FinalReview === "function") {
    window.renderStep5FinalReview();
  }
}

/**
 * Função de debug para listar TODAS as etapas (stages) disponíveis no Bitrix24
 * Use no console: window.listarTodasEtapas()
 */
window.listarTodasEtapas = function () {
  console.group("[DEBUG] Listando todas as etapas de negócios disponíveis");

  // Método 1: Buscar todas as etapas via crm.status.list
  BX24.callMethod(
    "crm.status.list",
    {
      filter: { ENTITY_ID: "DEAL_STAGE" },
    },
    function (res) {
      if (res.error()) {
        console.error("[ERRO] Erro ao buscar etapas:", res.error());
        console.groupEnd();
        return;
      }

      const statuses = res.data() || [];
      console.log("[INFO] Etapas encontradas via crm.status.list:", statuses.length);
      console.table(
        statuses.map(function (s) {
          return {
            ID: s.STATUS_ID || s.ID || "—",
            Nome: s.NAME || "—",
            "Nome (EN)": s.NAME_INIT || "—",
            "Semântica": s.SEMANTICS || "—",
            Sistema: s.SYSTEM || "N",
          };
        })
      );

      // Método 2: Buscar etapas de todas as categorias
      BX24.callMethod("crm.dealcategory.list", {}, function (catRes) {
        if (!catRes.error()) {
          const categories = catRes.data() || [];
          console.log("\n📁 Categorias de negócios encontradas:", categories.length);

          categories.forEach(function (cat) {
            console.group(
              "📂 Categoria: " +
                (cat.NAME || "Sem nome") +
                " (ID: " +
                cat.ID +
                ")"
            );

            if (cat.STAGES && Array.isArray(cat.STAGES)) {
              console.log("Etapas desta categoria:");
              console.table(
                cat.STAGES.map(function (stage) {
                  return {
                    ID: stage.STATUS_ID || stage.ID || "—",
                    Nome: stage.NAME || "—",
                    "Semântica": stage.SEMANTICS || "—",
                  };
                })
              );
            } else {
              console.log("Nenhuma etapa encontrada nesta categoria");
            }

            console.groupEnd();
          });
        }

        // Método 3: Buscar etapas diretamente dos negócios existentes
        BX24.callMethod(
          "crm.deal.list",
          {
            select: ["STAGE_ID"],
            order: { ID: "DESC" },
          },
          function (dealRes) {
            if (!dealRes.error()) {
              const deals = dealRes.data() || [];
              const uniqueStages = {};

              deals.forEach(function (deal) {
                if (deal.STAGE_ID) {
                  uniqueStages[deal.STAGE_ID] = true;
                }
              });

              const stageIds = Object.keys(uniqueStages).sort();
              console.log("\n🎯 Etapas encontradas em negócios existentes:", stageIds.length);
              console.log("IDs das etapas:", stageIds);

              console.log("\n⚙️ Etapas atualmente filtradas no sistema:");
              console.log(["PREPAYMENT_INVOICE", "EXECUTING"]);
              console.log("💡 Para alterar, edite a linha de filtro de STAGE_ID no deals.js");
            }

            console.groupEnd();
          }
        );
      });
    }
  );
};

/**
 * Exibe lista de versões disponíveis na sidebar
 */
function showVersionsList() {
  const dealListEl = document.getElementById("deal-list");
  if (!dealListEl) return;

  dealListEl.innerHTML = '<p style="padding:12px;color:#666;">Carregando versões...</p>';

  // Garantir que os campos da lista de versionamento estejam carregados
  if (typeof loadVersionListFields === 'function' && !window.VERSION_LIST_FIELD_CODES) {
    loadVersionListFields(function() {
      loadAllVersionsForList();
    });
  } else {
    loadAllVersionsForList();
  }
}

/**
 * Carrega todas as versões e exibe na lista
 */
function loadAllVersionsForList() {
  const dealListEl = document.getElementById("deal-list");
  if (!dealListEl) return;

  const versionListId = window.VERSION_LIST_ID || VERSION_LIST_ID || 59;
  const F = window.VERSION_LIST_FIELD_CODES || window.LIST_FIELD_CODES || {};
  const DEAL_ID_FIELD = F["DEAL_ID"];
  const QUOTE_ID_FIELD = F["QUOTE"] || F["QUOTE_ID"];
  const VERSAO_FIELD = F["VERSAO"];
  const ALTERACAO_FIELD = F["ALTERACAO"];

  if (!DEAL_ID_FIELD) {
    dealListEl.innerHTML = '<p style="padding:12px;color:#c62828;">Erro: Campos da lista de versionamento não encontrados.</p>';
    return;
  }

  // Buscar todas as versões (sem filtro de deal)
  BX24.callMethod(
    "lists.element.get",
    {
      IBLOCK_TYPE_ID: "lists",
      IBLOCK_ID: versionListId,
      order: { ID: "DESC" }, // Mais recentes primeiro
    },
    function (res) {
      if (res.error()) {
        dealListEl.innerHTML = '<p style="padding:12px;color:#c62828;">Erro ao carregar versões: ' + res.error() + '</p>';
        return;
      }

      const data = res.data();
      const elements = Array.isArray(data) ? data : data?.elements || [];

      if (elements.length === 0) {
        const backBtn = document.createElement('button');
        backBtn.textContent = '< Voltar para negócios';
        backBtn.style.cssText = 'padding:8px 16px;background:#1565d8;color:white;border:none;border-radius:6px;cursor:pointer;';
        backBtn.addEventListener('click', function() {
          if (typeof window.loadDeals === 'function') {
            window.loadDeals('');
          } else if (typeof loadDeals === 'function') {
            loadDeals('');
          }
        });
        
        dealListEl.innerHTML = 
          '<div style="padding:16px;text-align:center;">' +
          '<p style="color:#666;margin-bottom:12px;">Nenhuma versão encontrada.</p>' +
          '</div>';
        dealListEl.querySelector('div').appendChild(backBtn);
        return;
      }

      // Processar elementos para exibir
      let html = 
        '<div style="padding:8px;background:#f0f7ff;border-bottom:2px solid #1565d8;margin-bottom:8px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
        '<span style="font-weight:600;color:#1565d8;">&#128203; Versões de Propostas</span>' +
        '<button id="btn-back-to-deals" style="padding:4px 12px;background:#fff;color:#1565d8;border:1px solid #1565d8;border-radius:4px;cursor:pointer;font-size:12px;">&larr; Voltar</button>' +
        '</div>' +
        '</div>';

      elements.forEach(function (elem) {
        const dealId = extractVersionValue(elem[DEAL_ID_FIELD] || elem.DEAL_ID || '');
        const quoteId = extractVersionValue(elem[QUOTE_ID_FIELD] || elem.QUOTE_ID || elem.QUOTE || '');
        const versao = extractVersionValue(elem[VERSAO_FIELD] || elem.VERSAO || '');
        const alteracao = extractVersionValue(elem[ALTERACAO_FIELD] || elem.ALTERACAO || '');
        
        // Limitar tamanho da alteração para exibição
        const alteracaoCurta = alteracao.length > 50 ? alteracao.substring(0, 50) + '...' : alteracao;

        html +=
          '<div class="deal-item version-list-item" data-quote-id="' + quoteId + '" data-deal-id="' + dealId + '" style="cursor:pointer;border-left:3px solid #4caf50;">' +
          '<div class="deal-title" style="display:flex;align-items:center;gap:8px;">' +
          '<span style="font-size:16px;">&#128196;</span>' +
          '<div style="flex:1;">' +
          '<div style="font-weight:600;">Versão ' + versao + ' - Negócio #' + dealId + '</div>' +
          '<div style="font-size:11px;color:#666;margin-top:2px;">' + (alteracaoCurta || 'Sem descrição') + '</div>' +
          '</div>' +
          '</div>' +
          '<div class="deal-meta" style="font-size:11px;color:#999;">Proposta ID: ' + (quoteId || 'N/A') + '</div>' +
          '</div>';
      });

      dealListEl.innerHTML = html;

      // Adicionar event listener para o botão Voltar
      const backBtn = document.getElementById('btn-back-to-deals');
      if (backBtn) {
        backBtn.addEventListener('click', function() {
          if (typeof window.loadDeals === 'function') {
            window.loadDeals('');
          } else if (typeof loadDeals === 'function') {
            loadDeals('');
          }
        });
      }

      // Adicionar event listeners para os itens de versão
      dealListEl.querySelectorAll(".version-list-item").forEach(function (el) {
        el.addEventListener("click", function () {
          const quoteId = this.getAttribute("data-quote-id");
          const dealId = this.getAttribute("data-deal-id");
          
          if (quoteId && dealId) {
            dealListEl
              .querySelectorAll(".deal-item")
              .forEach((e) => e.classList.remove("active"));
            this.classList.add("active");
            loadVersionData(Number(dealId), Number(quoteId));
          } else {
            alert("Versão sem dados completos. Deal ID: " + dealId + ", Quote ID: " + quoteId);
          }
        });
      });
    }
  );
}

/**
 * Função auxiliar para extrair valor de versão
 */
function extractVersionValue(value) {
  if (value === undefined || value === null) return "";
  if (typeof value === "object") {
    if (value.VALUE !== undefined) return String(value.VALUE).trim();
    if (value.value !== undefined) return String(value.value).trim();
    if (value.TEXT !== undefined) return String(value.TEXT).trim();
    if (value.text !== undefined) return String(value.text).trim();
    return "";
  }
  return String(value).trim();
}

/**
 * Carrega dados de uma versão específica usando QUOTE_ID
 */
function loadVersionData(dealId, quoteId) {
  const statusBar = document.getElementById("status-bar");
  if (statusBar) statusBar.innerText = "Carregando versão da proposta #" + quoteId + "...";

  // Primeiro, carregar o negócio
  BX24.callMethod(
    "crm.deal.get",
    {
      id: dealId,
      select: [
        "ID",
        "TITLE",
        "OPPORTUNITY",
        "CURRENCY_ID",
        "CONTACT_ID",
        "COMPANY_ID",
        "STAGE_ID",
        "CATEGORY_ID",
        "ASSIGNED_BY_ID",
        "UF_CRM_1765550733",
      ],
    },
    function (dealRes) {
      if (dealRes.error()) {
        if (statusBar) statusBar.innerText = "Erro ao carregar negócio: " + dealRes.error();
        return;
      }

      window.SELECTED_DEAL = dealRes.data();

      // Atualizar campos do negócio
      const dealTitle = document.getElementById("deal-title");
      const dealIdEl = document.getElementById("deal-id");
      const dealOpp = document.getElementById("deal-opportunity");

      if (dealTitle) dealTitle.innerText = window.SELECTED_DEAL.TITLE || "-";
      if (dealIdEl) dealIdEl.innerText = window.SELECTED_DEAL.ID || "-";
      if (dealOpp) {
        dealOpp.innerText =
          (window.SELECTED_DEAL.OPPORTUNITY || 0) +
          " " +
          (window.SELECTED_DEAL.CURRENCY_ID || "");
      }

          // Agora carregar a proposta (quote) com todos os campos customizados
      // Buscar todos os campos disponíveis da proposta para encontrar os customizados
      // Primeiro, buscar os campos disponíveis para ver quais campos customizados existem
      BX24.callMethod(
        "crm.quote.fields",
        {},
        function (fieldsRes) {
          if (!fieldsRes.error()) {
            const fields = fieldsRes.data();
            console.log("[Versão] Campos disponíveis na proposta:", Object.keys(fields));
            // Procurar campos que contenham PAGAMENTO, OBJETIVO, PRAZO, CNPJ
            const customFields = Object.keys(fields).filter(key => 
              key.includes('PAGAMENTO') || key.includes('OBJETIVO') || 
              key.includes('PRAZO') || key.includes('CNPJ') || key.startsWith('UF_')
            );
            console.log("[Versão] Campos customizados encontrados:", customFields);
          }
        }
      );
      
      // Buscar a proposta sem select para retornar todos os campos disponíveis
      BX24.callMethod(
        "crm.quote.get",
        {
          id: quoteId,
        },
        function (quoteRes) {
          if (quoteRes.error()) {
            if (statusBar) statusBar.innerText = "Erro ao carregar proposta: " + quoteRes.error();
            return;
          }

          const quote = quoteRes.data();
          
          console.log("[Versão] Proposta completa carregada:", quote);
          console.log("[Versão] Todos os campos da proposta:", Object.keys(quote));
          
          // Procurar campos customizados com diferentes variações de nome
          const allKeys = Object.keys(quote);
          const customFieldKeys = allKeys.filter(key => 
            key.includes('PAGAMENTO') || key.includes('OBJETIVO') || 
            key.includes('PRAZO') || key.includes('CNPJ') || 
            key.startsWith('UF_') || key.includes('FORMA')
          );
          console.log("[Versão] Campos customizados encontrados na proposta:", customFieldKeys);
          customFieldKeys.forEach(key => {
            console.log(`[Versão]   ${key}:`, quote[key]);
          });
          
          console.log("[Versão] UF_CRM_FORMA_PAGAMENTO:", quote.UF_CRM_FORMA_PAGAMENTO);
          console.log("[Versão] UF_CRM_OBJETIVO_PROPOSTA:", quote.UF_CRM_OBJETIVO_PROPOSTA);
          console.log("[Versão] UF_CRM_PRAZO_DE_ENTREGA:", quote.UF_CRM_PRAZO_DE_ENTREGA);
          console.log("[Versão] UF_CRM_CNPJ_FATURAMENTO:", quote.UF_CRM_CNPJ_FATURAMENTO);
          console.log("[Versão] UF_CRM_CNPJ_ENTREGA:", quote.UF_CRM_CNPJ_ENTREGA);
          console.log("[Versão] COMMENTS:", quote.COMMENTS);
          
          // Preencher CLIENT_OPTIONS com os dados da proposta
          if (!window.CLIENT_OPTIONS) {
            window.CLIENT_OPTIONS = {
              faturamentoUF: "SP",
              isentoICMS: false,
              hasProducts: true,
              hasServices: true
            };
          }
          
          // Buscar dados da lista usando QUOTE_ID
          loadProposalDataFromList(quoteId, function(proposalData) {
            console.log("[Versão] Dados carregados da lista:", proposalData);
            
            // Preencher com dados da lista (mais confiável)
            if (proposalData) {
              if (proposalData.pagamento) {
                window.CLIENT_OPTIONS.proposalPagamento = String(proposalData.pagamento).trim();
                console.log("[Versão] Pagamento carregado:", window.CLIENT_OPTIONS.proposalPagamento);
              }
              if (proposalData.objetivo) {
                window.CLIENT_OPTIONS.proposalObjective = String(proposalData.objetivo).trim();
                console.log("[Versão] Objetivo carregado:", window.CLIENT_OPTIONS.proposalObjective);
              }
              if (proposalData.prazoEntrega !== undefined && proposalData.prazoEntrega !== null && proposalData.prazoEntrega !== '') {
                const prazo = Number(proposalData.prazoEntrega);
                if (!isNaN(prazo)) {
                  window.CLIENT_OPTIONS.proposalPrazoEntrega = prazo;
                  console.log("[Versão] Prazo de entrega carregado:", window.CLIENT_OPTIONS.proposalPrazoEntrega);
                }
              }
              if (proposalData.cnpjFaturamento) {
                window.CLIENT_OPTIONS.proposalCnpjFaturamento = String(proposalData.cnpjFaturamento).trim();
                console.log("[Versão] CNPJ Faturamento carregado:", window.CLIENT_OPTIONS.proposalCnpjFaturamento);
              }
              if (proposalData.cnpjEntrega) {
                window.CLIENT_OPTIONS.proposalCnpjEntrega = String(proposalData.cnpjEntrega).trim();
                console.log("[Versão] CNPJ Entrega carregado:", window.CLIENT_OPTIONS.proposalCnpjEntrega);
              }
              if (proposalData.ufFaturamento) {
                window.CLIENT_OPTIONS.faturamentoUF = String(proposalData.ufFaturamento).trim();
                console.log("[Versão] UF Faturamento carregado:", window.CLIENT_OPTIONS.faturamentoUF);
              }
              if (proposalData.isentoICMS !== null && proposalData.isentoICMS !== undefined) {
                window.CLIENT_OPTIONS.isentoICMS = proposalData.isentoICMS === true || proposalData.isentoICMS === 'Y';
                console.log("[Versão] Isento ICMS carregado:", window.CLIENT_OPTIONS.isentoICMS);
              }
            } else {
              console.warn("[Versão] Nenhum dado encontrado na lista para QUOTE_ID:", quoteId);
            }
            
            // Tentar também buscar dos campos customizados da proposta (fallback)
            // Forma de pagamento
            if (!window.CLIENT_OPTIONS.proposalPagamento) {
              let pagamento = quote.UF_CRM_FORMA_PAGAMENTO || quote.ufCrmFormaPagamento;
              if (!pagamento && quote.COMMENTS) {
                pagamento = extractPagamentoFromComments(quote.COMMENTS);
                console.log("[Versão] Tentando extrair pagamento dos comentários:", quote.COMMENTS.substring(0, 200));
              }
              if (pagamento) {
                window.CLIENT_OPTIONS.proposalPagamento = String(pagamento).trim();
                console.log("[Versão] Pagamento carregado dos campos customizados/comentários:", window.CLIENT_OPTIONS.proposalPagamento);
              } else {
                console.log("[Versão] Pagamento não encontrado em campos customizados nem comentários");
              }
            }
            
            // Objetivo da proposta
            if (!window.CLIENT_OPTIONS.proposalObjective) {
              const objetivo = quote.UF_CRM_OBJETIVO_PROPOSTA || quote.ufCrmObjetivoProposta;
              if (objetivo) {
                window.CLIENT_OPTIONS.proposalObjective = String(objetivo).trim();
                console.log("[Versão] Objetivo carregado dos campos customizados:", window.CLIENT_OPTIONS.proposalObjective);
              }
            }
            
            // Prazo de entrega
            if (window.CLIENT_OPTIONS.proposalPrazoEntrega === undefined || window.CLIENT_OPTIONS.proposalPrazoEntrega === null || window.CLIENT_OPTIONS.proposalPrazoEntrega === '') {
              const prazoEntrega = quote.UF_CRM_PRAZO_DE_ENTREGA || quote.ufCrmPrazoDeEntrega;
              if (prazoEntrega !== undefined && prazoEntrega !== null) {
                const prazo = Number(prazoEntrega);
                if (!isNaN(prazo)) {
                  window.CLIENT_OPTIONS.proposalPrazoEntrega = prazo;
                  console.log("[Versão] Prazo carregado dos campos customizados:", window.CLIENT_OPTIONS.proposalPrazoEntrega);
                }
              }
            }
            
            // CNPJ de Faturamento
            if (!window.CLIENT_OPTIONS.proposalCnpjFaturamento) {
              let cnpjFaturamento = quote.UF_CRM_CNPJ_FATURAMENTO || quote.CnpjFaturamento;
              if (!cnpjFaturamento && quote.COMMENTS) {
                cnpjFaturamento = extractCnpjFromComments(quote.COMMENTS, 'faturamento');
                console.log("[Versão] Tentando extrair CNPJ Faturamento dos comentários");
              }
              if (cnpjFaturamento) {
                window.CLIENT_OPTIONS.proposalCnpjFaturamento = String(cnpjFaturamento).trim();
                console.log("[Versão] CNPJ Faturamento carregado dos campos customizados/comentários:", window.CLIENT_OPTIONS.proposalCnpjFaturamento);
              } else {
                console.log("[Versão] CNPJ Faturamento não encontrado");
              }
            }
            
            // CNPJ de Entrega
            if (!window.CLIENT_OPTIONS.proposalCnpjEntrega) {
              let cnpjEntrega = quote.UF_CRM_CNPJ_ENTREGA || quote.CnpjEntrega;
              if (!cnpjEntrega && quote.COMMENTS) {
                cnpjEntrega = extractCnpjFromComments(quote.COMMENTS, 'entrega');
                console.log("[Versão] Tentando extrair CNPJ Entrega dos comentários");
              }
              if (cnpjEntrega) {
                window.CLIENT_OPTIONS.proposalCnpjEntrega = String(cnpjEntrega).trim();
                console.log("[Versão] CNPJ Entrega carregado dos campos customizados/comentários:", window.CLIENT_OPTIONS.proposalCnpjEntrega);
              } else {
                console.log("[Versão] CNPJ Entrega não encontrado");
              }
            }
            
            console.log("[Versão] CLIENT_OPTIONS após carregar da proposta:", {
              proposalPagamento: window.CLIENT_OPTIONS.proposalPagamento,
              proposalObjective: window.CLIENT_OPTIONS.proposalObjective,
              proposalPrazoEntrega: window.CLIENT_OPTIONS.proposalPrazoEntrega,
              proposalCnpjFaturamento: window.CLIENT_OPTIONS.proposalCnpjFaturamento,
              proposalCnpjEntrega: window.CLIENT_OPTIONS.proposalCnpjEntrega
            });
            
            console.log("[Versão] Dados da proposta carregados em CLIENT_OPTIONS:", {
              pagamento: window.CLIENT_OPTIONS.proposalPagamento,
              objetivo: window.CLIENT_OPTIONS.proposalObjective,
              prazoEntrega: window.CLIENT_OPTIONS.proposalPrazoEntrega,
              cnpjFaturamento: window.CLIENT_OPTIONS.proposalCnpjFaturamento,
              cnpjEntrega: window.CLIENT_OPTIONS.proposalCnpjEntrega
            });
            
            // Continuar com o carregamento de produtos
            continueLoadingVersionProducts(quoteId);
          });
        }
      );
    }
  );
}

/**
 * Busca dados completos da proposta na lista usando QUOTE_ID
 * Agora busca o registro especial que contém todos os dados (não os produtos)
 */
function loadProposalDataFromList(quoteId, callback) {
  const F = window.LIST_FIELD_CODES || LIST_FIELD_CODES || {};
  const QUOTE_FIELD = F["QUOTE"] || F["QUOTE_ID"];
  const PRODUTO_FIELD = F["PRODUTO"];
  
  if (!QUOTE_FIELD) {
    console.warn("[Versão] Campo QUOTE não encontrado na lista");
    if (callback) callback(null);
    return;
  }
  
  // Buscar registros da lista com este QUOTE_ID
  BX24.callMethod(
    "lists.element.get",
    {
      IBLOCK_TYPE_ID: "lists",
      IBLOCK_ID: LIST_ID,
      FILTER: {
        [QUOTE_FIELD]: Number(quoteId)
      },
      order: { ID: "DESC" },
    },
    function (res) {
      if (res.error()) {
        console.warn("[Versão] Erro ao buscar dados da lista:", res.error());
        if (callback) callback(null);
        return;
      }
      
      const data = res.data();
      const elements = Array.isArray(data) ? data : data?.elements || [];
      
      if (elements.length === 0) {
        console.log("[Versão] Nenhum item encontrado na lista para QUOTE_ID:", quoteId);
        if (callback) callback(null);
        return;
      }
      
      // Procurar o registro que contém os dados completos
      // Estratégia: buscar registro que tenha pelo menos um campo de dados completos preenchido
      let proposalDataRecord = null;
      
      const PAGAMENTO_FIELD = F["PAGAMENTO"] || F["FORMA_PAGAMENTO"];
      const OBJETIVO_FIELD = F["OBJETIVO"] || F["OBJETIVO_PROPOSTA"];
      const PRAZO_ENTREGA_FIELD = F["PRAZO_ENTREGA"] || F["PRAZO_DE_ENTREGA"];
      const CNPJ_FATURAMENTO_FIELD = F["CNPJ_FATURAMENTO"];
      const CNPJ_ENTREGA_FIELD = F["CNPJ_ENTREGA"];
      
      console.log("[Versão] Buscando registro de dados completos entre", elements.length, "registros");
      console.log("[Versão] Campos de dados completos:", {
        PAGAMENTO_FIELD,
        OBJETIVO_FIELD,
        PRAZO_ENTREGA_FIELD,
        CNPJ_FATURAMENTO_FIELD,
        CNPJ_ENTREGA_FIELD
      });
      
      // Primeiro, tentar encontrar registro sem PRODUTO (registro dedicado de dados completos)
      if (PRODUTO_FIELD) {
        proposalDataRecord = elements.find(el => {
          const produto = el[PRODUTO_FIELD];
          return !produto || produto === '' || produto === 0 || produto === null;
        });
      }
      
      // Se não encontrou registro sem PRODUTO, buscar registro que tenha dados completos preenchidos
      if (!proposalDataRecord) {
        proposalDataRecord = elements.find(el => {
          // Verificar se tem pelo menos um campo de dados completos preenchido
          const hasPagamento = PAGAMENTO_FIELD && el[PAGAMENTO_FIELD] && String(el[PAGAMENTO_FIELD]).trim() !== '';
          const hasObjetivo = OBJETIVO_FIELD && el[OBJETIVO_FIELD] && String(el[OBJETIVO_FIELD]).trim() !== '';
          const hasPrazo = PRAZO_ENTREGA_FIELD && el[PRAZO_ENTREGA_FIELD] && String(el[PRAZO_ENTREGA_FIELD]).trim() !== '';
          const hasCnpjFaturamento = CNPJ_FATURAMENTO_FIELD && el[CNPJ_FATURAMENTO_FIELD] && String(el[CNPJ_FATURAMENTO_FIELD]).trim() !== '';
          const hasCnpjEntrega = CNPJ_ENTREGA_FIELD && el[CNPJ_ENTREGA_FIELD] && String(el[CNPJ_ENTREGA_FIELD]).trim() !== '';
          
          return hasPagamento || hasObjetivo || hasPrazo || hasCnpjFaturamento || hasCnpjEntrega;
        });
      }
      
      // Se ainda não encontrou, usar o primeiro registro (pode ter dados misturados com produtos)
      if (!proposalDataRecord && elements.length > 0) {
        proposalDataRecord = elements[0];
        console.log("[Versão] Usando primeiro registro encontrado (pode ter dados misturados)");
      }
      
      if (!proposalDataRecord) {
        console.log("[Versão] Registro de dados completos não encontrado para QUOTE_ID:", quoteId);
        if (callback) callback(null);
        return;
      }
      
      // Listar todos os campos PROPERTY_* com seus valores
      const propertyFields = Object.keys(proposalDataRecord).filter(k => k.startsWith('PROPERTY_'));
      const propertyValues = {};
      propertyFields.forEach(prop => {
        propertyValues[prop] = proposalDataRecord[prop];
      });
      
      console.log("[Versão] Registro encontrado:", {
        ID: proposalDataRecord.ID,
        PRODUTO: proposalDataRecord[PRODUTO_FIELD],
        PAGAMENTO: proposalDataRecord[PAGAMENTO_FIELD],
        OBJETIVO: proposalDataRecord[OBJETIVO_FIELD],
        PRAZO_ENTREGA: proposalDataRecord[PRAZO_ENTREGA_FIELD],
        CNPJ_FATURAMENTO: proposalDataRecord[CNPJ_FATURAMENTO_FIELD],
        CNPJ_ENTREGA: proposalDataRecord[CNPJ_ENTREGA_FIELD],
        todosCampos: Object.keys(proposalDataRecord)
      });
      
      console.log("[Versão] Valores de todos os campos PROPERTY_*:", JSON.stringify(propertyValues, null, 2));
      console.log("[Versão] Total de campos PROPERTY_*:", propertyFields.length);
      console.log("[Versão] Lista de campos PROPERTY_*:", propertyFields);
      
      // Extrair dados do registro - tentar múltiplas formas
      const PAGAMENTO = F["PAGAMENTO"] || F["FORMA_PAGAMENTO"];
      const OBJETIVO = F["OBJETIVO"] || F["OBJETIVO_PROPOSTA"];
      const PRAZO_ENTREGA = F["PRAZO_ENTREGA"] || F["PRAZO_DE_ENTREGA"];
      const CNPJ_FATURAMENTO = F["CNPJ_FATURAMENTO"];
      const CNPJ_ENTREGA = F["CNPJ_ENTREGA"];
      const UF_FATURAMENTO = F["UF_FATURAMENTO"] || F["UF_FAT"];
      const ISENTO_ICMS = F["ISENTO_ICMS"] || F["ISENTO"];
      
      // Função auxiliar para buscar valor tentando múltiplos campos
      function findValue(possibleFields, record) {
        // Primeiro, tentar pelos campos mapeados
        for (const field of possibleFields) {
          if (field && record[field] !== undefined && record[field] !== null && record[field] !== '') {
            const value = extractValue(record[field]);
            if (value && value !== '' && value !== '0') {
              console.log(`[Versão] Valor encontrado no campo mapeado ${field}:`, value);
              return value;
            }
          }
        }
        
        // Tentar buscar por nome direto se não encontrou pelo campo mapeado
        for (const fieldName of possibleFields) {
          if (record[fieldName] !== undefined && record[fieldName] !== null && record[fieldName] !== '') {
            const value = extractValue(record[fieldName]);
            if (value && value !== '' && value !== '0') {
              console.log(`[Versão] Valor encontrado no campo direto ${fieldName}:`, value);
              return value;
            }
          }
        }
        
        // Tentar buscar por PROPERTY_* se os campos não foram encontrados
        // Listar todos os campos PROPERTY_* do registro com seus valores
        const propertyFields = Object.keys(record).filter(k => k.startsWith('PROPERTY_'));
        if (propertyFields.length > 0) {
          console.log(`[Versão] Campos PROPERTY_* disponíveis no registro:`, propertyFields);
          const propertyValues = {};
          propertyFields.forEach(prop => {
            propertyValues[prop] = record[prop];
          });
          console.log(`[Versão] Valores dos campos PROPERTY_*:`, JSON.stringify(propertyValues, null, 2));
        }
        
        // Se não encontrou, retornar null
        return null;
      }
      
      const proposalData = {
        pagamento: findValue([PAGAMENTO, "PAGAMENTO", "FORMA_PAGAMENTO"], proposalDataRecord),
        objetivo: findValue([OBJETIVO, "OBJETIVO", "OBJETIVO_PROPOSTA"], proposalDataRecord),
        prazoEntrega: findValue([PRAZO_ENTREGA, "PRAZO_ENTREGA", "PRAZO_DE_ENTREGA"], proposalDataRecord),
        cnpjFaturamento: findValue([CNPJ_FATURAMENTO, "CNPJ_FATURAMENTO"], proposalDataRecord),
        cnpjEntrega: findValue([CNPJ_ENTREGA, "CNPJ_ENTREGA"], proposalDataRecord),
        ufFaturamento: findValue([UF_FATURAMENTO, "UF_FATURAMENTO", "UF_FAT"], proposalDataRecord),
        isentoICMS: (() => {
          const value = findValue([ISENTO_ICMS, "ISENTO_ICMS", "ISENTO"], proposalDataRecord);
          return value === 'Y' || value === true || value === 'true';
        })()
      };
      
      console.log("[Versão] Campos mapeados para busca:", {
        PAGAMENTO,
        OBJETIVO,
        PRAZO_ENTREGA,
        CNPJ_FATURAMENTO,
        CNPJ_ENTREGA,
        UF_FATURAMENTO,
        ISENTO_ICMS
      });
      
      // Mostrar valores brutos de todos os campos possíveis
      const allPossibleFields = [
        "PAGAMENTO", "FORMA_PAGAMENTO", "OBJETIVO", "OBJETIVO_PROPOSTA",
        "PRAZO_ENTREGA", "PRAZO_DE_ENTREGA", "CNPJ_FATURAMENTO", "CNPJ_ENTREGA"
      ];
      const directValues = {};
      allPossibleFields.forEach(field => {
        directValues[field] = proposalDataRecord[field];
      });
      
      console.log("[Versão] Valores brutos dos campos diretos:", JSON.stringify(directValues, null, 2));
      
      // Mostrar todos os campos do registro com seus valores
      const allFieldsWithValues = {};
      Object.keys(proposalDataRecord).forEach(key => {
        allFieldsWithValues[key] = proposalDataRecord[key];
      });
      console.log("[Versão] Todos os campos do registro com valores:", JSON.stringify(allFieldsWithValues, null, 2));
      
      // Mostrar especificamente o campo PRAZO_ENTREGA se existir
      const prazoFields = Object.keys(proposalDataRecord).filter(k => 
        k.includes('PRAZO') || k.includes('prazo') || k.includes('Prazo') || String(proposalDataRecord[k]).includes('500')
      );
      if (prazoFields.length > 0) {
        console.log("[Versão] ⚠️ Campos relacionados a PRAZO encontrados:", prazoFields);
        prazoFields.forEach(field => {
          console.log(`[Versão]   ${field}:`, proposalDataRecord[field], "(tipo:", typeof proposalDataRecord[field], ")");
        });
      } else {
        console.log("[Versão] ⚠️ Nenhum campo relacionado a PRAZO encontrado");
      }
      
      // Converter prazo para número se for string
      if (proposalData.prazoEntrega && typeof proposalData.prazoEntrega === 'string') {
        const prazoNum = Number(proposalData.prazoEntrega);
        if (!isNaN(prazoNum)) {
          proposalData.prazoEntrega = prazoNum;
        }
      }
      
      console.log("[Versão] Dados completos carregados da lista:", JSON.stringify(proposalData, null, 2));
      const registroStr = JSON.stringify(proposalDataRecord, null, 2);
      console.log("[Versão] Registro completo (primeiros 2000 chars):", registroStr.substring(0, 2000));
      
      if (callback) callback(proposalData);
    }
  );
}

/**
 * Função auxiliar para extrair valor de objeto Bitrix
 */
function extractValue(value) {
  if (value === undefined || value === null) return "";
  if (typeof value === "object") {
    if (value.VALUE !== undefined) return String(value.VALUE).trim();
    if (value.value !== undefined) return String(value.value).trim();
    if (value.TEXT !== undefined) return String(value.TEXT).trim();
    if (value.text !== undefined) return String(value.text).trim();
    return "";
  }
  return String(value).trim();
}

/**
 * Carrega os produtos da versão na lista principal (ALL_PRODUCTS) e renderiza
 */
function loadVersionProductsIntoList() {
  const selectedProductIds = Object.keys(window.SELECTED_PRODUCTS || {});
  
  if (selectedProductIds.length === 0) {
    console.log("[Versão] Nenhum produto selecionado para carregar na lista");
    return;
  }
  
  console.log("[Versão] Carregando", selectedProductIds.length, "produtos na lista principal");
  
  // Buscar produtos do Bitrix24 pelos IDs
  const productIds = selectedProductIds.map(id => Number(id)).filter(id => id > 0);
  
  if (productIds.length === 0) {
    console.log("[Versão] Nenhum ID de produto válido encontrado");
    return;
  }
  
  const F = window.PRODUCT_CUSTOM_FIELDS || {};
  const select = ['ID', 'NAME', 'PRICE', 'CURRENCY_ID'];
  
  if (F.PARTNUMBER) select.push(F.PARTNUMBER);
  if (F.NCM) select.push(F.NCM);
  if (F.PARTNUMBER_TYPE) select.push(F.PARTNUMBER_TYPE);
  if (F.COST) select.push(F.COST);
  if (F.SALE) select.push(F.SALE);
  if (F.MARGIN) select.push(F.MARGIN);
  if (F.IS_SERVICE) select.push(F.IS_SERVICE);
  
  // Buscar produtos em lotes (máximo 50 por vez)
  const batchSize = 50;
  let currentBatch = 0;
  const allLoadedProducts = [];
  
  function loadBatch() {
    const start = currentBatch * batchSize;
    const end = Math.min(start + batchSize, productIds.length);
    const batchIds = productIds.slice(start, end);
    
    if (batchIds.length === 0) {
      // Todos os lotes foram carregados
      if (allLoadedProducts.length > 0) {
        // Adicionar produtos a ALL_PRODUCTS
        if (!window.AppState) {
          window.AppState = {};
        }
        if (!window.AppState.ALL_PRODUCTS) {
          window.AppState.ALL_PRODUCTS = [];
        }
        
        // Adicionar apenas produtos que ainda não estão na lista
        const existingIds = window.AppState.ALL_PRODUCTS.map(p => p.ID);
        const newProducts = allLoadedProducts.filter(p => !existingIds.includes(p.ID));
        
        window.AppState.ALL_PRODUCTS = window.AppState.ALL_PRODUCTS.concat(newProducts);
        
        console.log("[Versão] Produtos adicionados à lista principal:", newProducts.length);
        console.log("[Versão] Total de produtos na lista:", window.AppState.ALL_PRODUCTS.length);
        
        // Renderizar lista de produtos
        if (typeof renderProductList === 'function') {
          renderProductList(window.AppState.ALL_PRODUCTS);
          console.log("[Versão] Lista de produtos renderizada");
        }
      }
      return;
    }
    
    BX24.callMethod('crm.product.list', {
      filter: { ID: batchIds },
      order: { NAME: 'ASC' },
      select: select
    }, function(res) {
      if (res.error()) {
        console.warn("[Versão] Erro ao carregar lote de produtos:", res.error());
        loadBatch(); // Continuar com próximo lote mesmo com erro
        return;
      }
      
      const batch = res.data() || [];
      allLoadedProducts.push(...batch);
      
      console.log("[Versão] Lote", currentBatch + 1, "carregado:", batch.length, "produtos");
      
      currentBatch++;
      loadBatch(); // Carregar próximo lote
    });
  }
  
  loadBatch();
}

/**
 * Renderiza produtos após carregar versão
 */
function renderVersionProducts() {
  console.log("[Versão] Renderizando produtos carregados");
  console.log("[Versão] Produtos selecionados:", Object.keys(window.SELECTED_PRODUCTS || {}).length);
  console.log("[Versão] Serviços selecionados:", Object.keys(window.SELECTED_SERVICES_CATALOG || {}).length);
  console.log("[Versão] Serviços manuais:", (window.MANUAL_SERVICES || []).length);
  
  // Emitir evento para atualizar interface
  if (typeof window.emitAppChange === "function") {
    window.emitAppChange("products");
  } else {
    document.dispatchEvent(new CustomEvent("app:changed", { detail: { source: "products" } }));
  }
  
  // Renderizar produtos selecionados no Step 3
  if (typeof window.renderStep3ReviewTable === "function") {
    window.renderStep3ReviewTable();
  } else if (typeof renderStep3ReviewTable === "function") {
    renderStep3ReviewTable();
  }
  
  // Renderizar resumo de grupos
  if (typeof window.renderGroupSummary === "function") {
    window.renderGroupSummary();
  }
}

/**
 * Continua o carregamento de produtos após carregar dados da proposta
 */
function continueLoadingVersionProducts(quoteId) {
  // Carregar produtos da proposta
  BX24.callMethod(
            "crm.quote.productrows.get",
            {
              id: quoteId,
            },
            function (productsRes) {
              if (!productsRes.error()) {
                const productRows = productsRes.data() || [];
                
                // Limpar seleções anteriores
                window.SELECTED_PRODUCTS = {};
                window.SELECTED_SERVICES_CATALOG = {};
                window.MANUAL_SERVICES = [];
                
                // Sincronizar com AppState se existir
                if (window.AppState) {
                  window.AppState.SELECTED_PRODUCTS = {};
                  window.AppState.SELECTED_SERVICES_CATALOG = {};
                  window.AppState.MANUAL_SERVICES = [];
                }
                
                // Carregar produtos da proposta
                if (productRows.length > 0) {
                  console.log("[Versão] Carregando " + productRows.length + " produtos da proposta");
                  
                  // Para cada produto, buscar detalhes completos
                  let loadedCount = 0;
                  const totalProducts = productRows.length;
                  
                  productRows.forEach(function (row) {
                    const productId = row.PRODUCT_ID;
                    if (!productId) {
                      // Produto manual (sem ID) - adicionar como serviço manual
                      if (row.PRODUCT_NAME) {
                        const manualService = {
                          NAME: row.PRODUCT_NAME,
                          QUANTITY: Number(row.QUANTITY || 1),
                          SALE: Number(row.PRICE || 0),
                          PRICE: Number(row.PRICE || 0),
                          CURRENCY_ID: row.CURRENCY_ID || "BRL",
                          ITEM_TYPE: "SRV",
                          GROUP: ""
                        };
                        window.MANUAL_SERVICES.push(manualService);
                        if (window.AppState) {
                          window.AppState.MANUAL_SERVICES = window.MANUAL_SERVICES;
                        }
                        loadedCount++;
                        if (loadedCount === totalProducts) {
                          console.log("[Versão] Todos os produtos carregados (manuais)");
                          renderVersionProducts();
                        }
                      }
                      return;
                    }
                    
                    // Buscar detalhes do produto
                    BX24.callMethod(
                      "crm.product.get",
                      {
                        id: productId,
                      },
                      function (prodRes) {
                        if (!prodRes.error()) {
                          const product = prodRes.data();
                          
                          // Verificar se é serviço ou produto
                          const isService = product.IS_SERVICE === "Y" || product.IS_SERVICE === true || 
                                           (product.PROPERTY_173 && product.PROPERTY_173 === "SERVICE");
                          
                          const costValue = Number(product.COST || 0);
                          const saleValue = Number(row.PRICE || 0);
                          const factorValue = costValue > 0 ? saleValue / costValue : 1.0;
                          
                          const productData = {
                            ID: product.ID,
                            NAME: product.NAME || row.PRODUCT_NAME || "",
                            QUANTITY: Number(row.QUANTITY || 1),
                            SALE: saleValue,
                            PRICE: saleValue,
                            COST: costValue,
                            FACTOR: factorValue,
                            CURRENCY_ID: row.CURRENCY_ID || product.CURRENCY_ID || "BRL",
                            ITEM_TYPE: isService ? "SRV" : (product.ITEM_TYPE || "HW"),
                            GROUP: product.GROUP || "",
                            PARTNUMBER: product.PARTNUMBER || "",
                            NCM: product.NCM || "",
                            LOADED_FROM_VERSION: true
                          };
                          
                          if (isService) {
                            window.SELECTED_SERVICES_CATALOG[productId] = productData;
                            if (window.AppState) {
                              if (!window.AppState.SELECTED_SERVICES_CATALOG) {
                                window.AppState.SELECTED_SERVICES_CATALOG = {};
                              }
                              window.AppState.SELECTED_SERVICES_CATALOG[productId] = productData;
                            }
                          } else {
                            // Marcar como carregado de versão para expandir automaticamente
                            productData.LOADED_FROM_VERSION = true;
                            window.SELECTED_PRODUCTS[productId] = productData;
                            if (window.AppState) {
                              if (!window.AppState.SELECTED_PRODUCTS) {
                                window.AppState.SELECTED_PRODUCTS = {};
                              }
                              window.AppState.SELECTED_PRODUCTS[productId] = productData;
                            }
                          }
                        }
                        
                        loadedCount++;
                        if (loadedCount === totalProducts) {
                          console.log("[Versão] Todos os produtos carregados");
                          // Carregar produtos na lista principal
                          loadVersionProductsIntoList();
                          renderVersionProducts();
                        }
                      }
                    );
                  });
                } else {
                  console.log("[Versão] Nenhum produto encontrado na proposta #" + quoteId);
                  console.log("[Versão] Verificando se há produtos no negócio associado...");
                  
                  // Se não há produtos na proposta, tentar carregar do negócio
                  if (window.SELECTED_DEAL && window.SELECTED_DEAL.ID) {
                    BX24.callMethod(
                      "crm.deal.productrows.get",
                      {
                        id: window.SELECTED_DEAL.ID,
                      },
                      function (dealProductsRes) {
                        if (!dealProductsRes.error()) {
                          const dealProductRows = dealProductsRes.data() || [];
                          console.log("[Versão] Produtos encontrados no negócio:", dealProductRows.length);
                          if (dealProductRows.length > 0) {
                            // Carregar produtos do negócio usando a mesma lógica
                            console.log("[Versão] Carregando " + dealProductRows.length + " produtos do negócio");
                            
                            // Limpar seleções anteriores
                            window.SELECTED_PRODUCTS = {};
                            window.SELECTED_SERVICES_CATALOG = {};
                            window.MANUAL_SERVICES = [];
                            
                            // Sincronizar com AppState se existir
                            if (window.AppState) {
                              window.AppState.SELECTED_PRODUCTS = {};
                              window.AppState.SELECTED_SERVICES_CATALOG = {};
                              window.AppState.MANUAL_SERVICES = [];
                            }
                            
                            let loadedCount = 0;
                            const totalProducts = dealProductRows.length;
                            
                            dealProductRows.forEach(function (row) {
                              const productId = row.PRODUCT_ID;
                              if (!productId) {
                                // Produto manual (sem ID) - adicionar como serviço manual
                                if (row.PRODUCT_NAME) {
                                  const manualService = {
                                    NAME: row.PRODUCT_NAME,
                                    QUANTITY: Number(row.QUANTITY || 1),
                                    SALE: Number(row.PRICE || 0),
                                    PRICE: Number(row.PRICE || 0),
                                    CURRENCY_ID: row.CURRENCY_ID || "BRL",
                                    ITEM_TYPE: "SRV",
                                    GROUP: ""
                                  };
                                  window.MANUAL_SERVICES.push(manualService);
                                  if (window.AppState) {
                                    window.AppState.MANUAL_SERVICES = window.MANUAL_SERVICES;
                                  }
                                  loadedCount++;
                                  if (loadedCount === totalProducts) {
                                    console.log("[Versão] Todos os produtos do negócio carregados (manuais)");
                                    renderVersionProducts();
                                  }
                                }
                                return;
                              }
                              
                              // Buscar detalhes do produto
                              BX24.callMethod(
                                "crm.product.get",
                                {
                                  id: productId,
                                },
                                function (prodRes) {
                                  if (!prodRes.error()) {
                                    const product = prodRes.data();
                                    
                                    // Verificar se é serviço ou produto
                                    const isService = product.IS_SERVICE === "Y" || product.IS_SERVICE === true || 
                                                     (product.PROPERTY_173 && product.PROPERTY_173 === "SERVICE");
                                    
                                    const productData = {
                                      ID: product.ID,
                                      NAME: product.NAME || row.PRODUCT_NAME || "",
                                      QUANTITY: Number(row.QUANTITY || 1),
                                      SALE: Number(row.PRICE || 0),
                                      PRICE: Number(row.PRICE || 0),
                                      COST: Number(product.COST || 0),
                                      CURRENCY_ID: row.CURRENCY_ID || product.CURRENCY_ID || "BRL",
                                      ITEM_TYPE: isService ? "SRV" : (product.ITEM_TYPE || "HW"),
                                      GROUP: product.GROUP || "",
                                      PARTNUMBER: product.PARTNUMBER || "",
                                      NCM: product.NCM || ""
                                    };
                                    
                                    if (isService) {
                                      window.SELECTED_SERVICES_CATALOG[productId] = productData;
                                      if (window.AppState) {
                                        if (!window.AppState.SELECTED_SERVICES_CATALOG) {
                                          window.AppState.SELECTED_SERVICES_CATALOG = {};
                                        }
                                        window.AppState.SELECTED_SERVICES_CATALOG[productId] = productData;
                                      }
                                    } else {
                                      window.SELECTED_PRODUCTS[productId] = productData;
                                      if (window.AppState) {
                                        if (!window.AppState.SELECTED_PRODUCTS) {
                                          window.AppState.SELECTED_PRODUCTS = {};
                                        }
                                        window.AppState.SELECTED_PRODUCTS[productId] = productData;
                                      }
                                    }
                                  }
                                  
                                  loadedCount++;
                                  if (loadedCount === totalProducts) {
                                    console.log("[Versão] Todos os produtos do negócio carregados");
                                    // Carregar produtos na lista principal
                                    loadVersionProductsIntoList();
                                    renderVersionProducts();
                                  }
                                }
                              );
                            });
                          } else {
                            console.log("[Versão] Nenhum produto encontrado no negócio também");
                          }
                        }
                      }
                    );
                  }
                }
              }

              // Carregar empresa e contato
              if (window.SELECTED_DEAL.COMPANY_ID) {
                BX24.callMethod(
                  "crm.company.get",
                  {
                    id: window.SELECTED_DEAL.COMPANY_ID,
                    select: [
                      "ID",
                      "TITLE",
                      "COMPANY_TITLE",
                      "ADDRESS",
                      "ADDRESS_CITY",
                      "ADDRESS_REGION",
                      "ADDRESS_POSTAL_CODE",
                      "ADDRESS_PROVINCE",
                    ],
                  },
                  function (cRes) {
                    if (!cRes.error()) {
                      window.COMPANY_DATA = cRes.data();
                      if (typeof window.prefillClientOptionsFromCompany === "function") {
                        window.prefillClientOptionsFromCompany(window.COMPANY_DATA);
                      }
                    }
                    afterVersionLoaded(quoteId);
                  }
                );
              } else {
                afterVersionLoaded(quoteId);
              }
            }
          );
}

/**
 * Função chamada após carregar dados da versão
 */
function afterVersionLoaded(quoteId) {
  const statusBar = document.getElementById("status-bar");
  if (statusBar) statusBar.innerText = "Versão carregada com sucesso! Todos os dados foram preenchidos. Você pode fazer alterações e gerar uma nova versão.";

  // Salvar quoteId para referência
  window.LOADED_QUOTE_ID = quoteId;
  
  console.log("[Versão] Dados da versão carregados. Quote ID:", quoteId);
  console.log("[Versão] CLIENT_OPTIONS atualizado:", window.CLIENT_OPTIONS);
  
  // Atualizar interface de produtos/serviços primeiro
  if (typeof window.emitAppChange === "function") {
    window.emitAppChange("products");
  } else {
    document.dispatchEvent(new CustomEvent("app:changed", { detail: { source: "products" } }));
  }
  
  // Renderizar campos de prazos para garantir que existam no DOM
  if (typeof window.renderStep4Prazos === "function") {
    window.renderStep4Prazos();
  }
  
  // Renderizar campos de objetivo (Step 1)
  if (typeof window.renderStep1Objetivo === "function") {
    window.renderStep1Objetivo();
  }
  
  // Aguardar um pouco para garantir que os campos sejam renderizados
  setTimeout(() => {
    // Navegar para o Step 1 primeiro para garantir que os campos sejam renderizados
    if (typeof window.showStep === "function") {
      window.showStep(1);
    }
    
    // Aguardar renderização e então atualizar campos
    setTimeout(() => {
      // Atualizar todos os campos do formulário com os dados carregados
      updateAllFormFieldsFromVersion();
      
      // Renderizar produtos selecionados
      if (typeof window.renderFinalSpecs === "function") {
        window.renderFinalSpecs();
      } else if (typeof renderFinalSpecs === "function") {
        renderFinalSpecs();
      }
      
      // Aguardar mais um pouco e atualizar novamente (para garantir)
      setTimeout(() => {
        updateAllFormFieldsFromVersion();
        
        // Re-renderizar campos de prazos após atualizar valores
        if (typeof window.renderStep4Prazos === "function") {
          window.renderStep4Prazos();
        }
        
        // Renderizar produtos novamente para garantir
        if (typeof window.renderFinalSpecs === "function") {
          window.renderFinalSpecs();
        } else if (typeof renderFinalSpecs === "function") {
          renderFinalSpecs();
        }
      }, 300);
    }, 300);
  }, 200);
}

/**
 * Atualiza todos os campos do formulário com os dados da versão carregada
 */
function updateAllFormFieldsFromVersion() {
  const CO = window.CLIENT_OPTIONS || {};
  
  console.log("[Versão] Atualizando campos do formulário com:", CO);
  console.log("[Versão] Valores disponíveis:", {
    proposalPagamento: CO.proposalPagamento,
    proposalObjective: CO.proposalObjective,
    proposalPrazoEntrega: CO.proposalPrazoEntrega,
    proposalCnpjFaturamento: CO.proposalCnpjFaturamento,
    proposalCnpjEntrega: CO.proposalCnpjEntrega
  });
  
  // Função auxiliar para atualizar um campo
  function updateField(fieldId, value, logName) {
    const field = document.getElementById(fieldId);
    if (field) {
      if (value !== undefined && value !== null && value !== '') {
        const oldValue = field.value;
        field.value = value;
        console.log(`[Versão] Campo ${logName} (${fieldId}) atualizado: "${oldValue}" → "${value}"`);
        // Disparar eventos para atualizar o estado
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
        // Também atualizar diretamente no CLIENT_OPTIONS se necessário
        if (fieldId === 'proposal-pagamento') {
          window.CLIENT_OPTIONS.proposalPagamento = String(value).trim();
        } else if (fieldId === 'proposal-prazo-entrega') {
          window.CLIENT_OPTIONS.proposalPrazoEntrega = Number(value);
        } else if (fieldId === 'proposal-cnpj-faturamento') {
          window.CLIENT_OPTIONS.proposalCnpjFaturamento = String(value).trim();
        } else if (fieldId === 'proposal-cnpj-entrega') {
          window.CLIENT_OPTIONS.proposalCnpjEntrega = String(value).trim();
        } else if (fieldId === 'proposal-objective') {
          window.CLIENT_OPTIONS.proposalObjective = String(value).trim();
        }
        return true;
      } else {
        console.log(`[Versão] Campo ${logName} (${fieldId}) tem valor vazio/null/undefined:`, value);
      }
      return false;
    } else {
      console.warn(`[Versão] Campo ${fieldId} (${logName}) não encontrado no DOM`);
      return false;
    }
  }
  
  // Atualizar todos os campos
  let updatedCount = 0;
  
  if (CO.proposalPagamento) {
    if (updateField('proposal-pagamento', CO.proposalPagamento, 'pagamento')) updatedCount++;
  } else {
    console.log("[Versão] proposalPagamento não disponível em CLIENT_OPTIONS");
  }
  
  if (CO.proposalPrazoEntrega !== undefined && CO.proposalPrazoEntrega !== null && CO.proposalPrazoEntrega !== '') {
    if (updateField('proposal-prazo-entrega', CO.proposalPrazoEntrega, 'prazo de entrega')) updatedCount++;
  } else {
    console.log("[Versão] proposalPrazoEntrega não disponível em CLIENT_OPTIONS");
  }
  
  if (CO.proposalCnpjFaturamento) {
    if (updateField('proposal-cnpj-faturamento', CO.proposalCnpjFaturamento, 'CNPJ faturamento')) updatedCount++;
  } else {
    console.log("[Versão] proposalCnpjFaturamento não disponível em CLIENT_OPTIONS");
  }
  
  if (CO.proposalCnpjEntrega) {
    if (updateField('proposal-cnpj-entrega', CO.proposalCnpjEntrega, 'CNPJ entrega')) updatedCount++;
  } else {
    console.log("[Versão] proposalCnpjEntrega não disponível em CLIENT_OPTIONS");
  }
  
  if (CO.proposalObjective) {
    if (updateField('proposal-objective', CO.proposalObjective, 'objetivo')) updatedCount++;
  }
  
  // Atualizar campo de alteração (Step 5) - deixar vazio para nova versão
  const alteracaoInput = document.getElementById("proposal-alteracao");
  if (alteracaoInput) {
    alteracaoInput.value = '';
    alteracaoInput.dispatchEvent(new Event('input', { bubbles: true }));
  }
  
  console.log(`[Versão] ${updatedCount} campos do formulário atualizados`);
  
  // Forçar atualização da interface de produtos/serviços
  if (typeof window.emitAppChange === "function") {
    window.emitAppChange("products");
  }
  
  // Re-renderizar campos de prazos para garantir que os valores sejam exibidos
  setTimeout(() => {
    if (typeof window.renderStep4Prazos === "function") {
      window.renderStep4Prazos();
    }
  }, 100);
}

/**
 * Função auxiliar para extrair forma de pagamento dos comentários
 */
function extractPagamentoFromComments(comments) {
  if (!comments) return '';
  // Tentar vários padrões
  const patterns = [
    /Forma de pagamento[:\s]+([^\n]+)/i,
    /Pagamento[:\s]+([^\n]+)/i,
    /Forma[:\s]+([^\n]+)/i,
    /Pagamento[:\s]*([A-Za-z0-9\s]+)/i
  ];
  
  for (const pattern of patterns) {
    const match = comments.match(pattern);
    if (match && match[1]) {
      const value = match[1].trim();
      if (value && value.length > 0) {
        console.log("[Versão] Pagamento extraído dos comentários:", value);
        return value;
      }
    }
  }
  
  return '';
}

/**
 * Função auxiliar para extrair CNPJ dos comentários
 */
function extractCnpjFromComments(comments, type) {
  if (!comments) return '';
  const pattern = type === 'faturamento' 
    ? /CNPJ.*Faturamento[:\s]+([0-9.\-\/]+)/i
    : /CNPJ.*Entrega[:\s]+([0-9.\-\/]+)/i;
  const match = comments.match(pattern);
  return match ? match[1].trim() : '';
}

// Expor funções globalmente (loadDeals já foi exposta acima)
window.showVersionsList = showVersionsList;
window.loadVersionData = loadVersionData;
