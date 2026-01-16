// js/main.js

(function(){

  function appInit(){
    try {
      // Carrega campos da lista e usuário atual (se BX24 existir)
      if (typeof BX24 !== 'undefined' && BX24.callMethod) {
        loadListFields(function(){
          // Carrega também os campos da lista de versionamento
          if (typeof loadVersionListFields === 'function') {
            loadVersionListFields(function(){
              console.log('[App] Campos de ambas as listas carregados');
            });
          }
          
          BX24.callMethod('user.current', {}, function(resUser){
            const userInfoEl = document.getElementById('user-info');

            if(resUser.error()){
              if (userInfoEl) {
                userInfoEl.innerText='Erro ao obter usuário: '+resUser.error();
              }
              if (typeof loadDeals === 'function') {
                loadDeals('');
              } else if (typeof window.loadDeals === 'function') {
                window.loadDeals('');
              } else {
                console.error('loadDeals não está disponível');
              }
              return;
            }

            CURRENT_USER = resUser.data();
            if (userInfoEl) {
              userInfoEl.innerText =
                'Logado como: ' + CURRENT_USER.NAME + ' ' + (CURRENT_USER.LAST_NAME || '') + ' (ID ' + CURRENT_USER.ID + ')';
            }
            if (typeof loadDeals === 'function') {
              loadDeals('');
            } else if (typeof window.loadDeals === 'function') {
              window.loadDeals('');
            } else {
              console.error('loadDeals não está disponível');
            }
          });
        });
      } else {
        // Sem BX24 -> você consegue testar o front localmente sem crash
        const userInfoEl = document.getElementById('user-info');
        if (userInfoEl) userInfoEl.innerText = 'Modo teste (BX24 não disponível)';
      }

      // ========== BUSCA DE NEGÓCIO ==========
      const btnSearch = document.getElementById('btn-search');
      const inputSearchDeal = document.getElementById('search-deal');

      if (btnSearch && inputSearchDeal) {
        btnSearch.addEventListener('click', function(){
          if (typeof loadDeals === 'function') {
            loadDeals(inputSearchDeal.value);
          }
        });
        inputSearchDeal.addEventListener('keyup', function(e){
          if(e.key==='Enter' && typeof loadDeals === 'function') {
            loadDeals(this.value);
          }
        });
      }

      // ========== PRODUTOS ==========
      const btnLoadProducts = document.getElementById('btn-load-products');
      const inputProductSearch = document.getElementById('product-search');
      const btnLoadMoreProducts = document.getElementById('btn-load-more-products');

      if (btnLoadProducts && inputProductSearch && typeof loadProducts === 'function') {
        btnLoadProducts.addEventListener('click', function(){
          const searchText = inputProductSearch.value || '';
          PRODUCT_SEARCH_TEXT = searchText;
          // Sincronizar com AppState
          if (window.AppState) {
            window.AppState.PRODUCT_SEARCH_TEXT = searchText;
          }
          loadProducts(true);
        });
        inputProductSearch.addEventListener('keyup', function(e){
          if(e.key==='Enter'){
            const searchText = this.value || '';
            PRODUCT_SEARCH_TEXT = searchText;
            // Sincronizar com AppState
            if (window.AppState) {
              window.AppState.PRODUCT_SEARCH_TEXT = searchText;
            }
            loadProducts(true);
          }
        });
      }

      if (btnLoadMoreProducts && typeof loadProducts === 'function') {
        btnLoadMoreProducts.addEventListener('click', function(){
          loadProducts(false);
        });
      }

      // ========== SERVIÇOS ==========
      const btnLoadServices = document.getElementById('btn-load-services');
      const inputServiceSearch = document.getElementById('service-search');

      if (btnLoadServices && inputServiceSearch && typeof loadServices === 'function') {
        btnLoadServices.addEventListener('click', function(){
          SERVICE_SEARCH_TEXT = inputServiceSearch.value || '';
          window.SERVICE_SEARCH_TEXT = SERVICE_SEARCH_TEXT;
          loadServices(true);
        });
        inputServiceSearch.addEventListener('keyup', function(e){
          if(e.key==='Enter'){
            SERVICE_SEARCH_TEXT = this.value || '';
            window.SERVICE_SEARCH_TEXT = SERVICE_SEARCH_TEXT;
            loadServices(true);
          }
        });
      }

      // ========== DOCUMENTOS (QUOTE / DOC) ==========
      const btnGenerate = document.getElementById('btn-generate');
      if (btnGenerate) {
        if (typeof generateQuote === 'function') {
          btnGenerate.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('Botão gerar proposta clicado');
            try {
              generateQuote();
            } catch (error) {
              console.error('Erro ao chamar generateQuote:', error);
              alert('Erro ao gerar proposta: ' + error.message);
            }
          });
          console.log('Botão gerar proposta vinculado com sucesso');
        } else {
          console.error('Função generateQuote não encontrada');
        }
      } else {
        console.warn('Botão btn-generate não encontrado no DOM');
      }

      const btnListTemplates = document.getElementById('btn-list-templates');
      if (btnListTemplates && typeof listarTemplates === 'function') {
        btnListTemplates.addEventListener('click', listarTemplates);
      }

      // ========== GRUPOS ==========
      const btnAddGroup = document.getElementById('btn-add-group');
      if (btnAddGroup && typeof addNewGroupFromInput === 'function') {
        btnAddGroup.addEventListener('click', addNewGroupFromInput);
      }
      if (typeof renderGroupChips === 'function') {
        renderGroupChips();
      }

      // ========== WIZARD ==========
      if (typeof bindWizardNav === 'function') {
        bindWizardNav();
      }

      // ========== TABS: Wizard x Cadastro Cliente ==========
      const tabWizard = document.getElementById('tab-btn-wizard');
      const tabCadastro = document.getElementById('tab-btn-cadastro');
      const stepperEl = document.getElementById('stepper');
      const cadastroSection = document.getElementById('cadastro-cliente-section');

      function showWizardTab(){
        if (tabWizard)  tabWizard.classList.add('active');
        if (tabCadastro) tabCadastro.classList.remove('active');

        if (stepperEl) stepperEl.style.display = 'flex';
        if (cadastroSection) cadastroSection.style.display = 'none';

        if (typeof showStep === 'function') {
          showStep(CURRENT_STEP || 5); // Step 5 (Versão) é o primeiro
        }
      }

      function showCadastroTab(){
        if (tabCadastro) tabCadastro.classList.add('active');
        if (tabWizard)   tabWizard.classList.remove('active');

        if (stepperEl) stepperEl.style.display = 'none';

        for (var i = 1; i <= TOTAL_STEPS; i++){
          var el = document.getElementById('step-'+i);
          if(el) el.style.display = 'none';
        }

        if (cadastroSection) cadastroSection.style.display = 'block';
      }

      if (tabWizard) {
        tabWizard.addEventListener('click', showWizardTab);
      }
      if (tabCadastro) {
        tabCadastro.addEventListener('click', showCadastroTab);
      }

      // Inicial: Wizard aberto no Step 5 (Versão)
      showWizardTab();
      // Garantir que o Step 5 seja exibido ao iniciar
      setTimeout(function() {
        if (typeof showStep === 'function') {
          showStep(5);
        }
      }, 100);

      // ========== CADASTRO DE CLIENTE ==========
      const btnCnpjConsultar = document.getElementById('btn-cnpj-consultar');
      const inputCadCnpj = document.getElementById('cad-cnpj');
      const btnCadSalvar = document.getElementById('btn-cad-salvar');
      const btnCadNovo   = document.getElementById('btn-cad-novo');
      const radioIsentoSim = document.getElementById('cad-isento-sim');
      const radioIsentoNao = document.getElementById('cad-isento-nao');

      if (btnCnpjConsultar && inputCadCnpj && typeof consultarCNPJPorGoverno === 'function') {
        btnCnpjConsultar.addEventListener('click', consultarCNPJPorGoverno);
        inputCadCnpj.addEventListener('keyup', function(e){
          if(e.key === 'Enter') consultarCNPJPorGoverno();
        });
      }

      if (btnCadSalvar && typeof salvarEmpresaNoCRM === 'function') {
        btnCadSalvar.addEventListener('click', salvarEmpresaNoCRM);
      }

      if (radioIsentoSim && typeof atualizarVisibilidadeIE === 'function') {
        radioIsentoSim.addEventListener('change', atualizarVisibilidadeIE);
      }
      if (radioIsentoNao && typeof atualizarVisibilidadeIE === 'function') {
        radioIsentoNao.addEventListener('change', atualizarVisibilidadeIE);
      }

      if (btnCadNovo && typeof resetCadastroEmpresaForm === 'function') {
        btnCadNovo.addEventListener('click', resetCadastroEmpresaForm);
      }

      if (typeof atualizarVisibilidadeIE === 'function') {
        atualizarVisibilidadeIE();
      }

    } catch (e) {
      console.error('Erro na inicialização da aplicação:', e);
      const status = document.getElementById('status-bar');
      if (status) {
        status.innerText = 'Erro na inicialização do app: ' + e.message;
      }
    }
  }

  // Se estiver dentro do Bitrix, usa BX24.init; senão, roda no DOMContentLoaded
  if (typeof BX24 !== 'undefined' && BX24.init) {
    BX24.init(appInit);
  } else {
    document.addEventListener('DOMContentLoaded', appInit);
  }

})();
