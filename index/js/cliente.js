// js/steps/step1-deal-client.js
/**
 * Este arquivo depende de:
 * - window.COMPANY_CUSTOM_FIELDS (ex: { CNPJ:'UF_...', IE:'UF_...' })
 * - helpers: setText(id, value)
 * - opcional: updateClienteResumo(), updateReviewClientBlock(), updateReview()
 *
 * Regras implementadas:
 * - REGRA INVERTIDA (única fonte de verdade):
 *    IE preenchida  => cliente NÃO é isento
 *    IE vazia       => cliente É isento
 *
 * - UI:
 *    #cli-empresa-ie  => mostra SOMENTE a IE (número) se existir; senão "—"
 *    #cli-isento      => mostra "Cliente isento" ou "Cliente não é isento"
 */

(function () {
  // =========================
  // Estado inicial do Step
  // =========================
  function resetClientEntities() {
    window.COMPANY_DATA = null;
    window.CONTACT_DATA = null;

    window.CLIENT_OPTIONS = {
      faturamentoUF: "SP",
      isentoICMS: false,
      hasProducts: true,
      hasServices: true,
    };
  }

  // =========================
  // Utils
  // =========================
  function normStr(v) {
    return (v ?? "").toString().trim();
  }

  function guessUFFromCompany(company) {
    const ufGuess = normStr(company?.ADDRESS_REGION).toUpperCase();
    if (!ufGuess) return "SP";

    // Alguns Bitrix trazem "São Paulo" no ADDRESS_REGION
    if (ufGuess === "SP" || ufGuess.includes("SÃO PAULO") || ufGuess.includes("SAO PAULO")) {
      return "SP";
    }
    return ufGuess.slice(0, 2);
  }

  function hasCompanyIEFieldMapping() {
    return !!(window.COMPANY_CUSTOM_FIELDS && window.COMPANY_CUSTOM_FIELDS.IE);
  }

  function hasCompanyCNPJFieldMapping() {
    return !!(window.COMPANY_CUSTOM_FIELDS && window.COMPANY_CUSTOM_FIELDS.CNPJ);
  }

  function getIE(company) {
    if (!company) return "";
    if (!hasCompanyIEFieldMapping()) return "";
    
    const fieldName = window.COMPANY_CUSTOM_FIELDS.IE;
    const raw = company[fieldName];
    
    // Lidar com diferentes formatos do Bitrix24
    if (raw === null || raw === undefined) return "";
    if (typeof raw === 'string' || typeof raw === 'number') return normStr(raw);
    if (typeof raw === 'object') {
      if ('VALUE' in raw) return normStr(raw.VALUE);
      if ('value' in raw) return normStr(raw.value);
      if (Array.isArray(raw) && raw.length > 0) {
        const first = raw[0];
        if (typeof first === 'string' || typeof first === 'number') return normStr(first);
        if (typeof first === 'object' && ('VALUE' in first || 'value' in first)) {
          return normStr(first.VALUE || first.value);
        }
      }
    }
    
    return "";
  }

  function getCNPJ(company) {
    if (!company) return "";
    if (!hasCompanyCNPJFieldMapping()) return "";
    
    const fieldName = window.COMPANY_CUSTOM_FIELDS.CNPJ;
    const raw = company[fieldName];
    
    // Lidar com diferentes formatos do Bitrix24
    if (raw === null || raw === undefined) return "";
    if (typeof raw === 'string' || typeof raw === 'number') return normStr(raw);
    if (typeof raw === 'object') {
      if ('VALUE' in raw) return normStr(raw.VALUE);
      if ('value' in raw) return normStr(raw.value);
      if (Array.isArray(raw) && raw.length > 0) {
        const first = raw[0];
        if (typeof first === 'string' || typeof first === 'number') return normStr(first);
        if (typeof first === 'object' && ('VALUE' in first || 'value' in first)) {
          return normStr(first.VALUE || first.value);
        }
      }
    }
    
    return "";
  }

  /**
   * REGRA (invertida):
   * - Se IE preenchida -> NÃO isento
   * - Se IE vazia/ausente -> ISENTO
   */
  function isEmpresaIsentaICMS(company) {
    if (!company) return true;

    // Se não tiver mapeamento do campo IE, assume isento (para não marcar errado)
    if (!hasCompanyIEFieldMapping()) return true;

    const ie = getIE(company);

    // IE preenchida => NÃO isento
    // IE vazia => isento
    return ie === "";
  }

  // =========================
  // Prefill de opções do cliente
  // =========================
  function prefillClientOptionsFromCompany(company) {
    if (!company) return;

    // UF
    window.CLIENT_OPTIONS.faturamentoUF = guessUFFromCompany(company);

    // Isenção ICMS (regra invertida)
    window.CLIENT_OPTIONS.isentoICMS = isEmpresaIsentaICMS(company);

    // Preencher dados adicionais para o step 5
    const uf = guessUFFromCompany(company);
    const cidade = normStr(company.ADDRESS_CITY);
    
    window.CLIENT_OPTIONS.uf = uf;
    window.CLIENT_OPTIONS.cidade = cidade;
    window.CLIENT_OPTIONS.cidadeUF = cidade && uf ? `${cidade} / ${uf}` : (uf ? `— / ${uf}` : '—');
    
    // CNPJ e IE
    const cnpj = getCNPJ(company);
    const ie = getIE(company);
    
    window.CLIENT_OPTIONS.cnpj = cnpj;
    window.CLIENT_OPTIONS.CNPJ = cnpj;
    window.CLIENT_OPTIONS.ie = ie;
    window.CLIENT_OPTIONS.IE = ie;
  }

  // =========================
  // Preencher resumo de cliente (Empresa + Contato)
  // =========================
  function preencherResumoClienteFromEntities(company, contact) {
    // ---------- EMPRESA ----------
    if (company) {
      const razao = company.TITLE || "";
      const fantasia = company.COMPANY_TITLE || "";

      const cnpj = getCNPJ(company);
      const ieVal = getIE(company);

      // regra única (invertida)
      const isentoFlag = (ieVal === "");

      const endereco = [company.ADDRESS, company.ADDRESS_PROVINCE].filter(Boolean).join(" - ");
      const cidadeUF = [company.ADDRESS_CITY, company.ADDRESS_REGION, company.ADDRESS_POSTAL_CODE]
        .filter(Boolean)
        .join(" / ");

      // Campos do Step 2
      setText("cli-empresa-razao", razao || "—");
      setText("cli-empresa-fantasia", fantasia || "—"); // caso exista no HTML (se não existir, setText deve ignorar)
      setText("cli-empresa-cnpj", cnpj || "—");

      // IE: mostra apenas o valor se existir
      // (não coloca "Isento..." aqui para não conflitar com o campo de Isenção)
      setText("cli-empresa-ie", ieVal || "—");

      // Isenção ICMS: status
      setText("cli-isento", isentoFlag ? "Cliente isento" : "Cliente não é isento");

      setText("cli-empresa-endereco", endereco || "—"); // caso exista no HTML
      setText("cli-empresa-cidadeuf", cidadeUF || "—");

      // Atualiza opções globais
      window.CLIENT_OPTIONS.faturamentoUF = guessUFFromCompany(company);
      window.CLIENT_OPTIONS.isentoICMS = isentoFlag;
    } else {
      // fallback
      setText("cli-empresa-razao", "—");
      setText("cli-empresa-fantasia", "—");
      setText("cli-empresa-cnpj", "—");
      setText("cli-empresa-ie", "—");
      setText("cli-isento", "—");
      setText("cli-empresa-endereco", "—");
      setText("cli-empresa-cidadeuf", "—");
    }

    // ---------- CONTATO ----------
    if (contact) {
      const nome = [contact.NAME, contact.LAST_NAME].filter(Boolean).join(" ");

      let email = "";
      if (contact.EMAIL && contact.EMAIL[0] && contact.EMAIL[0].VALUE) email = contact.EMAIL[0].VALUE;

      let phone = "";
      if (contact.PHONE && contact.PHONE[0] && contact.PHONE[0].VALUE) phone = contact.PHONE[0].VALUE;

      setText("cli-contato-nome", nome || "—");
      setText("cli-contato-contato", [email, phone].filter(Boolean).join(" / ") || "—");
    } else {
      setText("cli-contato-nome", "—");
      setText("cli-contato-contato", "—");
    }

    // Hooks de atualização (mantém compatibilidade)
    if (typeof updateClienteResumo === "function") updateClienteResumo();
    if (typeof updateReviewClientBlock === "function") updateReviewClientBlock();
    else if (typeof updateReview === "function") updateReview();
  }

  // =========================
  // Expor no escopo global  seu projeto usa)
  // =========================
  window.resetClientEntities = resetClientEntities;
  window.prefillClientOptionsFromCompany = prefillClientOptionsFromCompany;
  window.preencherResumoClienteFromEntities = preencherResumoClienteFromEntities;

  // opcional (ajuda em outros steps)
  window.isEmpresaIsentaICMS = isEmpresaIsentaICMS;
})();
