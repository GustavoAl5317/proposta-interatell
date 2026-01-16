// js/products.js

const DEFAULT_FACTOR = 1.3;
const MIN_FACTOR = 1.3;

const EB_RATE_ISENTO = 0.6;
const EB_RATE_NAO_ISENTO = 0.565;

// -----------------------------
// FLAGS / CLIENT OPTIONS
// -----------------------------
function isClientIsentoICMS() {
  return !!(typeof window.CLIENT_OPTIONS === 'object' && window.CLIENT_OPTIONS && window.CLIENT_OPTIONS.isentoICMS);
}

// EB_RATE “da conta” do cliente (fonte da verdade)
function getEbRateByClient() {
  return isClientIsentoICMS() ? EB_RATE_ISENTO : EB_RATE_NAO_ISENTO;
}

function clientHasAddressOutsideSP() {
  const CO = window.CLIENT_OPTIONS;
  if (typeof CO !== 'object' || !CO) return false;
  if (typeof CO.hasAddressOutsideSP === 'boolean') return CO.hasAddressOutsideSP;
  if (CO.uf && CO.uf !== 'SP') return true;
  if (CO.faturamentoUF && CO.faturamentoUF !== 'SP') return true;
  return false;
}

// -----------------------------
// NORMALIZE CUSTOM FIELD (evita [object Object])
// -----------------------------
function unwrapBxValue(v) {
  if (v === null || v === undefined) return '';

  // string/number ok
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v);

  // array (ex: [{VALUE:'x'}, {valueId:..., value:...}] ou ['x'])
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

  // object (ex: {VALUE:'x'} ou {valueId:..., value:...})
  if (typeof v === 'object') {
    // Prioridade: value (para ENUMs com {valueId, value})
    if ('value' in v) return String(v.value ?? '');
    if ('VALUE' in v) return String(v.VALUE ?? '');
    if ('valueId' in v) return String(v.valueId ?? '');
    if ('VALUE_ID' in v) return String(v.VALUE_ID ?? '');
    if ('NAME' in v) return String(v.NAME ?? '');
    if ('name' in v) return String(v.name ?? '');
    // fallback: tenta algo legível
    try { return JSON.stringify(v); } catch(e) { return ''; }
  }

  return String(v);
}

// -----------------------------
// HELPER ROBUSTO: IS_SERVICE FLAG
// -----------------------------
/**
 * Verifica se um valor do Bitrix24 indica que é um serviço (true).
 * Trata múltiplos formatos: 'Y', 'y', true, 'true', 1, '1', {VALUE:'Y'}, [{VALUE:'Y'}]
 * @param {*} v - Valor do campo IS_SERVICE do Bitrix24
 * @returns {boolean} - true se for serviço, false caso contrário
 */
function isTruthyServiceFlag(v) {
  if (v === null || v === undefined) return false;
  
  // Boolean true
  if (v === true) return true;
  
  // String/number: normalizar para string e verificar
  if (typeof v === 'string' || typeof v === 'number') {
    const s = String(v).trim().toUpperCase();
    return s === 'Y' || s === 'TRUE' || s === '1';
  }
  
  // Array: pegar primeiro elemento
  if (Array.isArray(v)) {
    if (!v.length) return false;
    return isTruthyServiceFlag(v[0]);
  }
  
  // Object: procurar VALUE ou value
  if (typeof v === 'object') {
    if ('VALUE' in v) return isTruthyServiceFlag(v.VALUE);
    if ('value' in v) return isTruthyServiceFlag(v.value);
    return false;
  }
  
  return false;
}

// Tornar função global para uso em outros arquivos (ex: services.js)
window.isTruthyServiceFlag = isTruthyServiceFlag;

function getProductUF(p, fieldCode) {
  if (!p || !fieldCode) return '';
  return unwrapBxValue(p[fieldCode]).trim();
}

// -----------------------------
// REGRAS DE FATURAMENTO (mantive, mas não exibimos mais no dropdown)
// -----------------------------
const BILLING_BARUERI = 'Barueri - SP';
const BILLING_ES      = 'ES';

function getBillingPlaceByType(type, currencyId) {
  const t   = (type || '').toUpperCase();
  const cur = (currencyId || 'BRL').toUpperCase();

  if (t === 'SW' || t === 'LC' || t === 'SRV') return BILLING_BARUERI;
  if (cur === 'USD') return BILLING_ES;
  if (clientHasAddressOutsideSP()) return BILLING_ES;
  return BILLING_BARUERI;
}

// -----------------------------
// NORMALIZE + FORMAT (BRL / USD)
// -----------------------------
function normalizeNumber(v) {
  if (v === null || v === undefined) return 0;
  let s = String(v).trim();
  if (!s) return 0;
  s = s.replace(/[^\d.,-]/g, '');

  const lastComma = s.lastIndexOf(',');
  const lastDot   = s.lastIndexOf('.');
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

function formatByCurrency(value, currencyId) {
  const num = Number(value);
  const curr = (currencyId || 'BRL').toUpperCase();
  if (isNaN(num)) return curr === 'USD' ? '0.00' : '0,00';

  if (curr === 'USD') {
    return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  return num.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

// -----------------------------------------
// TIPO AUTOMÁTICO (Tipo de Partnumber)
// -----------------------------------------

// Mapa de ENUM: ID numérico -> Tipo de item
// 205 = Serviço (conforme exemplo do usuário)
// Este mapa será preenchido automaticamente via discoverPartnumberTypeEnums() se possível
window.PARTNUMBER_TYPE_ENUM = window.PARTNUMBER_TYPE_ENUM || {
  205: 'SRV', // Fallback fixo
  // Outros ENUMs podem ser adicionados aqui quando descobertos
  // Exemplo: 201: 'HW', 202: 'LC', 203: 'SW'
};

/**
 * Descobre os ENUMs do campo "Tipo de Partnumber" dinamicamente via Catalog API.
 * Preenche window.PARTNUMBER_TYPE_ENUM com os IDs encontrados.
 * @param {string} productPropertyId - ID da propriedade do produto (opcional, tenta descobrir)
 * @returns {Promise<void>}
 */
function discoverPartnumberTypeEnums(productPropertyId) {
  return new Promise(function(resolve, reject) {
    // Se já estiver preenchido e tiver mais de 1 item, não precisa buscar novamente
    if (window.PARTNUMBER_TYPE_ENUM && Object.keys(window.PARTNUMBER_TYPE_ENUM).length > 1) {
      console.log('[discoverPartnumberTypeEnums] ENUMs já descobertos, pulando busca');
      resolve();
      return;
    }

    // Mapeamento de texto para tipo (para identificar ENUMs pelo nome)
    const textToTypeMap = {
      'serviço': 'SRV',
      'servico': 'SRV',
      'service': 'SRV',
      'hardware': 'HW',
      'hard': 'HW',
      'licença': 'LC',
      'licenca': 'LC',
      'license': 'LC',
      'software': 'SW',
      'soft': 'SW'
    };

    // Se não tiver productPropertyId, tentar descobrir via catalog.productProperty.list
    if (!productPropertyId) {
      BX24.callMethod('catalog.productProperty.list', {
        filter: { CODE: 'PARTNUMBER_TYPE' }, // Ajustar conforme necessário
        select: ['ID', 'NAME']
      }, function(res) {
        if (res.error() || !res.data() || res.data().length === 0) {
          console.warn('[discoverPartnumberTypeEnums] Não foi possível descobrir productPropertyId, usando fallback');
          resolve(); // Não é erro crítico, usar fallback
          return;
        }
        
        const prop = res.data()[0];
        discoverPartnumberTypeEnums(prop.ID).then(resolve).catch(reject);
      });
      return;
    }

    // Buscar ENUMs da propriedade
    BX24.callMethod('catalog.productPropertyEnum.list', {
      filter: { PROPERTY_ID: productPropertyId },
      select: ['ID', 'VALUE', 'XML_ID']
    }, function(res) {
      if (res.error()) {
        console.warn('[discoverPartnumberTypeEnums] Erro ao buscar ENUMs:', res.error());
        resolve(); // Não é erro crítico, usar fallback
        return;
      }

      const enums = res.data() || [];
      let found = 0;

      enums.forEach(function(enumItem) {
        const enumId = enumItem.ID;
        const enumValue = (enumItem.VALUE || enumItem.XML_ID || '').toString().toLowerCase().trim();
        
        // Tentar mapear pelo texto do valor
        for (const [text, type] of Object.entries(textToTypeMap)) {
          if (enumValue.includes(text)) {
            window.PARTNUMBER_TYPE_ENUM[enumId] = type;
            found++;
            console.log('[discoverPartnumberTypeEnums] ENUM descoberto:', {
              ID: enumId,
              VALUE: enumItem.VALUE,
              TYPE: type
            });
            break;
          }
        }
      });

      console.log('[discoverPartnumberTypeEnums] Descobertos', found, 'ENUMs de', enums.length, 'total');
      resolve();
    });
  });
}

// Tentar descobrir ENUMs automaticamente ao carregar (opcional, não bloqueia)
if (typeof BX24 !== 'undefined' && BX24.callMethod) {
  // Executar de forma assíncrona, sem bloquear o carregamento
  setTimeout(function() {
    discoverPartnumberTypeEnums().catch(function(err) {
      console.warn('[discoverPartnumberTypeEnums] Falha ao descobrir ENUMs (não crítico):', err);
    });
  }, 1000);
}

function mapPartnumberTypeToItemType(raw) {
  if (!raw) return null;
  
  // Converter para string e normalizar
  const v = String(raw).trim();
  if (!v) return null;
  
  // Verificar se é número (ENUM ID)
  const numId = Number(v);
  if (!isNaN(numId) && window.PARTNUMBER_TYPE_ENUM && window.PARTNUMBER_TYPE_ENUM[numId]) {
    return window.PARTNUMBER_TYPE_ENUM[numId];
  }
  
  // Fallback: mapear por texto (para compatibilidade)
  const vLower = v.toLowerCase();
  if (vLower.includes('hard')) return 'HW';
  if (vLower.includes('lic'))  return 'LC';
  if (vLower.includes('soft')) return 'SW';
  if (vLower.includes('serv')) return 'SRV';
  
  return null;
}

// Tornar função global para uso em outros arquivos (ex: services.js)
window.mapPartnumberTypeToItemType = mapPartnumberTypeToItemType;

function inferItemTypeFromProduct(p) {
  const F = window.PRODUCT_CUSTOM_FIELDS || {};
  
  // Prioridade: usar PARTNUMBER_TYPE (ENUM)
  if (F.PARTNUMBER_TYPE && p) {
    const raw = unwrapBxValue(p[F.PARTNUMBER_TYPE]);
    const mapped = mapPartnumberTypeToItemType(raw);
    if (mapped) return mapped;
  }

  // Fallback: usar IS_SERVICE se PARTNUMBER_TYPE não estiver disponível
  if (F.IS_SERVICE && p) {
    const isService = isTruthyServiceFlag(p[F.IS_SERVICE]);
    if (isService) return 'SRV';
  }

  // Fallback final: HW
  return 'HW';
}

// -----------------------------------------
// LOAD PRODUCTS
// -----------------------------------------
function loadProducts(reset = true) {
  const S = window.AppState || {};

  const start = reset ? 0 : (S.PRODUCT_NEXT_START || 0);
  if (reset) document.getElementById('product-container').innerHTML = 'Carregando produtos...';

  const F = window.PRODUCT_CUSTOM_FIELDS || {};
  const filter = { ACTIVE: 'Y' };

  // Buscar texto de busca de múltiplas fontes (AppState, variável global, ou campo de input)
  const searchText = (S.PRODUCT_SEARCH_TEXT || PRODUCT_SEARCH_TEXT || '').trim();
  
  // Só carregar se houver texto de busca
  if (!searchText) {
    const container = document.getElementById('product-container');
    if (container) {
      container.innerHTML = '<div class="hint">Digite um termo de busca para carregar produtos.</div>';
    }
    return;
  }
  
  filter['%NAME'] = searchText;

  // ✅ DUPLA SEGURANÇA: Backend filter - excluir serviços explicitamente
  // Usar filtro por ENUM: Tipo de Partnumber != Serviço (205)
  const SERVICE_ENUM_ID = 205; // ID do ENUM "Serviço"
  if (F.PARTNUMBER_TYPE) {
    // Log do field code para debug
    console.log('[loadProducts] PARTNUMBER_TYPE field code:', F.PARTNUMBER_TYPE);
    console.log('[loadProducts] Filtrando para excluir ENUM ID:', SERVICE_ENUM_ID);
    
    // Filtrar no backend: PARTNUMBER_TYPE deve ser diferente de 205 (Serviço)
    // Usar filtro de negação do Bitrix24: !FIELD = VALUE exclui onde FIELD = VALUE
    filter['!' + F.PARTNUMBER_TYPE] = SERVICE_ENUM_ID;
  } else if (F.IS_SERVICE) {
    // Fallback: usar IS_SERVICE se PARTNUMBER_TYPE não estiver disponível
    console.log('[loadProducts] PARTNUMBER_TYPE não configurado, usando IS_SERVICE:', F.IS_SERVICE);
    filter['!' + F.IS_SERVICE] = 'Y';
  }

  // select dinâmico (só inclui se existir)
  const select = ['ID','NAME','PRICE','CURRENCY_ID'];

  if (F.PARTNUMBER)      select.push(F.PARTNUMBER);
  if (F.NCM)             select.push(F.NCM);
  if (F.PARTNUMBER_TYPE) select.push(F.PARTNUMBER_TYPE);
  if (F.COST)            select.push(F.COST);
  if (F.SALE)            select.push(F.SALE);
  if (F.MARGIN)          select.push(F.MARGIN);
  if (F.IS_SERVICE)      select.push(F.IS_SERVICE);

  BX24.callMethod('crm.product.list', {
    filter,
    order: { NAME: 'ASC' },
    select,
    start
  }, function(res) {
    if (res.error()) {
      document.getElementById('product-container').innerHTML =
        '<div class="alert">Erro ao carregar produtos: ' + res.error() + '</div>';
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
      
      if (F.PARTNUMBER_TYPE) {
        const rawPartType = exampleItem[F.PARTNUMBER_TYPE];
        logData['PARTNUMBER_TYPE (raw)'] = rawPartType;
        logData['PARTNUMBER_TYPE (type)'] = typeof rawPartType;
        logData['PARTNUMBER_TYPE (unwrapped)'] = unwrapBxValue(rawPartType);
        logData['PARTNUMBER_TYPE (mapped)'] = mapPartnumberTypeToItemType(unwrapBxValue(rawPartType));
      }
      
      if (F.IS_SERVICE) {
        const rawValue = exampleItem[F.IS_SERVICE];
        logData['IS_SERVICE (raw)'] = rawValue;
        logData['IS_SERVICE (type)'] = typeof rawValue;
        logData['isTruthyServiceFlag'] = isTruthyServiceFlag(rawValue);
      }
      
      console.log('[loadProducts] Exemplo de item recebido:', logData);
    }

    if (reset) S.ALL_PRODUCTS = batch;
    else S.ALL_PRODUCTS = (S.ALL_PRODUCTS || []).concat(batch);

    renderProductList(S.ALL_PRODUCTS);

    const btn = document.getElementById('btn-load-more-products');
    if (res.more()) {
      S.PRODUCT_NEXT_START = res.next();
      if (btn) btn.style.display = 'inline-flex';
    } else {
      S.PRODUCT_NEXT_START = 0;
      if (btn) btn.style.display = 'none';
    }
  });
}

// -----------------------------------------
// CÁLCULOS
// -----------------------------------------
function calcLucroEMargem_fromCostSale(cost, sale, ebRate) {
  const costVal = Number(cost) || 0;
  const saleVal = Number(sale) || 0;
  const rate    = (typeof ebRate === 'number' ? ebRate : EB_RATE_NAO_ISENTO);

  if (costVal <= 0 || saleVal <= 0) {
    return { lucro: 0, empresaBruta: 0, empresaLiquida: 0, margemPercent: 0 };
  }

  const fator = saleVal / costVal;

  if (fator < MIN_FACTOR) {
    return { lucro: saleVal - costVal, empresaBruta: 0, empresaLiquida: 0, margemPercent: 0 };
  }

  const lucro          = saleVal - costVal;
  const empresaBruta   = lucro * rate;
  const empresaLiquida = lucro - empresaBruta;
  const margemPercent  = (empresaLiquida / saleVal) * 100;

  return { lucro, empresaBruta, empresaLiquida, margemPercent };
}

function getCommissionRateByMargin(m) {
  const margem = Number(m) || 0;
  if (margem >= 10 && margem <= 12.99) return 0.7;
  if (margem >= 13 && margem <= 13.99) return 1.5;
  if (margem >= 14 && margem <= 14.99) return 2.1;
  if (margem >= 15 && margem <= 16.99) return 2.4;
  if (margem >= 17) return 2.7;
  return 0;
}

function calcCommission_fromMarginSale(margemPercent, saleVal) {
  const ratePercent = getCommissionRateByMargin(margemPercent);
  const sale = Number(saleVal) || 0;
  const commissionValue = sale * (ratePercent / 100);
  return { ratePercent, commissionValue };
}

// -----------------------------------------
// RENDER PRODUCTS
// -----------------------------------------
function renderProductList(products) {
  const S = window.AppState;
  const F = window.PRODUCT_CUSTOM_FIELDS || {};

  let html = ''
    + '<div class="product-table-wrapper">'
    +   '<table class="product-table">'
    +     '<thead>'
    +       '<tr>'
    +         '<th class="col-toggle"></th>'
    +         '<th class="col-checkbox"></th>'
    +         '<th class="col-grupo">Grupo</th>'
    +         '<th class="col-desc">Produto</th>'
    +         '<th class="col-qtd">Qtd</th>'
    +         '<th class="col-moeda">Moeda</th>'
    +         '<th class="col-custo">Custo</th>'
    +         '<th class="col-fator">Fator</th>'
    +         '<th class="col-sale">Venda</th>'
    +         '<th class="col-margem">Margem (%)</th>'
    +         '<th class="col-comissao">Comissão</th>'
    +       '</tr>'
    +     '</thead>'
    +     '<tbody>';

  // ✅ DUPLA SEGURANÇA: Frontend filter - garantir que nenhum serviço seja renderizado
  const SERVICE_ENUM_ID = 205; // ID do ENUM "Serviço"
  const onlyProducts = (products || []).filter(function(p) {
    // Prioridade: usar PARTNUMBER_TYPE (ENUM)
    if (F.PARTNUMBER_TYPE && p[F.PARTNUMBER_TYPE] !== undefined) {
      const rawValue = unwrapBxValue(p[F.PARTNUMBER_TYPE]);
      const enumId = Number(rawValue);
      // Rejeitar se for serviço (ENUM ID = 205)
      if (!isNaN(enumId) && enumId === SERVICE_ENUM_ID) {
        return false;
      }
      // Se mapear para SRV, também rejeitar
      const mappedType = mapPartnumberTypeToItemType(rawValue);
      if (mappedType === 'SRV') {
        return false;
      }
    }
    
    // Fallback: usar IS_SERVICE se PARTNUMBER_TYPE não estiver disponível
    if (F.IS_SERVICE && p[F.IS_SERVICE] !== undefined) {
      const rawValue = p[F.IS_SERVICE];
      const isService = isTruthyServiceFlag(rawValue);
      // Rejeitar se for serviço
      if (isService) return false;
    }
    
    // Se não houver nenhum campo configurado, aceita tudo (fallback)
    return true;
  });
  
  // Log para debug
  if (products && products.length > 0) {
    console.log('[renderProductList] Filtro aplicado:', {
      'Total recebido': products.length,
      'Produtos após filtro': onlyProducts.length,
      'PARTNUMBER_TYPE field code': F.PARTNUMBER_TYPE || 'não configurado',
      'IS_SERVICE field code': F.IS_SERVICE || 'não configurado'
    });
  }

  onlyProducts.forEach(function(p) {
    const custoRaw = F.COST ? p[F.COST] : 0;
    const custo    = normalizeNumber(unwrapBxValue(custoRaw));
    const currBase = (p.CURRENCY_ID || 'BRL').toUpperCase();

    // ✅ agora sempre string (nunca [object Object])
    const part = F.PARTNUMBER ? getProductUF(p, F.PARTNUMBER) : '';
    const ncm  = F.NCM ? getProductUF(p, F.NCM) : '';

    // Verificar tanto em AppState quanto em window.SELECTED_PRODUCTS
    const selected = S.SELECTED_PRODUCTS[p.ID] || (window.SELECTED_PRODUCTS && window.SELECTED_PRODUCTS[p.ID]);
    const currVal  = selected ? (selected.CURRENCY_ID || currBase) : currBase;

    // Se foi carregado de versão, usar valores salvos (SALE, FACTOR, etc.)
    let fator = DEFAULT_FACTOR;
    let venda = custo * fator;
    
    if (selected) {
      // Se tem SALE salvo e foi carregado de versão, usar o SALE diretamente
      if (selected.LOADED_FROM_VERSION && selected.SALE && custo > 0) {
        venda = normalizeNumber(selected.SALE);
        fator = venda / custo;
        if (fator < MIN_FACTOR) fator = MIN_FACTOR;
      } else {
        // Caso contrário, usar FACTOR se disponível ou calcular
        const fatorBase = normalizeNumber(selected.FACTOR);
        fator = (fatorBase > 0 ? fatorBase : DEFAULT_FACTOR);
        venda = custo * fator;
        
        // Se tem SALE salvo, usar ele (pode ser diferente do calculado)
        if (selected.SALE) {
          venda = normalizeNumber(selected.SALE);
        }
      }
    }

    // ✅ margem “da conta” do cliente (0.6 ou 0.565)
    const ebRate     = getEbRateByClient();
    const calc       = calcLucroEMargem_fromCostSale(custo, venda, ebRate);
    const marginUsada = calc.margemPercent;

    // ✅ comissão usa a mesma margem
    const com = calcCommission_fromMarginSale(marginUsada, venda);
    const ratePercent     = com.ratePercent;
    const commissionValue = com.commissionValue;

    const qty      = selected ? normalizeNumber(selected.QUANTITY) : 1;
    const groupVal = selected ? selected.GROUP : 'Sem grupo';

    const desc     = p.NAME || '';
    const itemType = inferItemTypeFromProduct(p);

    const rowClass = selected ? 'product-row is-selected' : 'product-row';
    
    // Verificar se foi carregado de uma versão para expandir automaticamente
    const loadedFromVersion = selected && selected.LOADED_FROM_VERSION === true;
    const isExpanded = loadedFromVersion;
    const toggleButtonText = isExpanded ? '–' : '+';
    const detailsDisplay = isExpanded ? '' : 'none';
    const ariaExpanded = isExpanded ? 'true' : 'false';

    html += ''
      // ROW PRINCIPAL
      + '<tr class="' + rowClass + '" data-row="' + p.ID + '">'
      +   '<td class="col-toggle">'
      +     '<button type="button" class="row-toggle" data-toggle-row="' + p.ID + '" aria-expanded="' + ariaExpanded + '">' + toggleButtonText + '</button>'
      +   '</td>'
      +   '<td class="col-checkbox">'
      +     '<input type="checkbox" data-product-id="' + p.ID + '" ' + (selected ? 'checked' : '') + '>'
      +   '</td>'
      +   '<td class="col-grupo">'
      +     '<select class="prod-select" data-group-for="' + p.ID + '">' + buildGroupOptions(groupVal) + '</select>'
      +   '</td>'
      +   '<td class="col-desc">'
      +     '<div class="prod-title">'
      +       '<span>' + escapeHtml(desc) + '</span>'
      +       '<span class="prod-pill">' + itemType + '</span>'
      +     '</div>'
      +   '</td>'
      +   '<td class="col-qtd">'
      +     '<input class="prod-input" type="number" min="1" value="' + qty + '" data-qty-for="' + p.ID + '">'
      +   '</td>'
      +   '<td class="col-moeda">'
      +     '<select class="prod-select" data-currency-for="' + p.ID + '">'
      +       '<option value="BRL" ' + (currVal === 'BRL' ? 'selected' : '') + '>BRL</option>'
      +       '<option value="USD" ' + (currVal === 'USD' ? 'selected' : '') + '>USD</option>'
      +     '</select>'
      +   '</td>'
      +   '<td class="col-custo">'
      +     '<input class="prod-input" type="text" value="' + formatByCurrency(custo, currVal) + '" data-cost-for="' + p.ID + '">'
      +   '</td>'
      +   '<td class="col-fator">'
      +     '<input class="prod-input" type="number" min="' + MIN_FACTOR + '" step="0.01" value="' + fator.toFixed(3) + '" data-factor-for="' + p.ID + '">'
      +   '</td>'
      +   '<td class="col-sale">'
      +     '<input class="prod-input" type="text" value="' + formatByCurrency(venda, currVal) + '" data-sale-for="' + p.ID + '">'
      +   '</td>'
      +   '<td class="col-margem">'
      +     '<input class="prod-input" type="text"'
      +       ' value="' + marginUsada.toFixed(2) + '"'
      +       ' data-margin-isento-for="' + p.ID + '"'
      +       ' data-margin-nao-isento-for="' + p.ID + '"'
      +       ' data-margin-isento-val="' + marginUsada.toFixed(2) + '"'
      +       ' data-margin-nao-isento-val="' + marginUsada.toFixed(2) + '"'
      +       ' readonly>'
      +   '</td>'
      +   '<td class="col-comissao">'
      +     '<input class="prod-input" type="text" value="' + formatByCurrency(commissionValue, currVal) + '"'
      +       ' title="Comissão ' + ratePercent.toFixed(1) + '%" data-commission-for="' + p.ID + '" readonly>'
      +   '</td>'
      + '</tr>'

      // ROW DETALHES (DROPDOWN) - ORDEM: PARTNUMBER, DESCRIÇÃO, NCM, TIPO
      + '<tr class="details-row" data-details="' + p.ID + '" style="display:' + detailsDisplay + ';">'
      +   '<td colspan="11">'
      +     '<div class="details-panel details-panel--auto">'
      +       '<div class="details-box details-box--sm">'
      +         '<div class="details-label">Partnumber</div>'
      +         '<div class="details-value">' + escapeHtml(part || '—') + '</div>'
      +       '</div>'
      +       '<div class="details-box details-box--desc">'
      +         '<div class="details-label">Descrição</div>'
      +         '<div class="details-value">' + escapeHtml(desc || '—') + '</div>'
      +       '</div>'
      +       '<div class="details-box details-box--sm">'
      +         '<div class="details-label">NCM</div>'
      +         '<div class="details-value">' + escapeHtml(ncm || '—') + '</div>'
      +       '</div>'
      +       '<div class="details-box details-box--xs">'
      +         '<div class="details-label">Tipo</div>'
      +         '<div class="details-value">' + escapeHtml(itemType || '—') + '</div>'
      +       '</div>'
      +     '</div>'
      +   '</td>'
      + '</tr>';
  });

  html += '</tbody></table></div>';
  document.getElementById('product-container').innerHTML = html;

  // --------- DROPDOWN TOGGLE ---------
  document.querySelectorAll('[data-toggle-row]').forEach(function(btn) {
    const id = btn.getAttribute('data-toggle-row');
    const details = document.querySelector('[data-details="' + id + '"]');
    
    // Expandir automaticamente produtos carregados de versão
    if (details && btn.getAttribute('aria-expanded') === 'true') {
      details.style.display = '';
    }
    
    btn.addEventListener('click', function() {
      if (!details) return;

      const isOpen = details.style.display !== 'none';
      details.style.display = isOpen ? 'none' : '';
      this.textContent = isOpen ? '+' : '–';
      this.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
    });
  });
  
  // Garantir que produtos carregados de versão estejam expandidos após renderização
  setTimeout(function() {
    document.querySelectorAll('[data-toggle-row]').forEach(function(btn) {
      const id = btn.getAttribute('data-toggle-row');
      const details = document.querySelector('[data-details="' + id + '"]');
      const selected = (window.AppState && window.AppState.SELECTED_PRODUCTS && window.AppState.SELECTED_PRODUCTS[id]) ||
                       (window.SELECTED_PRODUCTS && window.SELECTED_PRODUCTS[id]);
      
      if (selected && selected.LOADED_FROM_VERSION && details) {
        details.style.display = '';
        btn.textContent = '–';
        btn.setAttribute('aria-expanded', 'true');
        console.log("[Produtos] Produto expandido após timeout:", id);
      }
    });
  }, 100);

  // --------- LISTENERS ---------
  document.querySelectorAll('[data-product-id]').forEach(function(chk) {
    chk.addEventListener('change', function() {
      const id = this.getAttribute('data-product-id');
      syncProductRowFromInputs(id, this.checked);
      if (typeof renderGroupSummary === 'function') renderGroupSummary();

      const tr = document.querySelector('tr[data-row="' + id + '"]');
      if (tr) tr.classList.toggle('is-selected', this.checked);
    });
  });

  document.querySelectorAll('[data-cost-for]').forEach(function(inp) {
    inp.addEventListener('input', function() {
      const id = this.getAttribute('data-cost-for');
      recalcFromCostOrFactor(id);
      const c = document.querySelector('[data-product-id="' + id + '"]');
      syncProductRowFromInputs(id, c && c.checked);
      if (typeof renderGroupSummary === 'function') renderGroupSummary();
    });

    inp.addEventListener('blur', function() {
      const id = this.getAttribute('data-cost-for');
      const currSel = document.querySelector('[data-currency-for="' + id + '"]');
      const currVal = currSel ? currSel.value : 'BRL';
      const num = normalizeNumber(this.value);
      this.value = formatByCurrency(num, currVal);
    });
  });

  document.querySelectorAll('[data-factor-for]').forEach(function(inp) {
    inp.addEventListener('input', function() {
      const id = this.getAttribute('data-factor-for');
      recalcFromCostOrFactor(id);
      const c = document.querySelector('[data-product-id="' + id + '"]');
      syncProductRowFromInputs(id, c && c.checked);
      if (typeof renderGroupSummary === 'function') renderGroupSummary();
    });
  });

  document.querySelectorAll('[data-sale-for]').forEach(function(inp) {
    inp.addEventListener('input', function() {
      const id = this.getAttribute('data-sale-for');
      recalcFromSale(id);
      const c = document.querySelector('[data-product-id="' + id + '"]');
      syncProductRowFromInputs(id, c && c.checked);
      if (typeof renderGroupSummary === 'function') renderGroupSummary();
    });

    inp.addEventListener('blur', function() {
      const id = this.getAttribute('data-sale-for');
      const currSel = document.querySelector('[data-currency-for="' + id + '"]');
      const currVal = currSel ? currSel.value : 'BRL';
      const num = normalizeNumber(this.value);
      this.value = formatByCurrency(num, currVal);
    });
  });

  document.querySelectorAll('[data-qty-for],[data-group-for],[data-currency-for]').forEach(function(inp) {
    const handler = function() {
      const id = this.getAttribute('data-qty-for')
        || this.getAttribute('data-group-for')
        || this.getAttribute('data-currency-for');

      if (this.hasAttribute('data-currency-for')) {
        const currVal = this.value;

        const costInput = document.querySelector('[data-cost-for="' + id + '"]');
        const saleInput = document.querySelector('[data-sale-for="' + id + '"]');
        const commInput = document.querySelector('[data-commission-for="' + id + '"]');

        if (costInput) {
          const costNum = normalizeNumber(costInput.value);
          costInput.value = formatByCurrency(costNum, currVal);
        }
        if (saleInput) {
          const saleNum = normalizeNumber(saleInput.value);
          saleInput.value = formatByCurrency(saleNum, currVal);
        }
        if (commInput) {
          const commNum = normalizeNumber(commInput.value);
          commInput.value = formatByCurrency(commNum, currVal);
        }
      }

      // ao mudar moeda/qtd/grupo, recalcula com a conta do cliente
      if (this.hasAttribute('data-currency-for') || this.hasAttribute('data-qty-for') || this.hasAttribute('data-group-for')) {
        recalcFromCostOrFactor(id);
      }

      const c = document.querySelector('[data-product-id="' + id + '"]');
      syncProductRowFromInputs(id, c && c.checked);
      if (typeof renderGroupSummary === 'function') renderGroupSummary();
    };

    inp.addEventListener('input', handler);
    inp.addEventListener('change', handler);
  });
}

// helper simples pra evitar quebrar HTML se vier texto com "<" etc.
function escapeHtml(str) {
  const s = String(str ?? '');
  return s
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&#039;');
}

// -----------------------------------------
// RECALCS
// -----------------------------------------
function recalcFromCostOrFactor(id) {
  const costInput   = document.querySelector('[data-cost-for="' + id + '"]');
  const factorInput = document.querySelector('[data-factor-for="' + id + '"]');
  if (!costInput || !factorInput) return;

  const costVal   = normalizeNumber(costInput.value);
  const factorVal = normalizeNumber(factorInput.value || DEFAULT_FACTOR);

  const currSel = document.querySelector('[data-currency-for="' + id + '"]');
  const currVal = currSel ? currSel.value : 'BRL';

  const saleVal = costVal * (factorVal || DEFAULT_FACTOR);

  const ebRate = getEbRateByClient();
  const calc   = calcLucroEMargem_fromCostSale(costVal, saleVal, ebRate);
  const margem = calc.margemPercent;

  const com = calcCommission_fromMarginSale(margem, saleVal);
  const ratePercent     = com.ratePercent;
  const commissionValue = com.commissionValue;

  const saleInput   = document.querySelector('[data-sale-for="' + id + '"]');
  const marginInput = document.querySelector('[data-margin-isento-for="' + id + '"]');
  const commissionInput = document.querySelector('[data-commission-for="' + id + '"]');

  if (saleInput) saleInput.value = formatByCurrency(saleVal, currVal);

  if (marginInput) {
    marginInput.dataset.marginIsentoVal    = margem.toFixed(2);
    marginInput.dataset.marginNaoIsentoVal = margem.toFixed(2);
    marginInput.value = margem.toFixed(2);
  }

  if (commissionInput) {
    commissionInput.value = formatByCurrency(commissionValue, currVal);
    commissionInput.title = 'Comissão ' + ratePercent.toFixed(1) + '%';
  }
}

function recalcFromSale(id) {
  const costInput = document.querySelector('[data-cost-for="' + id + '"]');
  const saleInput = document.querySelector('[data-sale-for="' + id + '"]');
  if (!costInput || !saleInput) return;

  const costVal = normalizeNumber(costInput.value);
  const saleVal = normalizeNumber(saleInput.value);

  const currSel = document.querySelector('[data-currency-for="' + id + '"]');
  const currVal = currSel ? currSel.value : 'BRL';

  const ebRate = getEbRateByClient();
  const calc   = calcLucroEMargem_fromCostSale(costVal, saleVal, ebRate);
  const margem = calc.margemPercent;

  const com = calcCommission_fromMarginSale(margem, saleVal);
  const ratePercent     = com.ratePercent;
  const commissionValue = com.commissionValue;

  const marginInput = document.querySelector('[data-margin-isento-for="' + id + '"]');
  const commissionInput = document.querySelector('[data-commission-for="' + id + '"]');

  saleInput.value = formatByCurrency(saleVal, currVal);

  if (marginInput) {
    marginInput.dataset.marginIsentoVal    = margem.toFixed(2);
    marginInput.dataset.marginNaoIsentoVal = margem.toFixed(2);
    marginInput.value = margem.toFixed(2);
  }

  if (commissionInput) {
    commissionInput.value = formatByCurrency(commissionValue, currVal);
    commissionInput.title = 'Comissão ' + ratePercent.toFixed(1) + '%';
  }
}

// -----------------------------------------
// SYNC SELECTED
// -----------------------------------------
function syncProductRowFromInputs(id, checked) {
  const S = window.AppState;
  const F = window.PRODUCT_CUSTOM_FIELDS || {};

  const product = (S.ALL_PRODUCTS || []).find(function(x) { return x.ID == id; });
  if (!product) return;

  const costVal   = normalizeNumber((document.querySelector('[data-cost-for="' + id + '"]') || {}).value);
  const factorVal = normalizeNumber((document.querySelector('[data-factor-for="' + id + '"]') || {}).value || DEFAULT_FACTOR);
  const saleVal   = normalizeNumber(
    (document.querySelector('[data-sale-for="' + id + '"]') || {}).value
    || (costVal * (factorVal || DEFAULT_FACTOR))
  );

  const marginInput = document.querySelector('[data-margin-isento-for="' + id + '"]');
  let marginVal = '0';
  if (marginInput) marginVal = marginInput.value || marginInput.dataset.marginIsentoVal || '0';

  const qtyVal   = normalizeNumber((document.querySelector('[data-qty-for="' + id + '"]') || {}).value || '1');
  const currSel  = document.querySelector('[data-currency-for="' + id + '"]');
  const currVal  = currSel ? currSel.value : (product.CURRENCY_ID || 'BRL');
  const groupSel = document.querySelector('[data-group-for="' + id + '"]');
  const groupVal = groupSel ? groupSel.value : 'Sem grupo';

  const margemNum = Number(marginVal) || 0;
  const com = calcCommission_fromMarginSale(margemNum, saleVal);
  const ratePercent     = com.ratePercent;
  const commissionValue = com.commissionValue;

  if (checked) {
    const itemType = inferItemTypeFromProduct(product);

    const productData = {
      ID: id,
      NAME: product.NAME,
      PRICE: saleVal,
      SALE: saleVal,
      CURRENCY_ID: currVal,
      QUANTITY: qtyVal,

      PARTNUMBER: F.PARTNUMBER ? getProductUF(product, F.PARTNUMBER) : '',
      NCM:        F.NCM ? getProductUF(product, F.NCM) : '',

      COST: costVal,
      FACTOR: factorVal,

      MARGEM: marginVal,
      MARGIN: marginVal,

      // compat
      MARGEM_ISENTO: marginVal,
      MARGEM_NAO_ISENTO: marginVal,

      EB_RATE: getEbRateByClient(),

      COMMISSION_RATE: ratePercent,
      COMMISSION: commissionValue,

      GROUP: groupVal,
      ITEM_TYPE: itemType
    };
    
    S.SELECTED_PRODUCTS[id] = productData;
    
    // Sincronizar com variável global também
    if (window.SELECTED_PRODUCTS) {
      window.SELECTED_PRODUCTS[id] = productData;
    }
  } else {
    delete S.SELECTED_PRODUCTS[id];
    
    // Sincronizar com variável global também
    if (window.SELECTED_PRODUCTS) {
      delete window.SELECTED_PRODUCTS[id];
    }
  }

  if (typeof window.emitAppChange === 'function') window.emitAppChange('products');
}
