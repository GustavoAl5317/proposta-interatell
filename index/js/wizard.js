// js/wizard.js
// Ajustado: o wizard NÃO fala mais nada sobre IE / isenção / cliente.
// Quem cuida disso é SOMENTE o arquivo do cliente (step1-deal-client.js / cliente.js).

function showStep(n){
  const CO = window.CLIENT_OPTIONS || CLIENT_OPTIONS || {
    hasProducts: true,
    hasServices: true
  };
  const wantProd = CO.hasProducts !== false; // default true se não definido
  const wantSvc  = CO.hasServices !== false; // default true se não definido

  // Step 3 agora contém produtos E serviços
  const stepProd = document.querySelector('.step-products');
  if (stepProd) stepProd.style.display = (wantProd || wantSvc) ? 'flex' : 'none';

  // Steps ativos: 5 (versão - PRIMEIRO), 1, 2 (cliente/fornecedor), 3 (produtos/serviços), 4 (prazos), 6 (proposta)
  const activeSteps = [5]  // Step 5 (versão) - PRIMEIRO
    .concat([1])  // Step 1 (negócio)
    .concat([2])  // Step 2 (cliente/fornecedor)
    .concat((wantProd || wantSvc) ? [3] : [])  // Step 3 se tiver produtos OU serviços
    .concat([4])  // Step 4 (prazos)
    .concat([6]);  // Step 6 (proposta)

  if (activeSteps.indexOf(n) === -1) {
    n = activeSteps[0];
  }

  for (var i = 1; i <= TOTAL_STEPS; i++){
    var el = document.getElementById('step-'+i);
    if (!el) continue;
    el.style.display = (activeSteps.indexOf(i) > -1 && i === n) ? 'block' : 'none';
  }

  document.querySelectorAll('.step').forEach(function(el){
    const idx = Number(el.getAttribute('data-step'));
    el.classList.toggle('active', idx === n);
  });

  // Ao entrar no step 3, NÃO carregar automaticamente - só quando buscar
  if (n === 3) {
    // Inicializar containers com mensagem se estiverem vazios
    const productContainer = document.getElementById('product-container');
    if (productContainer && (!productContainer.innerHTML || productContainer.innerHTML.trim() === '—')) {
      productContainer.innerHTML = '<div class="hint">Use o campo de busca acima para carregar produtos.</div>';
    }
    
    const serviceContainer = document.getElementById('service-catalog-container');
    if (serviceContainer && (!serviceContainer.innerHTML || serviceContainer.innerHTML.trim() === '')) {
      serviceContainer.innerHTML = '<div class="hint">Use o campo de busca acima para carregar serviços.</div>';
    }
  }

  // ✅ Ao entrar no Step 2 (Cliente/Fornecedor), buscar CNPJ e atualizar com dados da API do Hub
  if (n === 2) {
    if (typeof window.onEnterStepCliente === 'function') {
      window.onEnterStepCliente();
    } else if (typeof onEnterStepCliente === 'function') {
      onEnterStepCliente();
    }
  }

  // Step 4: Prazos - renderizar campos de pagamento e prazo de entrega
  if (n === 4) {
    if (typeof window.renderStep4Prazos === 'function') {
      window.renderStep4Prazos();
    }
  }

  // Step 1: Negócio - renderizar objetivo da proposta
  if (n === 1) {
    // Renderizar objetivo no Step 1
    if (typeof window.renderStep1Objetivo === 'function') {
      window.renderStep1Objetivo();
    }
  }

  // Step 5: Versão - carregar versões existentes e campo de alteração (PRIMEIRO STEP)
  if (n === 5) {
    if (typeof window.renderStep5Versao === 'function') {
      window.renderStep5Versao();
    }
  }

  // Step 6: Revisão - revisão final (somente visual)
  if (n === 6) {
    updateReview();
    // Garante que os dados do cliente sejam atualizados antes de renderizar o step 6
    if (window.COMPANY_DATA && typeof window.prefillClientOptionsFromCompany === 'function') {
      window.prefillClientOptionsFromCompany(window.COMPANY_DATA);
    }
    // Chama a função de renderização do step 6
    if (typeof window.renderStep6Proposta === 'function') {
      window.renderStep6Proposta();
    } else if (typeof window.renderStep5FinalReview === 'function') {
      // Fallback para compatibilidade
      window.renderStep5FinalReview();
    }
  }
  CURRENT_STEP = n;
  
  // Não redirecionar automaticamente - permitir que o usuário navegue livremente
  // O Step 5 pode ser acessado mesmo sem negócio selecionado (mostra mensagem)
}

// ✅ Wizard não renderiza mais "cliente", "IE" ou "isenção".
// Se existir algum bloco "resumo do cliente" em outro arquivo, ele que atualize.
function updateClienteResumo(){
  // intencionalmente vazio
  // (mantido para compatibilidade, caso outros scripts chamem)
}

function updateReview(){
  const dealTxt = SELECTED_DEAL
    ? ('#'+SELECTED_DEAL.ID+' — '+(SELECTED_DEAL.TITLE||'-'))
    : '—';

  // Mantém apenas campos que NÃO são “fiscal/IE/isento”.
  if (document.getElementById('rev-deal'))      document.getElementById('rev-deal').innerText      = dealTxt;
  if (document.getElementById('rev-deal-value')) {
    // se você quiser, pode formatar aqui depois
    document.getElementById('rev-deal-value').innerText =
      (SELECTED_DEAL && (SELECTED_DEAL.OPPORTUNITY || SELECTED_DEAL.opportunity)) ? (SELECTED_DEAL.OPPORTUNITY || SELECTED_DEAL.opportunity) : '—';
  }

  // ❌ removido:
  // - rev-cliente
  // - rev-fat
  // - rev-isencao
  // Isso fica por conta do arquivo do cliente.
}

function bindWizardNav(){
  // STEPPER CLICKS - Permitir clicar diretamente nos ícones das etapas
  document.querySelectorAll('.stepper .step').forEach(function(stepEl){
    // O CSS já define cursor: pointer, mas garantimos aqui também
    stepEl.style.cursor = 'pointer';
    
    stepEl.addEventListener('click', function(e){
      e.preventDefault();
      e.stopPropagation();
      
      const stepNum = Number(this.getAttribute('data-step'));
      if (!isNaN(stepNum) && typeof showStep === 'function') {
        // Verificar se o step está ativo antes de navegar
        const CO = window.CLIENT_OPTIONS || CLIENT_OPTIONS || {
          hasProducts: true,
          hasServices: true
        };
        const wantProd = CO.hasProducts !== false;
        const wantSvc = CO.hasServices !== false;
        
        const activeSteps = [5, 1, 2]
          .concat((wantProd || wantSvc) ? [3] : [])
          .concat([4, 6]);
        
        if (activeSteps.indexOf(stepNum) !== -1) {
          showStep(stepNum);
        } else {
          console.log('[Stepper] Step', stepNum, 'não está disponível no momento');
        }
      }
    });
  });
  
  // NEXT
  document.querySelectorAll('.btn-next').forEach(function(b){
    b.addEventListener('click', function(){
      const currentStep = CURRENT_STEP || 1;
      const next = Number(this.getAttribute('data-next'));
      
      // Validação do Step 4 (Prazos)
      if (currentStep === 4) {
        const CO = window.CLIENT_OPTIONS || {};
        const pagamento = (CO.proposalPagamento || '').trim();
        const cnpjFaturamento = (CO.proposalCnpjFaturamento || '').trim();
        const cnpjEntrega = (CO.proposalCnpjEntrega || '').trim();
        
        let hasError = false;
        const errors = [];
        
        if (!pagamento) {
          errors.push('Forma de pagamento');
          const el = document.getElementById('proposal-pagamento');
          if (el) {
            el.style.borderColor = '#c62828';
            el.focus();
          }
          hasError = true;
        }
        
        if (!cnpjFaturamento) {
          errors.push('CNPJ de Faturamento');
          const el = document.getElementById('proposal-cnpj-faturamento');
          if (el) {
            el.style.borderColor = '#c62828';
            if (!hasError) el.focus();
          }
          hasError = true;
        }
        
        if (!cnpjEntrega) {
          errors.push('CNPJ de Entrega');
          const el = document.getElementById('proposal-cnpj-entrega');
          if (el) {
            el.style.borderColor = '#c62828';
            if (!hasError) el.focus();
          }
          hasError = true;
        }
        
        if (hasError) {
          alert('Por favor, preencha os seguintes campos obrigatórios:\n\n• ' + errors.join('\n• '));
          return;
        }
      }
      
      if (!isNaN(next)) showStep(next);
    });
  });

  // PREV
  document.querySelectorAll('.btn-prev').forEach(function(b){
    b.addEventListener('click', function(){
      const prev = Number(this.getAttribute('data-prev'));
      if (!isNaN(prev)) showStep(prev);
    });
  });

  // RESET
  const btnReset = document.getElementById('btn-reset');
  if (btnReset) {
    btnReset.addEventListener('click', function(){
      SELECTED_DEAL = null;
      COMPANY_DATA = null;

      window.CLIENT_OPTIONS = {
        faturamentoUF:'SP',
        isentoICMS:false,
        hasProducts:true,
        hasServices:true
      };
      CLIENT_OPTIONS = window.CLIENT_OPTIONS;

      SELECTED_PRODUCTS = {};
      SELECTED_SERVICES_CATALOG = {};
      MANUAL_SERVICES = [];
      window.FORNECEDOR_DATA = null;

      const previewArea = document.getElementById('preview-area');
      if (previewArea) previewArea.style.display = 'none';

      if (typeof renderManualServiceRows === 'function') renderManualServiceRows();
      if (typeof renderGroupSummary === 'function') renderGroupSummary();

      // ✅ não chama updateClienteResumo (deixa o arquivo do cliente cuidar, se precisar)
      showStep(1);
    });
  }

  // Botão "Adicionar serviço manual"
  const btnAddService = document.getElementById('btn-add-service');
  if (btnAddService && typeof addManualService === 'function') {
    btnAddService.addEventListener('click', addManualService);
  }
}
