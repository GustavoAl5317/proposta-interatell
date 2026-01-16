// js/steps/step5-final-review.js

(function () {
  // ----------------------------
  // HELPERS
  // ----------------------------
  function esc(s) {
    const v = String(s ?? '');
    return v
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function extractValue(value) {
    if (value === undefined || value === null) return "";
    if (typeof value === "object") {
      // Tentar várias propriedades comuns do Bitrix
      if (value.VALUE !== undefined && value.VALUE !== null) {
        const val = value.VALUE;
        // Se VALUE também for objeto, tentar extrair dele
        if (typeof val === "object" && val !== null) {
          if (val.VALUE !== undefined) return String(val.VALUE).trim();
          if (val.value !== undefined) return String(val.value).trim();
          if (val.ID !== undefined) return String(val.ID).trim();
          if (val.id !== undefined) return String(val.id).trim();
        }
        return String(val).trim();
      }
      if (value.value !== undefined && value.value !== null) {
        return String(value.value).trim();
      }
      if (value.TEXT !== undefined && value.TEXT !== null) {
        return String(value.TEXT).trim();
      }
      if (value.text !== undefined && value.text !== null) {
        return String(value.text).trim();
      }
      if (value.ID !== undefined && value.ID !== null) {
        return String(value.ID).trim();
      }
      if (value.id !== undefined && value.id !== null) {
        return String(value.id).trim();
      }
      // Se for array, pegar o primeiro elemento
      if (Array.isArray(value) && value.length > 0) {
        return extractValue(value[0]);
      }
      
      // Se o objeto tem apenas uma propriedade e ela é um número/string, usar ela
      const keys = Object.keys(value);
      if (keys.length === 1) {
        const singleKey = keys[0];
        const singleValue = value[singleKey];
        if (singleValue !== undefined && singleValue !== null) {
          // Se for número ou string válida, retornar
          if (typeof singleValue === 'number' || typeof singleValue === 'string') {
            return String(singleValue).trim();
          }
          // Se for objeto, tentar extrair recursivamente
          if (typeof singleValue === 'object') {
            return extractValue(singleValue);
          }
        }
      }
      
      // Tentar pegar qualquer propriedade que seja número ou string não vazia
      for (const key of keys) {
        const propValue = value[key];
        if (propValue !== undefined && propValue !== null) {
          if (typeof propValue === 'number' && propValue > 0) {
            return String(propValue).trim();
          }
          if (typeof propValue === 'string' && propValue.trim() !== '') {
            return propValue.trim();
          }
        }
      }
      
      // Se não encontrou nada, tentar converter o objeto para string (pode ser um número)
      const str = String(value);
      if (str !== "[object Object]") {
        return str.trim();
      }
      return "";
    }
    return String(value).trim();
  }

  function getCompanyTitleSafe() {
    if (window.COMPANY_DATA && window.COMPANY_DATA.TITLE) return window.COMPANY_DATA.TITLE;
    if (window.SELECTED_DEAL && window.SELECTED_DEAL.COMPANY_TITLE) return window.SELECTED_DEAL.COMPANY_TITLE;
    if (window.SELECTED_DEAL && window.SELECTED_DEAL.COMPANY_ID) return 'Empresa #' + window.SELECTED_DEAL.COMPANY_ID;
    return '—';
  }

  function getClientIE() {
    // prioridade: o que você carregar no cliente.js (recomendado)
    const CO = window.CLIENT_OPTIONS || {};
    if (CO.ie) return String(CO.ie).trim();
    if (CO.IE) return String(CO.IE).trim();

    // fallback: campo da empresa no CRM
    const CF = window.COMPANY_CUSTOM_FIELDS || {};
    if (window.COMPANY_DATA && CF.IE && window.COMPANY_DATA[CF.IE]) {
      const raw = window.COMPANY_DATA[CF.IE];
      if (typeof raw === 'string' || typeof raw === 'number') return String(raw).trim();
      if (raw && typeof raw === 'object' && 'VALUE' in raw) return String(raw.VALUE ?? '').trim();
      // Tentar acessar diretamente se for objeto complexo
      if (raw && typeof raw === 'object' && raw.value) return String(raw.value).trim();
    }
    return '';
  }

  function getClientCNPJ() {
    const CO = window.CLIENT_OPTIONS || {};
    if (CO.cnpj) return String(CO.cnpj).trim();
    if (CO.CNPJ) return String(CO.CNPJ).trim();

    const CF = window.COMPANY_CUSTOM_FIELDS || {};
    if (window.COMPANY_DATA && CF.CNPJ && window.COMPANY_DATA[CF.CNPJ]) {
      const raw = window.COMPANY_DATA[CF.CNPJ];
      if (typeof raw === 'string' || typeof raw === 'number') return String(raw).trim();
      if (raw && typeof raw === 'object' && 'VALUE' in raw) return String(raw.VALUE ?? '').trim();
      // Tentar acessar diretamente se for objeto complexo
      if (raw && typeof raw === 'object' && raw.value) return String(raw.value).trim();
    }
    return '';
  }

  function isClientIsento() {
    const CO = window.CLIENT_OPTIONS || {};
    if (typeof CO.isentoICMS === 'boolean') return CO.isentoICMS;
    
    // Fallback: verificar diretamente no COMPANY_DATA
    if (window.COMPANY_DATA) {
      const CF = window.COMPANY_CUSTOM_FIELDS || {};
      if (CF.IE && window.COMPANY_DATA[CF.IE]) {
        const ie = window.COMPANY_DATA[CF.IE];
        const ieStr = typeof ie === 'string' ? ie : (ie?.VALUE || ie?.value || '');
        return !ieStr || ieStr.trim() === '';
      }
    }
    
    return false;
  }

  function getCidadeUf() {
    const CO = window.CLIENT_OPTIONS || {};
    if (CO.cidadeUF) return String(CO.cidadeUF);
    if (CO.cidade && CO.uf) return `${CO.cidade} / ${CO.uf}`;
    if (CO.uf) return `— / ${CO.uf}`;
    
    // Fallback: buscar diretamente de COMPANY_DATA
    if (window.COMPANY_DATA) {
      const cidade = (window.COMPANY_DATA.ADDRESS_CITY || '').trim();
      let uf = (window.COMPANY_DATA.ADDRESS_REGION || '').trim().toUpperCase();
      
      // Normalizar UF (pode vir como "São Paulo" ou "SP")
      if (uf && uf.length > 2) {
        if (uf.includes('SÃO PAULO') || uf.includes('SAO PAULO')) uf = 'SP';
        else uf = uf.slice(0, 2);
      }
      
      if (cidade && uf) return `${cidade} / ${uf}`;
      if (uf) return `— / ${uf}`;
    }
    
    return '—';
  }

  function ensureObjectiveState() {
    if (!window.CLIENT_OPTIONS || typeof window.CLIENT_OPTIONS !== 'object') window.CLIENT_OPTIONS = {};
    if (typeof window.CLIENT_OPTIONS.proposalObjective !== 'string') {
      window.CLIENT_OPTIONS.proposalObjective = '';
    }
  }

  function ensurePagamentoState() {
    if (!window.CLIENT_OPTIONS || typeof window.CLIENT_OPTIONS !== 'object') window.CLIENT_OPTIONS = {};
    if (typeof window.CLIENT_OPTIONS.proposalPagamento !== 'string') {
      window.CLIENT_OPTIONS.proposalPagamento = '';
    }
  }

  function ensurePrazoEntregaState() {
    if (!window.CLIENT_OPTIONS || typeof window.CLIENT_OPTIONS !== 'object') window.CLIENT_OPTIONS = {};
    if (typeof window.CLIENT_OPTIONS.proposalPrazoEntrega !== 'number' && typeof window.CLIENT_OPTIONS.proposalPrazoEntrega !== 'string') {
      window.CLIENT_OPTIONS.proposalPrazoEntrega = '';
    }
  }

  function ensureAlteracaoState() {
    if (!window.CLIENT_OPTIONS || typeof window.CLIENT_OPTIONS !== 'object') window.CLIENT_OPTIONS = {};
    if (typeof window.CLIENT_OPTIONS.proposalAlteracao !== 'string') {
      window.CLIENT_OPTIONS.proposalAlteracao = '';
    }
  }

  function ensureCnpjFaturamentoState() {
    if (!window.CLIENT_OPTIONS || typeof window.CLIENT_OPTIONS !== 'object') window.CLIENT_OPTIONS = {};
    if (typeof window.CLIENT_OPTIONS.proposalCnpjFaturamento !== 'string') {
      window.CLIENT_OPTIONS.proposalCnpjFaturamento = '';
    }
  }

  function ensureCnpjEntregaState() {
    if (!window.CLIENT_OPTIONS || typeof window.CLIENT_OPTIONS !== 'object') window.CLIENT_OPTIONS = {};
    if (typeof window.CLIENT_OPTIONS.proposalCnpjEntrega !== 'string') {
      window.CLIENT_OPTIONS.proposalCnpjEntrega = '';
    }
  }

  function getAllItems() {
    // reutiliza sua função central
    if (typeof window.getAllSelectedItemsForFinalSpecs === 'function') {
      const items = window.getAllSelectedItemsForFinalSpecs() || [];
      if (items.length > 0) return items;
    }

    // fallback melhorado: busca em ambos os lugares
    const S = window.AppState || {};
    const products = S.SELECTED_PRODUCTS || window.SELECTED_PRODUCTS || {};
    const servicesCat = S.SELECTED_SERVICES_CATALOG || window.SELECTED_SERVICES_CATALOG || {};
    const manual = S.MANUAL_SERVICES || window.MANUAL_SERVICES || [];

    const out = [];
    Object.keys(products).forEach(id => {
      const prod = products[id];
      if (prod) out.push({ id, isService:false, ref: prod });
    });
    Object.keys(servicesCat).forEach(id => {
      const s = servicesCat[id];
      if (s) {
        if (!s.ITEM_TYPE) s.ITEM_TYPE = 'SRV';
        out.push({ id: 'svc-' + id, isService:true, ref: s });
      }
    });
    manual.forEach((s, idx) => {
      if (s) {
        if (!s.ITEM_TYPE) s.ITEM_TYPE = 'SRV';
        out.push({ id: 'manual-' + idx, isService:true, ref: s });
      }
    });
    return out;
  }

  function formatMoney(v, cur) {
    if (typeof window.formatByCurrency === 'function') return window.formatByCurrency(v, cur);
    // fallback simples
    const n = Number(v) || 0;
    return (cur || 'BRL').toUpperCase() === 'USD'
      ? n.toFixed(2)
      : n.toFixed(2).replace('.', ',');
  }

  // ----------------------------
  // RENDER: CLIENT / FISCAL CARD
  // ----------------------------
  function renderClientFiscalBlock() {
    const companyName = getCompanyTitleSafe();
    const cnpj = getClientCNPJ() || '—';
    const ie = getClientIE();
    const ieTxt = ie ? ie : (isClientIsento() ? 'Isento' : '—');
    const isentoTxt = isClientIsento() ? 'Cliente é isento de ICMS' : 'Cliente não é isento';
    const cidadeUf = getCidadeUf();

    return `
      <div style="display:grid;gap:10px;margin-top:10px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div style="border:1px solid #e2e6f3;border-radius:12px;padding:10px 12px;background:#fff;">
            <div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.02em;">Razão Social</div>
            <div style="font-size:13px;color:#111827;margin-top:6px;">${esc(companyName)}</div>
          </div>
          <div style="border:1px solid #e2e6f3;border-radius:12px;padding:10px 12px;background:#fff;">
            <div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.02em;">CNPJ</div>
            <div style="font-size:13px;color:#111827;margin-top:6px;">${esc(cnpj)}</div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div style="border:1px solid #e2e6f3;border-radius:12px;padding:10px 12px;background:#fff;">
            <div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.02em;">IE</div>
            <div style="font-size:13px;color:#111827;margin-top:6px;">${esc(ieTxt)}</div>
          </div>
          <div style="border:1px solid #e2e6f3;border-radius:12px;padding:10px 12px;background:#fff;">
            <div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.02em;">Isenção ICMS</div>
            <div style="font-size:13px;color:#111827;margin-top:6px;">${esc(isentoTxt)}</div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr;gap:10px;">
          <div style="border:1px solid #e2e6f3;border-radius:12px;padding:10px 12px;background:#fff;">
            <div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:.02em;">Cidade / UF</div>
            <div style="font-size:13px;color:#111827;margin-top:6px;">${esc(cidadeUf)}</div>
          </div>
        </div>
      </div>
    `;
  }

  // ----------------------------
  // RENDER: OBJECTIVE FIELD
  // ----------------------------
  function renderObjectiveField() {
    ensureObjectiveState();
    const value = window.CLIENT_OPTIONS.proposalObjective || '';

    return `
      <div style="margin-top:16px;padding:16px;background:#f9fafb;border-radius:10px;border:1px solid #e5e7eb;">
        <div style="font-size:13px;font-weight:600;margin-bottom:8px;color:#111827;display:flex;align-items:center;gap:6px;">
          <span>📋</span>
          <span>Objetivo da proposta</span>
        </div>
        <textarea id="proposal-objective"
          style="width:100%;max-width:100%;min-height:80px;max-height:180px;border:1px solid #d1d5db;border-radius:8px;padding:10px 12px;font-size:13px;outline:none;resize:vertical;box-sizing:border-box;font-family:inherit;background:#fff;transition:border-color 0.15s ease,box-shadow 0.15s ease;"
          placeholder="Descreva o objetivo (ex: Renovação, Expansão de portas, Novo projeto, etc.)"
          onfocus="this.style.borderColor='#1565d8';this.style.boxShadow='0 0 0 3px rgba(21,101,216,0.1)';"
          onblur="this.style.borderColor='#d1d5db';this.style.boxShadow='none';"
        >${esc(value)}</textarea>
        <div style="font-size:11px;color:#6b7280;margin-top:6px;">
          Este texto será usado na proposta.
        </div>
      </div>
    `;
  }

  function bindObjectiveField() {
    const el = document.getElementById('proposal-objective');
    if (!el) return;

    // Remover listeners anteriores para evitar duplicação
    const newEl = el.cloneNode(true);
    el.parentNode.replaceChild(newEl, el);

    newEl.addEventListener('input', function () {
      ensureObjectiveState();
      window.CLIENT_OPTIONS.proposalObjective = this.value || '';
      // Não disparar re-render durante digitação para evitar perda de foco
    });

    newEl.addEventListener('blur', function () {
      // Só disparar evento quando sair do campo
      if (typeof window.emitAppChange === 'function') {
        window.emitAppChange('review');
      } else {
        document.dispatchEvent(new CustomEvent('app:changed', { detail: { source: 'review' } }));
      }
    });
  }

  // ----------------------------
  // RENDER: FORMA DE PAGAMENTO FIELD
  // ----------------------------
  function renderPagamentoField() {
    ensurePagamentoState();
    const value = window.CLIENT_OPTIONS.proposalPagamento || '';

    return `
      <div style="margin-top:16px;padding:16px;background:#f9fafb;border-radius:10px;border:1px solid #e5e7eb;">
        <div style="font-size:13px;font-weight:600;margin-bottom:8px;color:#111827;display:flex;align-items:center;gap:6px;">
          <span>💳</span>
          <span>Forma de pagamento <span style="color:#c62828;font-size:14px;">*</span></span>
        </div>
        <input type="text" id="proposal-pagamento"
          style="width:100%;max-width:500px;border:1px solid #d1d5db;border-radius:8px;padding:10px 12px;font-size:13px;outline:none;box-sizing:border-box;background:#fff;transition:border-color 0.15s ease,box-shadow 0.15s ease;"
          placeholder="Digite a forma de pagamento"
          value="${esc(value)}"
          required
          onfocus="this.style.borderColor='#1565d8';this.style.boxShadow='0 0 0 3px rgba(21,101,216,0.1)';"
          onblur="this.style.borderColor='#d1d5db';this.style.boxShadow='none';"
        />
        <div style="font-size:11px;color:#6b7280;margin-top:6px;">
          Este campo é obrigatório e será usado na proposta.
        </div>
      </div>
    `;
  }

  // ----------------------------
  // RENDER: PRAZO DE ENTREGA FIELD
  // ----------------------------
  function renderPrazoEntregaField() {
    ensurePrazoEntregaState();
    const value = window.CLIENT_OPTIONS.proposalPrazoEntrega || '';

    return `
      <div style="margin-top:16px;padding:16px;background:#f9fafb;border-radius:10px;border:1px solid #e5e7eb;">
        <div style="font-size:13px;font-weight:600;margin-bottom:8px;color:#111827;display:flex;align-items:center;gap:6px;">
          <span>📅</span>
          <span>Prazo de entrega (dias)</span>
        </div>
        <input type="number" id="proposal-prazo-entrega" min="0" step="1"
          style="width:100%;max-width:200px;border:1px solid #d1d5db;border-radius:8px;padding:10px 12px;font-size:13px;outline:none;box-sizing:border-box;background:#fff;transition:border-color 0.15s ease,box-shadow 0.15s ease;"
          placeholder="Ex: 30"
          value="${esc(value)}"
          onfocus="this.style.borderColor='#1565d8';this.style.boxShadow='0 0 0 3px rgba(21,101,216,0.1)';"
          onblur="this.style.borderColor='#d1d5db';this.style.boxShadow='none';"
        />
        <div style="font-size:11px;color:#6b7280;margin-top:6px;">
          Informe o prazo de entrega em dias. Este valor será usado na proposta.
        </div>
      </div>
    `;
  }

  function bindPrazoEntregaField() {
    const el = document.getElementById('proposal-prazo-entrega');
    if (!el) return;

    // Remover listeners anteriores para evitar duplicação
    const newEl = el.cloneNode(true);
    el.parentNode.replaceChild(newEl, el);

    newEl.addEventListener('input', function () {
      ensurePrazoEntregaState();
      const numValue = parseInt(this.value, 10);
      window.CLIENT_OPTIONS.proposalPrazoEntrega = isNaN(numValue) ? '' : numValue;
      // Não disparar re-render durante digitação para evitar perda de foco
    });

    newEl.addEventListener('blur', function () {
      // Só disparar evento quando sair do campo
      if (typeof window.emitAppChange === 'function') {
        window.emitAppChange('review');
      } else {
        document.dispatchEvent(new CustomEvent('app:changed', { detail: { source: 'review' } }));
      }
    });
  }

  function bindPagamentoField() {
    const el = document.getElementById('proposal-pagamento');
    if (!el) return;

    // Remover listeners anteriores para evitar duplicação
    const newEl = el.cloneNode(true);
    el.parentNode.replaceChild(newEl, el);

    newEl.addEventListener('input', function () {
      ensurePagamentoState();
      window.CLIENT_OPTIONS.proposalPagamento = this.value || '';
      // Remove classe de erro se houver
      this.style.borderColor = '#e2e6f3';
      // Não disparar re-render durante digitação para evitar perda de foco
    });

    newEl.addEventListener('blur', function () {
      // Só disparar evento quando sair do campo
      if (typeof window.emitAppChange === 'function') {
        window.emitAppChange('review');
      } else {
        document.dispatchEvent(new CustomEvent('app:changed', { detail: { source: 'review' } }));
      }
    });
  }

  // ----------------------------
  // RENDER: CNPJ FATURAMENTO FIELD
  // ----------------------------
  function renderCnpjFaturamentoField() {
    ensureCnpjFaturamentoState();
    const value = window.CLIENT_OPTIONS.proposalCnpjFaturamento || '';

    return `
      <div style="margin-top:16px;padding:16px;background:#f9fafb;border-radius:10px;border:1px solid #e5e7eb;">
        <div style="font-size:13px;font-weight:600;margin-bottom:8px;color:#111827;display:flex;align-items:center;gap:6px;">
          <span>🏢</span>
          <span>CNPJ de Faturamento <span style="color:#c62828;font-size:14px;">*</span></span>
        </div>
        <input type="text" id="proposal-cnpj-faturamento"
          style="width:100%;max-width:300px;border:1px solid #d1d5db;border-radius:8px;padding:10px 12px;font-size:13px;outline:none;box-sizing:border-box;background:#fff;transition:border-color 0.15s ease,box-shadow 0.15s ease;"
          placeholder="00.000.000/0000-00"
          value="${esc(value)}"
          required
          onfocus="this.style.borderColor='#1565d8';this.style.boxShadow='0 0 0 3px rgba(21,101,216,0.1)';"
          onblur="this.style.borderColor='#d1d5db';this.style.boxShadow='none';"
        />
        <div style="font-size:11px;color:#6b7280;margin-top:6px;">
          Este campo é obrigatório e será usado na proposta.
        </div>
      </div>
    `;
  }

  function bindCnpjFaturamentoField() {
    const el = document.getElementById('proposal-cnpj-faturamento');
    if (!el) return;

    // Remover listeners anteriores para evitar duplicação
    const newEl = el.cloneNode(true);
    el.parentNode.replaceChild(newEl, el);

    newEl.addEventListener('input', function () {
      ensureCnpjFaturamentoState();
      window.CLIENT_OPTIONS.proposalCnpjFaturamento = this.value || '';
      // Remove classe de erro se houver
      this.style.borderColor = '#e2e6f3';
    });

    newEl.addEventListener('blur', function () {
      if (typeof window.emitAppChange === 'function') {
        window.emitAppChange('review');
      } else {
        document.dispatchEvent(new CustomEvent('app:changed', { detail: { source: 'review' } }));
      }
    });
  }

  // ----------------------------
  // RENDER: CNPJ ENTREGA FIELD
  // ----------------------------
  function renderCnpjEntregaField() {
    ensureCnpjEntregaState();
    const value = window.CLIENT_OPTIONS.proposalCnpjEntrega || '';

    return `
      <div style="margin-top:16px;padding:16px;background:#f9fafb;border-radius:10px;border:1px solid #e5e7eb;">
        <div style="font-size:13px;font-weight:600;margin-bottom:8px;color:#111827;display:flex;align-items:center;gap:6px;">
          <span>🚚</span>
          <span>CNPJ de Entrega <span style="color:#c62828;font-size:14px;">*</span></span>
        </div>
        <input type="text" id="proposal-cnpj-entrega"
          style="width:100%;max-width:300px;border:1px solid #d1d5db;border-radius:8px;padding:10px 12px;font-size:13px;outline:none;box-sizing:border-box;background:#fff;transition:border-color 0.15s ease,box-shadow 0.15s ease;"
          placeholder="00.000.000/0000-00"
          value="${esc(value)}"
          required
          onfocus="this.style.borderColor='#1565d8';this.style.boxShadow='0 0 0 3px rgba(21,101,216,0.1)';"
          onblur="this.style.borderColor='#d1d5db';this.style.boxShadow='none';"
        />
        <div style="font-size:11px;color:#6b7280;margin-top:6px;">
          Este campo é obrigatório e será usado na proposta.
        </div>
      </div>
    `;
  }

  function bindCnpjEntregaField() {
    const el = document.getElementById('proposal-cnpj-entrega');
    if (!el) return;

    // Remover listeners anteriores para evitar duplicação
    const newEl = el.cloneNode(true);
    el.parentNode.replaceChild(newEl, el);

    newEl.addEventListener('input', function () {
      ensureCnpjEntregaState();
      window.CLIENT_OPTIONS.proposalCnpjEntrega = this.value || '';
      // Remove classe de erro se houver
      this.style.borderColor = '#e2e6f3';
    });

    newEl.addEventListener('blur', function () {
      if (typeof window.emitAppChange === 'function') {
        window.emitAppChange('review');
      } else {
        document.dispatchEvent(new CustomEvent('app:changed', { detail: { source: 'review' } }));
      }
    });
  }

  // ----------------------------
  // RENDER: ALTERAÇÃO FIELD (CONTROLE DE PROPOSTA)
  // ----------------------------
  function renderAlteracaoField() {
    ensureAlteracaoState();
    const value = window.CLIENT_OPTIONS.proposalAlteracao || '';

    return `
      <div style="margin-top:16px;padding:16px;background:#f9fafb;border-radius:10px;border:1px solid #e5e7eb;">
        <div style="font-size:13px;font-weight:600;margin-bottom:8px;color:#111827;display:flex;align-items:center;gap:6px;">
          <span>📝</span>
          <span>Alteração desta versão</span>
        </div>
        <textarea id="proposal-alteracao"
          style="width:100%;max-width:100%;min-height:80px;max-height:180px;border:1px solid #d1d5db;border-radius:8px;padding:10px 12px;font-size:13px;outline:none;resize:vertical;box-sizing:border-box;font-family:inherit;background:#fff;transition:border-color 0.15s ease,box-shadow 0.15s ease;"
          placeholder="Descreva as alterações desta versão da proposta (ex: Ajuste de valores, Inclusão de novos produtos, Correção de informações fiscais, etc.)"
          onfocus="this.style.borderColor='#1565d8';this.style.boxShadow='0 0 0 3px rgba(21,101,216,0.1)';"
          onblur="this.style.borderColor='#d1d5db';this.style.boxShadow='none';"
        >${esc(value)}</textarea>
        <div style="font-size:11px;color:#6b7280;margin-top:6px;">
          Este texto será usado para criar uma nova versão no controle de proposta. Se deixado em branco, nenhuma versão será criada.
        </div>
      </div>
    `;
  }

  function bindAlteracaoField() {
    const el = document.getElementById('proposal-alteracao');
    if (!el) return;

    // Remover listeners anteriores para evitar duplicação
    const newEl = el.cloneNode(true);
    el.parentNode.replaceChild(newEl, el);

    newEl.addEventListener('input', function () {
      ensureAlteracaoState();
      window.CLIENT_OPTIONS.proposalAlteracao = this.value || '';
      // Não disparar re-render durante digitação para evitar perda de foco
    });

    newEl.addEventListener('blur', function () {
      // Só disparar evento quando sair do campo
      if (typeof window.emitAppChange === 'function') {
        window.emitAppChange('review');
      } else {
        document.dispatchEvent(new CustomEvent('app:changed', { detail: { source: 'review' } }));
      }
    });
  }

  // ----------------------------
  // RENDER: TABLES (PRODUCTS / SERVICES)
  // ----------------------------
  function buildItemsTable(items, title) {
    let totalBRL = 0;
    let totalUSD = 0;

    let rows = '';

    items.forEach(function (it) {
      const r = it.ref || {};
      const qty  = Number(r.QUANTITY || 1);
      const unit = Number(r.SALE || r.PRICE || 0);
      const total = unit * qty;
      const cur = (r.CURRENCY_ID || 'BRL').toUpperCase();

      if (cur === 'USD') totalUSD += total;
      else totalBRL += total;

      // itemType: pra produtos você já seta, pra serviços pode cair no SRV
      const itemType = r.ITEM_TYPE || (it.isService ? 'SRV' : 'HW');

      rows += `
        <tr style="border-bottom:1px solid #eef1f7;">
          <td style="padding:8px;white-space:nowrap;">${esc(r.GROUP || 'Sem grupo')}</td>
          <td style="padding:8px;min-width:260px;">${esc(r.NAME || r.DESCRIPTION || '-')}</td>
          <td style="padding:8px;text-align:center;">
            <span style="padding:2px 8px;border-radius:999px;border:1px solid #dfe3f0;background:#f7f8fc;">
              ${esc(itemType)}
            </span>
          </td>
          <td style="padding:8px;text-align:right;">${qty}</td>
          <td style="padding:8px;text-align:right;white-space:nowrap;">${esc(cur)} ${esc(formatMoney(unit, cur))}</td>
          <td style="padding:8px;text-align:right;white-space:nowrap;">${esc(cur)} ${esc(formatMoney(total, cur))}</td>
        </tr>
      `;
    });

    const table = `
      <div style="margin-top:14px;">
        <div style="font-size:12px;font-weight:700;margin:8px 0;color:#111827;">${esc(title)}</div>
        <div style="border:1px solid #e2e6f3;border-radius:12px;overflow:hidden;background:#fff;">
          <table style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead>
              <tr style="background:#f5f6fb;">
                <th style="padding:8px;text-align:left;">Grupo</th>
                <th style="padding:8px;text-align:left;">Item</th>
                <th style="padding:8px;text-align:center;">Tipo</th>
                <th style="padding:8px;text-align:right;">Qtd</th>
                <th style="padding:8px;text-align:right;">Unit</th>
                <th style="padding:8px;text-align:right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${rows || `<tr><td colspan="6" style="padding:10px;color:#777;">Nenhum item.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    return { table, totalBRL, totalUSD };
  }

  // ----------------------------
  // UPDATE STATIC FIELDS
  // ----------------------------
  function updateStaticFields() {
    // Garante que os dados do cliente estejam atualizados antes de preencher os campos
    if (window.COMPANY_DATA && typeof window.prefillClientOptionsFromCompany === 'function') {
      window.prefillClientOptionsFromCompany(window.COMPANY_DATA);
    }

    // Preenche campos do Negócio
    const deal = window.SELECTED_DEAL || SELECTED_DEAL;
    const dealTxt = deal
      ? ('#' + deal.ID + ' — ' + (deal.TITLE || '-'))
      : '—';
    
    let dealValue = '—';
    if (deal && (deal.OPPORTUNITY || deal.opportunity)) {
      const oppValue = deal.OPPORTUNITY || deal.opportunity || 0;
      const currency = deal.CURRENCY_ID || 'BRL';
      dealValue = formatMoney(oppValue, currency) + ' ' + currency;
    }

    const elDeal = document.getElementById('rev-deal');
    const elDealValue = document.getElementById('rev-deal-value');

    if (elDeal) elDeal.textContent = dealTxt;
    if (elDealValue) elDealValue.textContent = dealValue;

    // Preenche campos estáticos do HTML (Cliente / Fiscal)
    const companyName = getCompanyTitleSafe();
    const cidadeUf = getCidadeUf();
    const isentoTxt = isClientIsento() ? 'Sim' : 'Não';

    const elCliente = document.getElementById('rev-cliente');
    const elCidadeUf = document.getElementById('rev-cidadeuf');
    const elIsencao = document.getElementById('rev-isencao');

    if (elCliente) elCliente.textContent = companyName;
    if (elCidadeUf) elCidadeUf.textContent = cidadeUf;
    if (elIsencao) elIsencao.textContent = isentoTxt;

    // Preenche campos do Fornecedor
    const fornecedor = window.FORNECEDOR_DATA || null;
    const elFornecedorRazao = document.getElementById('rev-fornecedor-razao');
    const elFornecedorCNPJ = document.getElementById('rev-fornecedor-cnpj');
    const elFornecedorCidadeUF = document.getElementById('rev-fornecedor-cidadeuf');
    const elFornecedorIE = document.getElementById('rev-fornecedor-ie');

    if (fornecedor) {
      if (elFornecedorRazao) elFornecedorRazao.textContent = fornecedor.razao_social || '—';
      if (elFornecedorCNPJ) {
        const cnpjFormatado = fornecedor.cnpj ? fornecedor.cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : '—';
        elFornecedorCNPJ.textContent = cnpjFormatado;
      }
      const cidadeUF = [];
      if (fornecedor.municipio) cidadeUF.push(fornecedor.municipio);
      if (fornecedor.uf) cidadeUF.push(fornecedor.uf);
      if (elFornecedorCidadeUF) elFornecedorCidadeUF.textContent = cidadeUF.length > 0 ? cidadeUF.join(' / ') : '—';
      if (elFornecedorIE) elFornecedorIE.textContent = fornecedor.ie || (fornecedor.isento_icms ? 'Isento' : '—');
    } else {
      if (elFornecedorRazao) elFornecedorRazao.textContent = '—';
      if (elFornecedorCNPJ) elFornecedorCNPJ.textContent = '—';
      if (elFornecedorCidadeUF) elFornecedorCidadeUF.textContent = '—';
      if (elFornecedorIE) elFornecedorIE.textContent = '—';
    }
  }

  // ----------------------------
  // MAIN RENDER
  // ----------------------------
  window.renderStep5FinalReview = function renderStep5FinalReview() {
    const container = document.getElementById('final-specs-review');
    if (!container) return;

    const wrapObjective = document.getElementById('proposal-objective-wrap');
    const items = getAllItems();

    // Atualiza campos estáticos do HTML
    updateStaticFields();

    // separa produtos e serviços
    const products = items.filter(x => !x.isService);
    const services = items.filter(x => !!x.isService);

    // objetivo
    if (wrapObjective) {
      wrapObjective.innerHTML = renderObjectiveField();
      bindObjectiveField();
    }

    // forma de pagamento
    const wrapPagamento = document.getElementById('proposal-pagamento-wrap');
    if (wrapPagamento) {
      wrapPagamento.innerHTML = renderPagamentoField();
      bindPagamentoField();
    }

    // prazo de entrega
    const wrapPrazoEntrega = document.getElementById('proposal-prazo-entrega-wrap');
    if (wrapPrazoEntrega) {
      wrapPrazoEntrega.innerHTML = renderPrazoEntregaField();
      bindPrazoEntregaField();
    }

    // alteração (controle de proposta)
    const wrapAlteracao = document.getElementById('proposal-alteracao-wrap');
    if (wrapAlteracao) {
      wrapAlteracao.innerHTML = renderAlteracaoField();
      bindAlteracaoField();
    }

    if (!items.length) {
      container.innerHTML = '<p style="font-size:12px;color:#777;">Nenhum item selecionado.</p>';
      const elBRL = document.getElementById('rev-total-brl');
      const elUSD = document.getElementById('rev-total-usd');
      if (elBRL) elBRL.textContent = '—';
      if (elUSD) elUSD.textContent = '—';
      return;
    }

    // Apenas tabelas de produtos e serviços (sem duplicar campos cliente/fiscal)
    const prodBlock = buildItemsTable(products, 'Produtos');
    const svcBlock  = buildItemsTable(services, 'Serviços');

    const totalBRL = prodBlock.totalBRL + svcBlock.totalBRL;
    const totalUSD = prodBlock.totalUSD + svcBlock.totalUSD;

    let html = `
      <div style="margin-top:6px;">
        ${prodBlock.table}
        ${svcBlock.table}
      </div>
    `;

    container.innerHTML = html;

    // atualiza os campos de totais no HTML
    const elBRL = document.getElementById('rev-total-brl');
    const elUSD = document.getElementById('rev-total-usd');
    if (elBRL) elBRL.textContent = formatMoney(totalBRL, 'BRL');
    if (elUSD) elUSD.textContent = formatMoney(totalUSD, 'USD');
  };

  // Cria alias para manter compatibilidade com código que chama renderFinalSpecsReview
  window.renderFinalSpecsReview = window.renderStep5FinalReview;

  // ----------------------------
  // RENDER: STEP 4 - PRAZOS
  // ----------------------------
  window.renderStep4Prazos = function renderStep4Prazos() {
    const wrapPagamento = document.getElementById('proposal-pagamento-wrap');
    const wrapPrazoEntrega = document.getElementById('proposal-prazo-entrega-wrap');
    const wrapCnpjFaturamento = document.getElementById('proposal-cnpj-faturamento-wrap');
    const wrapCnpjEntrega = document.getElementById('proposal-cnpj-entrega-wrap');

    if (wrapPagamento) {
      wrapPagamento.innerHTML = renderPagamentoField();
      bindPagamentoField();
    }

    if (wrapPrazoEntrega) {
      wrapPrazoEntrega.innerHTML = renderPrazoEntregaField();
      bindPrazoEntregaField();
    }

    if (wrapCnpjFaturamento) {
      wrapCnpjFaturamento.innerHTML = renderCnpjFaturamentoField();
      bindCnpjFaturamentoField();
    }

    if (wrapCnpjEntrega) {
      wrapCnpjEntrega.innerHTML = renderCnpjEntregaField();
      bindCnpjEntregaField();
    }
  };

  // ----------------------------
  // DEBUG: Verificar campos carregados
  // ----------------------------
  window.debugVersoes = function debugVersoes() {
    const deal = window.SELECTED_DEAL || SELECTED_DEAL;
    console.group('🔍 [DEBUG] Verificação de Versões');
    console.log('Deal ID:', deal?.ID);
    console.log('LIST_FIELD_CODES:', window.LIST_FIELD_CODES);
    console.log('VERSION_LIST_FIELD_CODES:', window.VERSION_LIST_FIELD_CODES);
    console.log('VERSION_LIST_ID:', window.VERSION_LIST_ID);
    
    const F = window.VERSION_LIST_FIELD_CODES || window.LIST_FIELD_CODES || {};
    console.log('Campos disponíveis:', Object.keys(F));
    console.log('DEAL_ID:', F['DEAL_ID']);
    console.log('VERSAO:', F['VERSAO']);
    console.log('ALTERACAO:', F['ALTERACAO']);
    
    if (typeof window.debugVersionList === 'function') {
      console.log('Chamando debugVersionList...');
      window.debugVersionList();
    }
    
    console.groupEnd();
  };

  // ----------------------------
  // RENDER: STEP 5 - VERSÃO
  // ----------------------------
  window.renderStep5Versao = async function renderStep5Versao() {
    const versionsContainer = document.getElementById('versions-container');
    const wrapAlteracao = document.getElementById('proposal-alteracao-wrap');

    // Buscar e exibir versões existentes PRIMEIRO
    if (versionsContainer) {
      const deal = window.SELECTED_DEAL || SELECTED_DEAL;
      if (!deal || !deal.ID) {
        versionsContainer.innerHTML = 
          '<div style="padding:16px;background:#f9fafb;border-radius:10px;border:1px solid #e5e7eb;">' +
          '<p style="font-size:13px;color:#6b7280;margin:0;text-align:center;">Selecione um negócio na lista ao lado para ver as versões disponíveis.</p>' +
          '</div>';
        
        // Não renderizar campo de alteração se não houver negócio selecionado
        if (wrapAlteracao) {
          wrapAlteracao.innerHTML = '';
        }
        // Não redirecionar - apenas mostrar mensagem e permitir que o usuário continue
        return;
      }

      versionsContainer.innerHTML = '<p style="font-size:12px;color:#666;">Carregando versões...</p>';

      try {
        // Garantir que os campos da lista de versionamento estejam carregados
        if (typeof loadVersionListFields === 'function') {
          await new Promise((resolve) => {
            loadVersionListFields(() => {
              console.log('[Step 5 Versão] Campos da lista de versionamento carregados');
              resolve();
            });
          });
        }

        // Verificar se os campos foram carregados
        const F = window.LIST_FIELD_CODES || window.VERSION_LIST_FIELD_CODES || {};
        const DEAL_ID_FIELD = F["DEAL_ID"];
        
        console.log('[Step 5 Versão] Campos disponíveis:', F);
        console.log('[Step 5 Versão] DEAL_ID_FIELD:', DEAL_ID_FIELD);
        console.log('[Step 5 Versão] Deal ID:', deal.ID);

        if (!DEAL_ID_FIELD) {
          console.warn('[Step 5 Versão] Campo DEAL_ID não encontrado. Tentando carregar campos novamente...');
          versionsContainer.innerHTML = '<p style="font-size:12px;color:#ff9800;">Carregando campos da lista...</p>';
          
          // Tentar carregar novamente
          if (typeof loadVersionListFields === 'function') {
            await new Promise((resolve) => {
              loadVersionListFields(() => {
                const F2 = window.LIST_FIELD_CODES || window.VERSION_LIST_FIELD_CODES || {};
                console.log('[Step 5 Versão] Campos após recarregar:', F2);
                resolve();
              });
            });
          }
        }

        // Buscar versões usando a função existente
        if (typeof getAllVersionsFromList === 'function') {
          console.log('[Step 5 Versão] Buscando versões para deal ID:', deal.ID);
          const elements = await getAllVersionsFromList(deal.ID);
          console.log('[Step 5 Versão] Elementos encontrados:', elements.length, elements);
          
          if (typeof buildProposalControlRows === 'function') {
            const rows = await buildProposalControlRows(elements);
            console.log('[Step 5 Versão] Linhas processadas:', rows.length, rows);
            
            if (rows.length === 0) {
              versionsContainer.innerHTML = `
                <div style="padding:16px;background:#f9fafb;border-radius:10px;border:1px solid #e5e7eb;">
                  <p style="font-size:13px;color:#6b7280;margin:0;">Nenhuma versão encontrada para este negócio.</p>
                  <p style="font-size:11px;color:#9ca3af;margin-top:6px;margin-bottom:0;">Esta será a primeira versão da proposta. Você pode continuar preenchendo os dados do zero.</p>
                </div>
              `;
              
              // Renderizar campo de alteração apenas se não houver versões
              if (wrapAlteracao) {
                wrapAlteracao.innerHTML = renderAlteracaoField();
                bindAlteracaoField();
              }
            } else {
              // Buscar QUOTE_ID de cada versão para permitir carregamento
              const F = window.VERSION_LIST_FIELD_CODES || window.LIST_FIELD_CODES || {};
              const QUOTE_ID_FIELD = F["QUOTE"] || F["QUOTE_ID"];
              
              console.log('[Step 5 Versão] Campos disponíveis:', Object.keys(F));
              console.log('[Step 5 Versão] QUOTE_ID_FIELD:', QUOTE_ID_FIELD);
              console.log('[Step 5 Versão] Elementos brutos:', elements);
              
              // Log detalhado do primeiro elemento para debug
              if (elements.length > 0) {
                const firstEl = elements[0];
                console.log('[Step 5 Versão] Primeiro elemento completo:', firstEl);
                console.log('[Step 5 Versão] Todas as chaves do primeiro elemento:', Object.keys(firstEl));
                if (QUOTE_ID_FIELD) {
                  const rawValue = firstEl[QUOTE_ID_FIELD];
                  console.log('[Step 5 Versão] Valor de QUOTE_ID_FIELD no primeiro elemento:', rawValue);
                  console.log('[Step 5 Versão] Tipo do valor:', typeof rawValue);
                  if (typeof rawValue === 'object' && rawValue !== null) {
                    console.log('[Step 5 Versão] Chaves do objeto QUOTE_ID:', Object.keys(rawValue));
                    console.log('[Step 5 Versão] Estrutura completa do objeto QUOTE_ID:', JSON.stringify(rawValue, null, 2));
                    console.log('[Step 5 Versão] Valor extraído:', extractValue(rawValue));
                    
                    // Tentar extrair manualmente para debug
                    if (rawValue.VALUE !== undefined) {
                      console.log('[Step 5 Versão] rawValue.VALUE:', rawValue.VALUE, '(tipo:', typeof rawValue.VALUE, ')');
                    }
                    if (rawValue.value !== undefined) {
                      console.log('[Step 5 Versão] rawValue.value:', rawValue.value, '(tipo:', typeof rawValue.value, ')');
                    }
                    if (rawValue.ID !== undefined) {
                      console.log('[Step 5 Versão] rawValue.ID:', rawValue.ID, '(tipo:', typeof rawValue.ID, ')');
                    }
                    if (rawValue.id !== undefined) {
                      console.log('[Step 5 Versão] rawValue.id:', rawValue.id, '(tipo:', typeof rawValue.id, ')');
                    }
                  }
                }
              }
              
              // Criar mapa de versão para elemento para garantir correspondência correta
              const versionToElementMap = {};
              elements.forEach(element => {
                const versaoValue = extractValue(element[F["VERSAO"]] || element.VERSAO || '');
                const versaoNum = parseInt(versaoValue, 10);
                if (versaoNum) {
                  versionToElementMap[versaoNum] = element;
                }
              });
              
              let tableRows = '';
              rows.forEach((row) => {
                // Buscar quoteId do elemento correspondente pela versão
                const versaoNum = parseInt(row.VERSAO || '0', 10);
                const element = versionToElementMap[versaoNum];
                
                let quoteIdValue = '';
                if (element) {
                  console.log('[Step 5 Versão] Buscando QUOTE_ID para versão', row.VERSAO);
                  console.log('[Step 5 Versão] QUOTE_ID_FIELD mapeado:', QUOTE_ID_FIELD);
                  console.log('[Step 5 Versão] Valor bruto de QUOTE_ID_FIELD:', element[QUOTE_ID_FIELD]);
                  
                  // Tentar múltiplas formas de buscar QUOTE_ID
                  // 1. Campo mapeado
                  if (QUOTE_ID_FIELD && element[QUOTE_ID_FIELD] !== undefined && element[QUOTE_ID_FIELD] !== null) {
                    const rawQuoteId = element[QUOTE_ID_FIELD];
                    console.log('[Step 5 Versão] Valor bruto do QUOTE_ID:', rawQuoteId);
                    console.log('[Step 5 Versão] Tipo do valor bruto:', typeof rawQuoteId);
                    if (typeof rawQuoteId === 'object' && rawQuoteId !== null) {
                      console.log('[Step 5 Versão] Estrutura do objeto QUOTE_ID:', JSON.stringify(rawQuoteId, null, 2));
                    }
                    quoteIdValue = extractValue(rawQuoteId);
                    console.log('[Step 5 Versão] QUOTE_ID extraído do campo mapeado:', quoteIdValue, '(tipo:', typeof quoteIdValue, ')');
                  }
                  
                  // 2. Tentar por nomes comuns (incluindo PROPERTY_295 diretamente)
                  if (!quoteIdValue || quoteIdValue === '' || quoteIdValue === '0') {
                    const possibleFields = ['QUOTE_ID', 'QUOTE', 'QUOTE_ID_VALUE', 'PROPOSTA_ID', 'PROPERTY_295'];
                    for (const fieldName of possibleFields) {
                      if (element[fieldName] !== undefined && element[fieldName] !== null) {
                        const value = extractValue(element[fieldName]);
                        if (value && value !== '' && value !== '0') {
                          quoteIdValue = value;
                          console.log('[Step 5 Versão] QUOTE_ID encontrado no campo:', fieldName, '=', quoteIdValue);
                          break;
                        }
                      }
                    }
                  }
                  
                  // 3. Tentar buscar em todos os campos que contenham "QUOTE" ou "295" no nome
                  if (!quoteIdValue || quoteIdValue === '' || quoteIdValue === '0') {
                    for (const key of Object.keys(element)) {
                      const upperKey = key.toUpperCase();
                      if ((upperKey.includes('QUOTE') || upperKey.includes('295') || upperKey.includes('PROPOSTA')) 
                          && element[key] !== undefined && element[key] !== null) {
                        const value = extractValue(element[key]);
                        if (value && value !== '' && value !== '0') {
                          quoteIdValue = value;
                          console.log('[Step 5 Versão] QUOTE_ID encontrado no campo:', key, '=', quoteIdValue);
                          break;
                        }
                      }
                    }
                  }
                  
                  // 4. Tentar buscar em todos os campos PROPERTY_* que possam ser o QUOTE_ID
                  if (!quoteIdValue || quoteIdValue === '' || quoteIdValue === '0') {
                    for (const key of Object.keys(element)) {
                      if (key.startsWith('PROPERTY_') && element[key] !== undefined && element[key] !== null) {
                        const value = extractValue(element[key]);
                        const numValue = Number(value);
                        // Se for um número maior que 0, pode ser um QUOTE_ID
                        if (!isNaN(numValue) && numValue > 0 && numValue < 1000000) {
                          // Verificar se não é outro campo conhecido
                          const VERSAO_FIELD = F["VERSAO"];
                          const DEAL_ID_FIELD = F["DEAL_ID"];
                          if (key !== VERSAO_FIELD && key !== DEAL_ID_FIELD) {
                            quoteIdValue = String(numValue);
                            console.log('[Step 5 Versão] QUOTE_ID possível encontrado no campo:', key, '=', quoteIdValue);
                            break;
                          }
                        }
                      }
                    }
                  }
                  
                  console.log('[Step 5 Versão] Versão', row.VERSAO, '- QUOTE_ID final:', quoteIdValue, '- QUOTE_ID_FIELD:', QUOTE_ID_FIELD);
                  console.log('[Step 5 Versão] Todos os campos do elemento:', Object.keys(element));
                  console.log('[Step 5 Versão] Valores de todos os campos PROPERTY_*:', 
                    Object.keys(element)
                      .filter(k => k.startsWith('PROPERTY_'))
                      .reduce((acc, k) => { acc[k] = element[k]; return acc; }, {})
                  );
                }
                
                // Se não tiver QUOTE_ID, ainda permite clicar mas mostra aviso
                const hasQuoteId = quoteIdValue && quoteIdValue !== '0' && quoteIdValue !== '';
                const rowClass = hasQuoteId ? 'version-row' : 'version-row-no-data';
                const rowStyle = hasQuoteId 
                  ? 'border-bottom:1px solid #eef1f7;cursor:pointer;transition:background-color 0.2s;'
                  : 'border-bottom:1px solid #eef1f7;cursor:pointer;transition:background-color 0.2s;opacity:0.7;';
                
                tableRows += `
                  <tr class="${rowClass}" data-quote-id="${quoteIdValue || ''}" data-version="${esc(row.VERSAO || '')}" style="${rowStyle}" 
                      onmouseover="this.style.backgroundColor='#f0f7ff';" 
                      onmouseout="this.style.backgroundColor='';">
                    <td style="padding:8px;text-align:center;font-weight:600;color:#1565d8;">${esc(row.VERSAO || '—')}</td>
                    <td style="padding:8px;text-align:center;">${esc(row.DATA || '—')}</td>
                    <td style="padding:8px;">${esc(row.AUTOR || '—')}</td>
                    <td style="padding:8px;">${esc(row.ALTERACAO || '—')}${!hasQuoteId ? ' <span style="color:#999;font-size:10px;">(sem dados para carregar)</span>' : ''}</td>
                  </tr>
                `;
              });

              versionsContainer.innerHTML = `
                <div style="margin-bottom:16px;">
                  <p style="font-size:13px;color:#6b7280;margin-bottom:12px;">Clique em uma versão abaixo para carregar os dados ou continue sem selecionar para começar do zero:</p>
                </div>
                <div style="border:1px solid #e2e6f3;border-radius:12px;overflow:hidden;background:#fff;">
                  <table style="width:100%;border-collapse:collapse;font-size:12px;">
                    <thead>
                      <tr style="background:#f5f6fb;">
                        <th style="padding:8px;text-align:center;border-bottom:1px solid #e2e6f3;">Versão</th>
                        <th style="padding:8px;text-align:center;border-bottom:1px solid #e2e6f3;">Data</th>
                        <th style="padding:8px;text-align:left;border-bottom:1px solid #e2e6f3;">Autor</th>
                        <th style="padding:8px;text-align:left;border-bottom:1px solid #e2e6f3;">Alteração</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${tableRows}
                    </tbody>
                  </table>
                </div>
              `;
              
              // Adicionar event listeners para as linhas de versão
              setTimeout(() => {
                const versionRows = versionsContainer.querySelectorAll('.version-row, .version-row-no-data');
                versionRows.forEach(row => {
                  row.addEventListener('click', function() {
                    const quoteId = this.getAttribute('data-quote-id');
                    const version = this.getAttribute('data-version');
                    const deal = window.SELECTED_DEAL || SELECTED_DEAL;
                    
                    // Destacar linha selecionada
                    versionRows.forEach(r => {
                      r.style.backgroundColor = '';
                      r.style.borderLeft = '';
                    });
                    this.style.backgroundColor = '#e3f2fd';
                    this.style.borderLeft = '3px solid #1565d8';
                    
                    // Verificar se tem QUOTE_ID válido
                    const hasValidQuoteId = quoteId && quoteId !== '' && quoteId !== '0' && !isNaN(Number(quoteId));
                    
                    if (hasValidQuoteId && deal && deal.ID) {
                      console.log('[Step 5 Versão] Carregando versão', version, 'com QUOTE_ID:', quoteId);
                      
                      // Carregar dados da versão
                      if (typeof window.loadVersionData === 'function') {
                        window.loadVersionData(deal.ID, Number(quoteId));
                      } else if (typeof loadVersionData === 'function') {
                        loadVersionData(deal.ID, Number(quoteId));
                      } else {
                        console.warn('[Step 5 Versão] Função loadVersionData não encontrada');
                      }
                    } else {
                      console.log('[Step 5 Versão] Versão', version, 'não tem QUOTE_ID válido. Continuando do zero.');
                      // Não mostrar alerta, apenas continuar normalmente
                      // O usuário pode continuar preenchendo do zero
                    }
                  });
                });
              }, 100);
              
              // Renderizar campo de alteração
              if (wrapAlteracao) {
                wrapAlteracao.innerHTML = renderAlteracaoField();
                bindAlteracaoField();
              }
            }
          } else {
            versionsContainer.innerHTML = '<p style="font-size:12px;color:#c62828;">Erro: função buildProposalControlRows não encontrada.</p>';
          }
        } else {
          versionsContainer.innerHTML = '<p style="font-size:12px;color:#c62828;">Erro: função getAllVersionsFromList não encontrada.</p>';
        }
      } catch (error) {
        console.error('[Step 5 Versão] Erro ao carregar versões:', error);
        versionsContainer.innerHTML = `
          <div style="padding:16px;background:#fee;border-radius:10px;border:1px solid #fcc;">
            <p style="font-size:13px;color:#c62828;margin:0;font-weight:600;">Erro ao carregar versões</p>
            <p style="font-size:11px;color:#c62828;margin-top:6px;margin-bottom:0;">${esc(String(error))}</p>
            <p style="font-size:11px;color:#666;margin-top:8px;margin-bottom:0;">Verifique o console para mais detalhes.</p>
          </div>
        `;
      }
    }
  };

  // ----------------------------
  // RENDER: STEP 6 - PROPOSTA
  // ----------------------------
  // Renderizar objetivo no Step 1 (Negócio)
  window.renderStep1Objetivo = function renderStep1Objetivo() {
    const wrapObjective = document.getElementById('proposal-objective-wrap-step1');
    if (!wrapObjective) return;
    
    wrapObjective.innerHTML = renderObjectiveField();
    bindObjectiveField();
  };
  
  window.renderStep6Proposta = function renderStep6Proposta() {
    const container = document.getElementById('final-specs-review');
    // Objetivo agora está no Step 1, não renderiza mais aqui
    const items = getAllItems();

    // Atualiza campos estáticos do HTML
    updateStaticFields();

    // Atualiza campos de prazos (somente visualização)
    const CO = window.CLIENT_OPTIONS || {};
    const elPagamento = document.getElementById('rev-pagamento');
    const elPrazoEntrega = document.getElementById('rev-prazo-entrega');
    const elCnpjFaturamento = document.getElementById('rev-cnpj-faturamento');
    const elCnpjEntrega = document.getElementById('rev-cnpj-entrega');
    
    if (elPagamento) {
      elPagamento.textContent = CO.proposalPagamento || '—';
    }
    if (elPrazoEntrega) {
      const prazo = CO.proposalPrazoEntrega;
      if (prazo !== undefined && prazo !== null && prazo !== '') {
        elPrazoEntrega.textContent = `${prazo} dia${Number(prazo) !== 1 ? 's' : ''}`;
      } else {
        elPrazoEntrega.textContent = '—';
      }
    }
    if (elCnpjFaturamento) {
      elCnpjFaturamento.textContent = CO.proposalCnpjFaturamento || '—';
    }
    if (elCnpjEntrega) {
      elCnpjEntrega.textContent = CO.proposalCnpjEntrega || '—';
    }

    // separa produtos e serviços
    const products = items.filter(x => !x.isService);
    const services = items.filter(x => !!x.isService);

    // objetivo agora está no Step 1, não renderiza mais aqui

    if (!items.length) {
      if (container) {
        container.innerHTML = '<p style="font-size:12px;color:#777;">Nenhum item selecionado.</p>';
      }
      const elBRL = document.getElementById('rev-total-brl');
      const elUSD = document.getElementById('rev-total-usd');
      if (elBRL) elBRL.textContent = '—';
      if (elUSD) elUSD.textContent = '—';
      return;
    }

    // Apenas tabelas de produtos e serviços
    if (container) {
      const prodBlock = buildItemsTable(products, 'Produtos');
      const svcBlock  = buildItemsTable(services, 'Serviços');

      const totalBRL = prodBlock.totalBRL + svcBlock.totalBRL;
      const totalUSD = prodBlock.totalUSD + svcBlock.totalUSD;

      let html = `
        <div style="margin-top:6px;">
          ${prodBlock.table}
          ${svcBlock.table}
        </div>
      `;

      container.innerHTML = html;

      // atualiza os campos de totais no HTML
      const elBRL = document.getElementById('rev-total-brl');
      const elUSD = document.getElementById('rev-total-usd');
      if (elBRL) elBRL.textContent = formatMoney(totalBRL, 'BRL');
      if (elUSD) elUSD.textContent = formatMoney(totalUSD, 'USD');
    }
  };

  // ----------------------------
  // AUTO RE-RENDER
  // ----------------------------
  document.addEventListener('app:changed', function (e) {
    const src = e?.detail?.source;
    // Não re-renderizar se o evento vier de 'review' durante digitação (evita perda de foco)
    // Só re-renderizar se vier de outras fontes ou se for explicitamente solicitado
    if (src === 'products' || src === 'services' || src === 'client' || src === 'deal') {
      if (typeof window.renderStep6Proposta === 'function') {
        window.renderStep6Proposta();
      } else if (typeof window.renderStep5FinalReview === 'function') {
      window.renderStep5FinalReview();
      }
    }
    // Se for 'review', só re-renderizar se não houver campos em foco
    if (src === 'review') {
      const activeEl = document.activeElement;
      const isInputFocused = activeEl && (
        activeEl.id === 'proposal-objective' ||
        activeEl.id === 'proposal-pagamento' ||
        activeEl.id === 'proposal-prazo-entrega' ||
        activeEl.id === 'proposal-alteracao'
      );
      if (!isInputFocused) {
        if (typeof window.renderStep6Proposta === 'function') {
          window.renderStep6Proposta();
        } else if (typeof window.renderStep5FinalReview === 'function') {
        window.renderStep5FinalReview();
        }
      }
    }
  });

})();
