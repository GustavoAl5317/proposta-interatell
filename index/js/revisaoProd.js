// js/steps/step3-review-table.js

// Expor a função globalmente
window.getAllSelectedItemsForFinalSpecs = function getAllSelectedItemsForFinalSpecs() {
  const S = window.AppState || {};
  const items = [];

  // Buscar produtos de ambos os lugares (AppState e variável global)
  const products = S.SELECTED_PRODUCTS || window.SELECTED_PRODUCTS || {};
  const servicesCat = S.SELECTED_SERVICES_CATALOG || window.SELECTED_SERVICES_CATALOG || {};
  const manual = S.MANUAL_SERVICES || window.MANUAL_SERVICES || [];

  // Adicionar produtos
  Object.keys(products).forEach(function(id){
    const prod = products[id];
    if (prod) {
      items.push({ id, isService:false, ref: prod });
    }
  });

  // Adicionar serviços do catálogo
  Object.keys(servicesCat).forEach(function(id){
    const s = servicesCat[id];
    if (s) {
      if (!s.ITEM_TYPE) s.ITEM_TYPE = 'SRV';
      if (!s.BILLING_PLACE && typeof getBillingPlaceByType === 'function') {
        s.BILLING_PLACE = getBillingPlaceByType(s.ITEM_TYPE, s.CURRENCY_ID || 'BRL');
      }
      items.push({ id: 'svc-' + id, isService:true, ref: s });
    }
  });

  // Adicionar serviços manuais
  manual.forEach(function(s, idx){
    if (s) {
      if (!s.ITEM_TYPE) s.ITEM_TYPE = 'SRV';
      if (!s.BILLING_PLACE && typeof getBillingPlaceByType === 'function') {
        s.BILLING_PLACE = getBillingPlaceByType(s.ITEM_TYPE, s.CURRENCY_ID || 'BRL');
      }
      items.push({ id: 'manual-' + idx, isService:true, ref: s });
    }
  });

  return items;
};

function renderStep3ReviewTable(){
  const container = document.getElementById('final-specs-container');
  if (!container) return;

  const items = getAllSelectedItemsForFinalSpecs();

  if (!items.length) {
    container.innerHTML = '<p style="font-size:12px;color:#777;">Nenhum item selecionado em Produtos/Serviços.</p>';
    return;
  }

  let html = ''
    + '<div class="final-specs-wrapper" style="overflow-x:auto;">'
    +   '<table class="final-specs-table" style="width:100%;border-collapse:collapse;font-size:12px;">'
    +     '<thead>'
    +       '<tr style="background:#f5f6fb;">'
    +         '<th style="padding:6px 8px;border-bottom:1px solid #e2e6f3;text-align:left;">Grupo</th>'
    +         '<th style="padding:6px 8px;border-bottom:1px solid #e2e6f3;text-align:left;">Descrição</th>'
    +         '<th style="padding:6px 8px;border-bottom:1px solid #e2e6f3;text-align:right;">Qtd</th>'
    +         '<th style="padding:6px 8px;border-bottom:1px solid #e2e6f3;text-align:center;">Tipo</th>'
    +         '<th style="padding:6px 8px;border-bottom:1px solid #e2e6f3;text-align:left;">Local de Faturamento</th>'
    +       '</tr>'
    +     '</thead>'
    +     '<tbody>';

  items.forEach(function(item){
    const r = item.ref;
    if (!r.ITEM_TYPE) r.ITEM_TYPE = item.isService ? 'SRV' : 'HW';
    if (!r.BILLING_PLACE) r.BILLING_PLACE = getBillingPlaceByType(r.ITEM_TYPE, r.CURRENCY_ID || 'BRL');

    const group = r.GROUP || 'Sem grupo';
    const desc  = r.NAME || r.DESCRIPTION || '';
    const qty   = Number(r.QUANTITY || 1);
    const cur   = (r.CURRENCY_ID || 'BRL').toUpperCase();

    html += ''
      + '<tr style="border-bottom:1px solid #f0f2f7;">'
      +   '<td style="padding:6px 8px;white-space:nowrap;">'+group+'</td>'
      +   '<td style="padding:6px 8px;min-width:220px;">'+desc+'</td>'
      +   '<td style="padding:6px 8px;text-align:right;">'+qty+'</td>'
      +   '<td style="padding:6px 8px;text-align:center;">'
      +     '<span style="display:inline-flex;align-items:center;padding:3px 8px;border:1px solid #dfe3f0;background:#f7f8fc;border-radius:999px;font-size:11.5px;">'
      +       (r.ITEM_TYPE)+' ('+cur+')'
      +     '</span>'
      +   '</td>'
      +   '<td style="padding:6px 8px;">'
      +     '<span style="display:inline-flex;align-items:center;padding:3px 8px;border:1px solid #dfe3f0;background:#f7f8fc;border-radius:999px;font-size:11.5px;">'
      +       r.BILLING_PLACE
      +     '</span>'
      +   '</td>'
      + '</tr>';
  });

  html += '</tbody></table></div>';
  container.innerHTML = html;
}

// re-render automático quando produtos mudarem
document.addEventListener('app:changed', function(e){
  if (e.detail && e.detail.source === 'products') {
    renderStep3ReviewTable();
  }
});
