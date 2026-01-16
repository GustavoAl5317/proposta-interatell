// js/services.js
(function () {
  // =========================
  // SAFE GLOBALS / DEFAULTS
  // =========================
  window.AppState = window.AppState || {};
  window.ALL_SERVICES = window.ALL_SERVICES || [];
  window.SELECTED_SERVICES_CATALOG = window.SELECTED_SERVICES_CATALOG || {};
  window.MANUAL_SERVICES = window.MANUAL_SERVICES || [];

  window.SERVICE_NEXT_START = window.SERVICE_NEXT_START || 0;
  window.SERVICE_SEARCH_TEXT = window.SERVICE_SEARCH_TEXT || '';

  // Usar as mesmas constantes de products.js (ou definir aqui se não estiverem globais)
  const DEFAULT_FACTOR_SVC = (typeof window.DEFAULT_FACTOR !== 'undefined') ? window.DEFAULT_FACTOR : 1.3;
  const MIN_FACTOR_SVC = (typeof window.MIN_FACTOR !== 'undefined') ? window.MIN_FACTOR : 1.3;

  // =========================
  // HELPERS
  // =========================
  /**
   * Helper robusto para verificar se um valor do Bitrix24 indica serviço.
   * Usa o helper global se disponível, senão implementa localmente.
   * @param {*} v - Valor do campo IS_SERVICE do Bitrix24
   * @returns {boolean} - true se for serviço, false caso contrário
   */
  function isTruthyServiceFlag(v) {
    // Usar helper global se disponível (do products.js)
    if (typeof window.isTruthyServiceFlag === 'function') {
      return window.isTruthyServiceFlag(v);
    }
    
    // Implementação local (fallback)
    if (v === null || v === undefined) return false;
    if (v === true) return true;
    
    if (typeof v === 'string' || typeof v === 'number') {
      const s = String(v).trim().toUpperCase();
      return s === 'Y' || s === 'TRUE' || s === '1';
    }
    
    if (Array.isArray(v)) {
      if (!v.length) return false;
      return isTruthyServiceFlag(v[0]);
    }
    
    if (typeof v === 'object') {
      if ('VALUE' in v) return isTruthyServiceFlag(v.VALUE);
      if ('value' in v) return isTruthyServiceFlag(v.value);
      return false;
    }
    
    return false;
  }
  
  // Manter isTrueBx para compatibilidade (mas usar isTruthyServiceFlag quando possível)
  function isTrueBx(v) {
    return isTruthyServiceFlag(v);
  }

  function getServiceEbRate() {
    if (typeof window.getEbRateByClient === 'function') {
      return window.getEbRateByClient();
    }
    const isIsento = !!(typeof window.CLIENT_OPTIONS === 'object' && window.CLIENT_OPTIONS && window.CLIENT_OPTIONS.isentoICMS);
    return isIsento ? 0.6 : 0.565;
  }

  function unwrapBxValueSvc(v) {
    // Usar função global se disponível (do products.js)
    if (typeof window.unwrapBxValue === 'function') return window.unwrapBxValue(v);

    // Implementação local (fallback) - mesma lógica do products.js
    if (v === null || v === undefined) return '';
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v);

    if (Array.isArray(v)) {
      if (!v.length) return '';
      const first = v[0];
      if (first && typeof first === 'object') {
        // Prioridade: value (para ENUMs com {valueId, value})
        if ('value' in first) return String(first.value ?? '');
        if ('VALUE' in first) return String(first.VALUE ?? '');
        if ('valueId' in first) return String(first.valueId ?? '');
        if ('VALUE_ID' in first) return String(first.VALUE_ID ?? '');
        if ('NAME' in first) return String(first.NAME ?? '');
        if ('name' in first) return String(first.name ?? '');
      }
      return String(first ?? '');
    }

    if (typeof v === 'object') {
      // Prioridade: value (para ENUMs com {valueId, value})
      if ('value' in v) return String(v.value ?? '');
      if ('VALUE' in v) return String(v.VALUE ?? '');
      if ('valueId' in v) return String(v.valueId ?? '');
      if ('VALUE_ID' in v) return String(v.VALUE_ID ?? '');
      if ('NAME' in v) return String(v.NAME ?? '');
      if ('name' in v) return String(v.name ?? '');
    }
    return String(v);
  }

  function normalizeNumberSvc(v) {
    if (typeof window.normalizeNumber === 'function') return window.normalizeNumber(v);

    if (v === null || v === undefined) return 0;
    let s = String(v).trim();
    if (!s) return 0;
    s = s.replace(/[^\d.,-]/g, '');
    const lastComma = s.lastIndexOf(',');
    const lastDot = s.lastIndexOf('.');
    let decSep = null;
    if (lastComma > -1 && lastDot > -1) decSep = lastComma > lastDot ? ',' : '.';
    else if (lastComma > -1) decSep = ',';
    else if (lastDot > -1) decSep = '.';

    if (decSep) {
      const thouSep = decSep === ',' ? '.' : ',';
      s = s.replace(new RegExp('\\' + thouSep, 'g'), '');
      if (decSep === ',') s = s.replace(/,/g, '.');
    }
    const num = parseFloat(s);
    return isNaN(num) ? 0 : num;
  }

  function formatByCurrencySvc(value, currencyId) {
    if (typeof window.formatByCurrency === 'function') return window.formatByCurrency(value, currencyId);

    const num = Number(value);
    const curr = (currencyId || 'BRL').toUpperCase();
    if (isNaN(num)) return curr === 'USD' ? '0.00' : '0,00';

    if (curr === 'USD') return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return num.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function calcLucroEMargemSvc(cost, sale, ebRate) {
    if (typeof window.calcLucroEMargem_fromCostSale === 'function') {
      return window.calcLucroEMargem_fromCostSale(cost, sale, ebRate);
    }
    const costVal = Number(cost) || 0;
    const saleVal = Number(sale) || 0;
    const rate = (typeof ebRate === 'number' ? ebRate : 0.565);
    if (costVal <= 0 || saleVal <= 0) return { lucro: 0, empresaBruta: 0, empresaLiquida: 0, margemPercent: 0 };

    const lucro = saleVal - costVal;
    const empresaBruta = lucro * rate;
    const empresaLiquida = lucro - empresaBruta;
    const margemPercent = (empresaLiquida / saleVal) * 100;
    return { lucro, empresaBruta, empresaLiquida, margemPercent };
  }

  function getCommissionRateByMarginSvc(m) {
    if (typeof window.getCommissionRateByMargin === 'function') return window.getCommissionRateByMargin(m);

    const margem = Number(m) || 0;
    if (margem >= 10 && margem <= 12.99) return 0.7;
    if (margem >= 13 && margem <= 13.99) return 1.5;
    if (margem >= 14 && margem <= 14.99) return 2.1;
    if (margem >= 15 && margem <= 16.99) return 2.4;
    if (margem >= 17) return 2.7;
    return 0;
  }

  function calcCommissionSvc(margemPercent, saleVal) {
    if (typeof window.calcCommission_fromMarginSale === 'function') {
      return window.calcCommission_fromMarginSale(margemPercent, saleVal);
    }
    const ratePercent = getCommissionRateByMarginSvc(margemPercent);
    const sale = Number(saleVal) || 0;
    const commissionValue = sale * (ratePercent / 100);
    return { ratePercent, commissionValue };
  }

  function escapeHtmlSvc(str) {
    if (typeof window.escapeHtml === 'function') return window.escapeHtml(str);

    const s = String(str ?? '');
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function buildGroupOptionsFallback(selected) {
    const groups = (window.PRODUCT_GROUPS && Array.isArray(window.PRODUCT_GROUPS) && window.PRODUCT_GROUPS.length)
      ? window.PRODUCT_GROUPS
      : ['Sem grupo'];
    return groups.map(g => `<option value="${escapeHtmlSvc(g)}" ${g === selected ? 'selected' : ''}>${escapeHtmlSvc(g)}</option>`).join('');
  }

  function buildGroupOptionsSafe(selected) {
    if (typeof window.buildGroupOptions === 'function') return window.buildGroupOptions(selected);
    return buildGroupOptionsFallback(selected);
  }

  // =========================
  // LOAD SERVICES (CATALOG)
  // =========================
  function loadServices(reset = true) {
    const container = document.getElementById('service-catalog-container');
    if (!container) {
      console.error('Container service-catalog-container não encontrado');
      return;
    }

    const F = window.PRODUCT_CUSTOM_FIELDS || {};
    
    // ✅ Usar PARTNUMBER_TYPE (ENUM) ao invés de IS_SERVICE
    const SERVICE_ENUM_ID = 205; // ID do ENUM "Serviço"
    const SERVICE_TYPE_PROP = F.PARTNUMBER_TYPE || 'PROPERTY_173'; // Tipo de Partnumber
    
    if (!F.PARTNUMBER_TYPE) {
      container.innerHTML = '<div class="alert">Campo PARTNUMBER_TYPE não configurado em PRODUCT_CUSTOM_FIELDS.</div>';
      console.warn('PRODUCT_CUSTOM_FIELDS.PARTNUMBER_TYPE não definido. Configure em config.js');
      return;
    }

    if (reset) container.innerHTML = 'Carregando serviços do catálogo...';
    const start = reset ? 0 : (window.SERVICE_NEXT_START || 0);

    // ✅ DUPLA SEGURANÇA: Backend filter - incluir apenas serviços (ENUM = 205)
    const filter = { ACTIVE: 'Y' };
    
    // Buscar texto de busca de múltiplas fontes
    const searchText = (window.SERVICE_SEARCH_TEXT || SERVICE_SEARCH_TEXT || '').trim();
    
    // Só carregar se houver texto de busca (igual a produtos)
    if (!searchText) {
      container.innerHTML = '<div class="hint">Digite um termo de busca para carregar serviços.</div>';
      return;
    }
    
    filter['%NAME'] = searchText;
    
    // Log do field code para debug
    console.log('[loadServices] PARTNUMBER_TYPE field code:', SERVICE_TYPE_PROP);
    console.log('[loadServices] Filtrando por ENUM ID:', SERVICE_ENUM_ID);
    
    // ✅ Backend filter: PARTNUMBER_TYPE deve ser 205 (Serviço)
    // Usar filtro de igualdade estrita
    filter['=' + SERVICE_TYPE_PROP] = SERVICE_ENUM_ID;

    const select = ['ID', 'NAME', 'PRICE', 'CURRENCY_ID', SERVICE_TYPE_PROP];
    if (F.SALE) select.push(F.SALE);
    if (F.COST) select.push(F.COST);

    BX24.callMethod('crm.product.list', {
      filter,
      order: { NAME: 'ASC' },
      select,
      start
    }, function (res) {
      if (res.error()) {
        // fallback: tenta com filtro direto se o filtro de igualdade não funcionar
        console.warn('Filtro com =PARTNUMBER_TYPE falhou ou retornou erro. Tentando com filtro direto...', res.error());

        // Garantir que o filtro de busca ainda está presente
        if (searchText) {
          filter['%NAME'] = searchText;
        }
        // Remover o filtro anterior e tentar com filtro direto
        delete filter['=' + SERVICE_TYPE_PROP];
        filter[SERVICE_TYPE_PROP] = SERVICE_ENUM_ID;
        BX24.callMethod('crm.product.list', {
          filter,
          order: { NAME: 'ASC' },
          select,
          start
        }, function (res2) {
          if (res2.error()) {
            container.innerHTML = '<div class="alert">Erro ao carregar serviços: ' + res2.error() + '</div>';
            return;
          }
          const batch2 = res2.data() || [];
          
          // Log de exemplo para debug (fallback)
          if (batch2.length > 0) {
            const exampleItem = batch2[0];
            const logData = {
              ID: exampleItem.ID,
              NAME: exampleItem.NAME
            };
            
            if (SERVICE_TYPE_PROP && exampleItem[SERVICE_TYPE_PROP] !== undefined) {
              const rawPartType = exampleItem[SERVICE_TYPE_PROP];
              logData['PARTNUMBER_TYPE (raw)'] = rawPartType;
              logData['PARTNUMBER_TYPE (type)'] = typeof rawPartType;
              logData['PARTNUMBER_TYPE (unwrapped)'] = unwrapBxValueSvc(rawPartType);
            }
            
            console.log('[loadServices] Exemplo de item recebido (fallback):', logData);
          }
          
          if (reset) window.ALL_SERVICES = batch2;
          else window.ALL_SERVICES = window.ALL_SERVICES.concat(batch2);

          renderServiceCatalog(window.ALL_SERVICES);

          if (res2.more()) window.SERVICE_NEXT_START = res2.next();
          else window.SERVICE_NEXT_START = 0;
        });

        return;
      }

      const batch = res.data() || [];
      
      // Log de exemplo para debug
      if (batch.length > 0) {
        const exampleItem = batch[0];
        const logData = {
          ID: exampleItem.ID,
          NAME: exampleItem.NAME
        };
        
        if (SERVICE_TYPE_PROP && exampleItem[SERVICE_TYPE_PROP] !== undefined) {
          const rawPartType = exampleItem[SERVICE_TYPE_PROP];
          logData['PARTNUMBER_TYPE (raw)'] = rawPartType;
          logData['PARTNUMBER_TYPE (type)'] = typeof rawPartType;
          logData['PARTNUMBER_TYPE (unwrapped)'] = unwrapBxValueSvc(rawPartType);
        }
        
        console.log('[loadServices] Exemplo de item recebido:', logData);
      }
      
      if (reset) window.ALL_SERVICES = batch;
      else window.ALL_SERVICES = window.ALL_SERVICES.concat(batch);

      renderServiceCatalog(window.ALL_SERVICES);

      if (res.more()) window.SERVICE_NEXT_START = res.next();
      else window.SERVICE_NEXT_START = 0;
    });
  }

  // =========================
  // RENDER CATALOG
  // =========================
  function renderServiceCatalog(items) {
    const container = document.getElementById('service-catalog-container');
    if (!container) {
      console.error('Container service-catalog-container não encontrado');
      return;
    }

    const S = window.AppState || {};
    const F = window.PRODUCT_CUSTOM_FIELDS || {};
    const SERVICE_TYPE_PROP = F.PARTNUMBER_TYPE || 'PROPERTY_173';
    const SERVICE_ENUM_ID = 205; // ID do ENUM "Serviço"
    
    if (!F.PARTNUMBER_TYPE) {
      container.innerHTML = '<div class="alert">Campo PARTNUMBER_TYPE não configurado.</div>';
      return;
    }

    // ✅ DUPLA SEGURANÇA: Frontend filter - garantir que apenas serviços sejam renderizados
    // Verificar se PARTNUMBER_TYPE (ENUM) = 205
    const onlyServices = (items || []).filter(function (s) {
      if (!SERVICE_TYPE_PROP || s[SERVICE_TYPE_PROP] === undefined) {
        // Se não houver campo PARTNUMBER_TYPE, rejeitar tudo (segurança)
        return false;
      }
      
      // Extrair valor do ENUM
      const rawValue = unwrapBxValueSvc(s[SERVICE_TYPE_PROP]);
      const enumId = Number(rawValue);
      
      // Aceitar apenas se ENUM ID = 205 (Serviço)
      if (!isNaN(enumId) && enumId === SERVICE_ENUM_ID) {
        return true;
      }
      
      // Fallback: verificar se mapeia para SRV
      if (typeof window.mapPartnumberTypeToItemType === 'function') {
        const mappedType = window.mapPartnumberTypeToItemType(rawValue);
        if (mappedType === 'SRV') {
          return true;
        }
      }
      
      return false;
    });
    
    // Log para debug
    if (items && items.length > 0) {
      console.log('[renderServiceCatalog] Filtro aplicado:', {
        'Total recebido': items.length,
        'Serviços após filtro': onlyServices.length,
        'PARTNUMBER_TYPE field code': SERVICE_TYPE_PROP,
        'SERVICE_ENUM_ID': SERVICE_ENUM_ID
      });
    }

    if (!onlyServices.length) {
      container.innerHTML = '<div class="hint">Nenhum serviço encontrado no catálogo (use as linhas manuais abaixo).</div>';
      return;
    }

    let html = ''
      + '<div class="product-table-wrapper">'
      + '<table class="product-table service-table">'
      + '<thead>'
      + '<tr>'
      + '<th class="col-toggle"></th>'
      + '<th class="col-checkbox"></th>'
      + '<th class="col-grupo">Grupo</th>'
      + '<th class="col-desc">Serviço</th>'
      + '<th class="col-qtd">Qtd</th>'
      + '<th class="col-moeda">Moeda</th>'
      + '<th class="col-custo">Custo</th>'
      + '<th class="col-fator">Fator</th>'
      + '<th class="col-sale">Venda</th>'
      + '<th class="col-margem">Margem (%)</th>'
      + '<th class="col-comissao">Comissão</th>'
      + '</tr>'
      + '</thead>'
      + '<tbody>';

    onlyServices.forEach(function (s) {
      const custoRaw = F.COST ? s[F.COST] : 0;
      const custo = normalizeNumberSvc(unwrapBxValueSvc(custoRaw));

      const currBase = (s.CURRENCY_ID || 'BRL').toUpperCase();

      const globalSel = window.SELECTED_SERVICES_CATALOG || {};
      const selected = (S.SELECTED_SERVICES_CATALOG || {})[s.ID] || globalSel[s.ID];

      const currVal = selected ? (selected.CURRENCY_ID || currBase) : currBase;
      const fatorBase = selected ? normalizeNumberSvc(selected.FACTOR) : DEFAULT_FACTOR_SVC;
      const fator = (fatorBase > 0 ? fatorBase : DEFAULT_FACTOR_SVC);

      const venda = custo * fator;

      const ebRate = getServiceEbRate();
      const calc = calcLucroEMargemSvc(custo, venda, ebRate);
      const marginUsada = calc.margemPercent;

      const com = calcCommissionSvc(marginUsada, venda);
      const ratePercent = com.ratePercent;
      const commissionValue = com.commissionValue;

      const qty = selected ? normalizeNumberSvc(selected.QUANTITY) : 1;
      const groupVal = selected ? (selected.GROUP || 'Sem grupo') : 'Sem grupo';

      const desc = s.NAME || '';
      const itemType = 'SRV';
      const rowClass = selected ? 'product-row is-selected' : 'product-row';

      html += ''
        + '<tr class="' + rowClass + '" data-svc-row="' + s.ID + '">'
        + '<td class="col-toggle"><button type="button" class="row-toggle" data-svc-toggle-row="' + s.ID + '" aria-expanded="false">+</button></td>'
        + '<td class="col-checkbox"><input type="checkbox" data-svc-id="' + s.ID + '" ' + (selected ? 'checked' : '') + '></td>'
        + '<td class="col-grupo"><select class="prod-select" data-svc-group-for="' + s.ID + '">' + buildGroupOptionsSafe(groupVal) + '</select></td>'
        + '<td class="col-desc"><div class="prod-title"><span>' + escapeHtmlSvc(desc) + '</span><span class="prod-pill">' + itemType + '</span></div></td>'
        + '<td class="col-qtd"><input class="prod-input" type="number" min="1" value="' + qty + '" data-svc-qty-for="' + s.ID + '"></td>'
        + '<td class="col-moeda">'
        + '<select class="prod-select" data-svc-currency-for="' + s.ID + '">'
        + '<option value="BRL" ' + (currVal === 'BRL' ? 'selected' : '') + '>BRL</option>'
        + '<option value="USD" ' + (currVal === 'USD' ? 'selected' : '') + '>USD</option>'
        + '</select>'
        + '</td>'
        + '<td class="col-custo"><input class="prod-input" type="text" value="' + formatByCurrencySvc(custo, currVal) + '" data-svc-cost-for="' + s.ID + '"></td>'
        + '<td class="col-fator"><input class="prod-input" type="number" min="' + MIN_FACTOR_SVC + '" step="0.01" value="' + fator.toFixed(3) + '" data-svc-factor-for="' + s.ID + '"></td>'
        + '<td class="col-sale"><input class="prod-input" type="text" value="' + formatByCurrencySvc(venda, currVal) + '" data-svc-sale-for="' + s.ID + '"></td>'
        + '<td class="col-margem"><input class="prod-input" type="text" value="' + marginUsada.toFixed(2) + '" data-svc-margin-for="' + s.ID + '" data-svc-margin-val="' + marginUsada.toFixed(2) + '" readonly></td>'
        + '<td class="col-comissao"><input class="prod-input" type="text" value="' + formatByCurrencySvc(commissionValue, currVal) + '" title="Comissão ' + ratePercent.toFixed(1) + '%" data-svc-commission-for="' + s.ID + '" readonly></td>'
        + '</tr>'
        + '<tr class="details-row" data-svc-details="' + s.ID + '" style="display:none;">'
        + '<td colspan="11">'
        + '<div class="details-panel details-panel--auto">'
        + '<div class="details-box details-box--desc"><div class="details-label">Descrição</div><div class="details-value">' + escapeHtmlSvc(desc || '—') + '</div></div>'
        + '<div class="details-box details-box--xs"><div class="details-label">Tipo</div><div class="details-value">' + escapeHtmlSvc(itemType || '—') + '</div></div>'
        + '</div>'
        + '</td>'
        + '</tr>';
    });

    html += '</tbody></table></div>';
    container.innerHTML = html;

    // ---------- DROPDOWN TOGGLE ----------
    container.querySelectorAll('[data-svc-toggle-row]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = this.getAttribute('data-svc-toggle-row');
        const details = container.querySelector('[data-svc-details="' + id + '"]');
        if (!details) return;

        const isOpen = details.style.display !== 'none';
        details.style.display = isOpen ? 'none' : '';
        this.textContent = isOpen ? '+' : '–';
        this.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
      });
    });

    // ---------- CHECKBOX ----------
    container.querySelectorAll('[data-svc-id]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        const id = this.getAttribute('data-svc-id');
        syncServiceCatalogRow(id, this.checked);

        if (typeof window.renderGroupSummary === 'function') window.renderGroupSummary();

        const tr = container.querySelector('tr[data-svc-row="' + id + '"]');
        if (tr) tr.classList.toggle('is-selected', this.checked);
      });
    });

    // ---------- COST ----------
    container.querySelectorAll('[data-svc-cost-for]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        const id = this.getAttribute('data-svc-cost-for');
        recalcServiceFromCostOrFactor(id);

        const c = container.querySelector('[data-svc-id="' + id + '"]');
        syncServiceCatalogRow(id, c && c.checked);

        if (typeof window.renderGroupSummary === 'function') window.renderGroupSummary();
      });

      inp.addEventListener('blur', function () {
        const id = this.getAttribute('data-svc-cost-for');
        const currSel = container.querySelector('[data-svc-currency-for="' + id + '"]');
        const currVal = currSel ? currSel.value : 'BRL';
        const num = normalizeNumberSvc(this.value);
        this.value = formatByCurrencySvc(num, currVal);
      });
    });

    // ---------- FACTOR ----------
    container.querySelectorAll('[data-svc-factor-for]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        const id = this.getAttribute('data-svc-factor-for');
        recalcServiceFromCostOrFactor(id);

        const c = container.querySelector('[data-svc-id="' + id + '"]');
        syncServiceCatalogRow(id, c && c.checked);

        if (typeof window.renderGroupSummary === 'function') window.renderGroupSummary();
      });
    });

    // ---------- SALE ----------
    container.querySelectorAll('[data-svc-sale-for]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        const id = this.getAttribute('data-svc-sale-for');
        recalcServiceFromSale(id);

        const c = container.querySelector('[data-svc-id="' + id + '"]');
        syncServiceCatalogRow(id, c && c.checked);

        if (typeof window.renderGroupSummary === 'function') window.renderGroupSummary();
      });

      inp.addEventListener('blur', function () {
        const id = this.getAttribute('data-svc-sale-for');
        const currSel = container.querySelector('[data-svc-currency-for="' + id + '"]');
        const currVal = currSel ? currSel.value : 'BRL';
        const num = normalizeNumberSvc(this.value);
        this.value = formatByCurrencySvc(num, currVal);
      });
    });

    // ---------- QTY / GROUP / CURRENCY ----------
    container.querySelectorAll('[data-svc-qty-for],[data-svc-group-for],[data-svc-currency-for]').forEach(function (inp) {
      const handler = function () {
        const id = this.getAttribute('data-svc-qty-for')
          || this.getAttribute('data-svc-group-for')
          || this.getAttribute('data-svc-currency-for');

        if (this.hasAttribute('data-svc-currency-for')) {
          const currVal = this.value;

          const costInput = container.querySelector('[data-svc-cost-for="' + id + '"]');
          const saleInput = container.querySelector('[data-svc-sale-for="' + id + '"]');
          const commInput = container.querySelector('[data-svc-commission-for="' + id + '"]');

          if (costInput) {
            const costNum = normalizeNumberSvc(costInput.value);
            costInput.value = formatByCurrencySvc(costNum, currVal);
          }
          if (saleInput) {
            const saleNum = normalizeNumberSvc(saleInput.value);
            saleInput.value = formatByCurrencySvc(saleNum, currVal);
          }
          if (commInput) {
            const commNum = normalizeNumberSvc(commInput.value);
            commInput.value = formatByCurrencySvc(commNum, currVal);
          }
        }

        recalcServiceFromCostOrFactor(id);

        const c = container.querySelector('[data-svc-id="' + id + '"]');
        syncServiceCatalogRow(id, c && c.checked);

        if (typeof window.renderGroupSummary === 'function') window.renderGroupSummary();
      };

      inp.addEventListener('input', handler);
      inp.addEventListener('change', handler);
    });
  }

  // =========================
  // RECALCS
  // =========================
  function recalcServiceFromCostOrFactor(id) {
    const container = document.getElementById('service-catalog-container');
    if (!container) return;

    const costInput = container.querySelector('[data-svc-cost-for="' + id + '"]');
    const factorInput = container.querySelector('[data-svc-factor-for="' + id + '"]');
    if (!costInput || !factorInput) return;

    const costVal = normalizeNumberSvc(costInput.value);
    const factorVal = normalizeNumberSvc(factorInput.value || DEFAULT_FACTOR_SVC);

    const currSel = container.querySelector('[data-svc-currency-for="' + id + '"]');
    const currVal = currSel ? currSel.value : 'BRL';

    const saleVal = costVal * (factorVal || DEFAULT_FACTOR_SVC);

    const ebRate = getServiceEbRate();
    const calc = calcLucroEMargemSvc(costVal, saleVal, ebRate);
    const margem = calc.margemPercent;

    const com = calcCommissionSvc(margem, saleVal);
    const ratePercent = com.ratePercent;
    const commissionValue = com.commissionValue;

    const saleInput = container.querySelector('[data-svc-sale-for="' + id + '"]');
    const marginInput = container.querySelector('[data-svc-margin-for="' + id + '"]');
    const commissionInput = container.querySelector('[data-svc-commission-for="' + id + '"]');

    if (saleInput) saleInput.value = formatByCurrencySvc(saleVal, currVal);

    if (marginInput) {
      marginInput.dataset.svcMarginVal = margem.toFixed(2);
      marginInput.value = margem.toFixed(2);
    }

    if (commissionInput) {
      commissionInput.value = formatByCurrencySvc(commissionValue, currVal);
      commissionInput.title = 'Comissão ' + ratePercent.toFixed(1) + '%';
    }
  }

  function recalcServiceFromSale(id) {
    const container = document.getElementById('service-catalog-container');
    if (!container) return;

    const costInput = container.querySelector('[data-svc-cost-for="' + id + '"]');
    const saleInput = container.querySelector('[data-svc-sale-for="' + id + '"]');
    if (!costInput || !saleInput) return;

    const costVal = normalizeNumberSvc(costInput.value);
    const saleVal = normalizeNumberSvc(saleInput.value);

    const currSel = container.querySelector('[data-svc-currency-for="' + id + '"]');
    const currVal = currSel ? currSel.value : 'BRL';

    const ebRate = getServiceEbRate();
    const calc = calcLucroEMargemSvc(costVal, saleVal, ebRate);
    const margem = calc.margemPercent;

    const com = calcCommissionSvc(margem, saleVal);
    const ratePercent = com.ratePercent;
    const commissionValue = com.commissionValue;

    const marginInput = container.querySelector('[data-svc-margin-for="' + id + '"]');
    const commissionInput = container.querySelector('[data-svc-commission-for="' + id + '"]');

    saleInput.value = formatByCurrencySvc(saleVal, currVal);

    if (marginInput) {
      marginInput.dataset.svcMarginVal = margem.toFixed(2);
      marginInput.value = margem.toFixed(2);
    }

    if (commissionInput) {
      commissionInput.value = formatByCurrencySvc(commissionValue, currVal);
      commissionInput.title = 'Comissão ' + ratePercent.toFixed(1) + '%';
    }
  }

  // =========================
  // SYNC SELECTED
  // =========================
  function syncServiceCatalogRow(id, checked) {
    const container = document.getElementById('service-catalog-container');
    if (!container) return;

    const svc = (window.ALL_SERVICES || []).find(function (x) { return String(x.ID) === String(id); });
    if (!svc) return;

    const costInput = container.querySelector('[data-svc-cost-for="' + id + '"]');
    const factorInput = container.querySelector('[data-svc-factor-for="' + id + '"]');
    const saleInput = container.querySelector('[data-svc-sale-for="' + id + '"]');
    const marginInput = container.querySelector('[data-svc-margin-for="' + id + '"]');

    const costVal = costInput ? normalizeNumberSvc(costInput.value) : 0;
    const factorVal = factorInput ? normalizeNumberSvc(factorInput.value || DEFAULT_FACTOR_SVC) : DEFAULT_FACTOR_SVC;
    const saleVal = saleInput ? normalizeNumberSvc(saleInput.value) : (costVal * (factorVal || DEFAULT_FACTOR_SVC));

    let marginVal = '0';
    if (marginInput) marginVal = marginInput.value || marginInput.dataset.svcMarginVal || '0';

    const qtyEl = container.querySelector('[data-svc-qty-for="' + id + '"]');
    const qtyVal = normalizeNumberSvc(qtyEl ? qtyEl.value : '1');

    const currSel = container.querySelector('[data-svc-currency-for="' + id + '"]');
    const currVal = currSel ? currSel.value : (svc.CURRENCY_ID || 'BRL');

    const groupSel = container.querySelector('[data-svc-group-for="' + id + '"]');
    const groupVal = groupSel ? groupSel.value : 'Sem grupo';

    const margemNum = Number(marginVal) || 0;
    const com = calcCommissionSvc(margemNum, saleVal);
    const ratePercent = com.ratePercent;
    const commissionValue = com.commissionValue;

    if (checked) {
      const serviceData = {
        ID: String(id),
        NAME: svc.NAME,
        PRICE: saleVal,
        SALE: saleVal,
        CURRENCY_ID: currVal,
        QUANTITY: qtyVal,

        COST: costVal,
        FACTOR: factorVal,

        MARGEM: marginVal,
        MARGIN: marginVal,

        EB_RATE: getServiceEbRate(),

        COMMISSION_RATE: ratePercent,
        COMMISSION: commissionValue,

        GROUP: groupVal,
        ITEM_TYPE: 'SRV'
      };

      window.SELECTED_SERVICES_CATALOG[id] = serviceData;

      if (!window.AppState.SELECTED_SERVICES_CATALOG) window.AppState.SELECTED_SERVICES_CATALOG = {};
      window.AppState.SELECTED_SERVICES_CATALOG[id] = serviceData;

    } else {
      delete window.SELECTED_SERVICES_CATALOG[id];

      if (window.AppState.SELECTED_SERVICES_CATALOG) {
        delete window.AppState.SELECTED_SERVICES_CATALOG[id];
      }
    }

    if (typeof window.emitAppChange === 'function') {
      window.emitAppChange('services');
    }
  }

  // =========================
  // MANUAL SERVICES
  // =========================
  function renderManualServiceRows() {
    const container = document.getElementById('service-rows');
    if (!container) return;

    if (!window.MANUAL_SERVICES.length) {
      container.innerHTML = '';
      const sum = document.getElementById('service-summary');
      if (sum) sum.innerText = '';
      return;
    }

    let html = '';
    window.MANUAL_SERVICES.forEach(function (s, idx) {
      html += ''
        + '<div class="service-row" data-manual-idx="' + idx + '">'
        + '<div>' + escapeHtmlSvc(s.NAME || '') + '</div>'
        + '<div>' + escapeHtmlSvc(s.GROUP || 'Sem grupo') + '</div>'
        + '<div>' + escapeHtmlSvc(s.QUANTITY || 1) + '</div>'
        + '<div>' + escapeHtmlSvc(Number(s.SALE || 0).toFixed(2)) + '</div>'
        + '<div>' + escapeHtmlSvc(s.CURRENCY_ID || 'BRL') + '</div>'
        + '</div>';
    });
    container.innerHTML = html;

    let totalBRL = 0, totalUSD = 0;
    window.MANUAL_SERVICES.forEach(function (s) {
      const totalItem = (Number(s.SALE) || 0) * (Number(s.QUANTITY) || 1);
      if ((s.CURRENCY_ID || 'BRL') === 'USD') totalUSD += totalItem;
      else totalBRL += totalItem;
    });

    const sum = document.getElementById('service-summary');
    if (sum) {
      sum.innerText = 'Total serviços manuais: BRL ' + totalBRL.toFixed(2) + (totalUSD > 0 ? (' | USD ' + totalUSD.toFixed(2)) : '');
    }
  }

  function addManualService() {
    const descEl = document.getElementById('new-svc-desc');
    const groupEl = document.getElementById('new-svc-group');
    const qtdEl = document.getElementById('new-svc-qtd');
    const priceEl = document.getElementById('new-svc-price');
    const currEl = document.getElementById('new-svc-currency');

    const desc = (descEl ? descEl.value : '').trim();
    const group = groupEl ? groupEl.value : 'Sem grupo';
    const qtd = normalizeNumberSvc((qtdEl ? qtdEl.value : '1') || '1');
    const price = normalizeNumberSvc((priceEl ? priceEl.value : '0') || '0');
    const currency = (currEl ? currEl.value : 'BRL') || 'BRL';

    if (!desc) { alert('Informe a descrição do serviço.'); return; }
    if (price <= 0) { alert('Informe um valor para o serviço.'); return; }

    const serviceData = {
      NAME: desc,
      GROUP: group || 'Sem grupo',
      QUANTITY: qtd || 1,
      SALE: price,
      PRICE: price,
      CURRENCY_ID: currency,
      ITEM_TYPE: 'SRV'
    };

    window.MANUAL_SERVICES.push(serviceData);

    if (!window.AppState.MANUAL_SERVICES) window.AppState.MANUAL_SERVICES = [];
    window.AppState.MANUAL_SERVICES.push(serviceData);

    if (descEl) descEl.value = '';
    if (priceEl) priceEl.value = '';
    if (qtdEl) qtdEl.value = '1';

    renderManualServiceRows();
    if (typeof window.renderGroupSummary === 'function') window.renderGroupSummary();

    if (typeof window.emitAppChange === 'function') {
      window.emitAppChange('services');
    }
  }

  // =========================
  // EXPORTS
  // =========================
  window.loadServices = loadServices;
  window.renderServiceCatalog = renderServiceCatalog;
  window.syncServiceCatalogRow = syncServiceCatalogRow;

  window.renderManualServiceRows = renderManualServiceRows;
  window.addManualService = addManualService;

})();
