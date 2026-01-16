// js/fornecedor.js
/**
 * Gerencia a etapa de seleção e consulta de fornecedor (distribuidor)
 * Consulta CNPJ via API do Hub do Desenvolvedor (através do backend) e armazena dados
 */

(function () {
  'use strict';

  // Estado global do fornecedor
  window.FORNECEDOR_DATA = window.FORNECEDOR_DATA || null;

  /**
   * Formata CNPJ para exibição
   */
  function formatCNPJ(cnpj) {
    const clean = sanitizeCNPJ(cnpj);
    if (clean.length !== 14) return cnpj;
    return clean.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
  }

  /**
   * Consulta CNPJ do fornecedor (distribuidor) via API do Hub do Desenvolvedor
   */
  function consultarFornecedorCNPJ() {
    const statusEl = document.getElementById('fornecedor-status');
    const cnpjInput = document.getElementById('fornecedor-cnpj');
    const dadosContainer = document.getElementById('fornecedor-dados');
    
    if (!statusEl || !cnpjInput || !dadosContainer) {
      console.error('Elementos do formulário de fornecedor não encontrados');
      return;
    }

    const cnpjRaw = cnpjInput.value;
    const cnpj = sanitizeCNPJ(cnpjRaw);

    if (cnpj.length !== 14) {
      statusEl.style.color = '#c62828';
      statusEl.innerText = 'CNPJ inválido. Informe 14 dígitos.';
      dadosContainer.style.display = 'none';
      window.FORNECEDOR_DATA = null;
      return;
    }

    statusEl.style.color = '#666';
    statusEl.innerText = 'Consultando CNPJ do fornecedor...';
    dadosContainer.style.display = 'none';

    console.log("═══════════════════════════════════════════════════════");
    console.log("[FORNECEDOR] Consultando CNPJ via backend");
    console.log("[FORNECEDOR] URL do backend:", GOV_CNPJ_BACKEND_URL);
    console.log("[FORNECEDOR] CNPJ consultado:", cnpj);
    console.log("[FORNECEDOR] Payload:", { cnpj });
    console.log("═══════════════════════════════════════════════════════");
    
    postJSON(GOV_CNPJ_BACKEND_URL, { cnpj }, function(err, json) {
      if (err) {
        statusEl.style.color = '#c62828';
        statusEl.innerText = 'Erro ao consultar CNPJ: ' + err;
        window.FORNECEDOR_DATA = null;
        return;
      }

      if (json.error) {
        statusEl.style.color = '#c62828';
        statusEl.innerText = 'Erro retornado pela API: ' + json.error;
        window.FORNECEDOR_DATA = null;
        return;
      }

      const data = json.data || json;
      
      // Armazenar dados do fornecedor
      window.FORNECEDOR_DATA = {
        cnpj: data.cnpj || cnpj,
        razao_social: data.razao_social || '',
        nome_fantasia: data.nome_fantasia || '',
        ie: data.ie || null,
        isento_icms: data.isento_icms || (data.ie ? false : true),
        cep: data.cep || '',
        logradouro: data.logradouro || '',
        numero: data.numero || '',
        complemento: data.complemento || '',
        bairro: data.bairro || '',
        municipio: data.municipio || '',
        uf: data.uf || '',
        telefone1: data.telefone1 || '',
        telefone2: data.telefone2 || '',
        email: data.email || '',
        natureza_juridica: data.natureza_juridica || '',
        situacao: data.situacao || '',
        capital_social: data.capital_social || ''
      };

      // Preencher campos na interface
      preencherDadosFornecedor(window.FORNECEDOR_DATA);
      
      statusEl.style.color = '#2e7d32';
      statusEl.innerText = 'Dados do fornecedor carregados com sucesso!';
      dadosContainer.style.display = 'block';
    });
  }

  /**
   * Preenche os campos da interface com os dados do fornecedor
   */
  function preencherDadosFornecedor(data) {
    if (!data) return;

    setText('fornecedor-razao-social', data.razao_social || '—');
    setText('fornecedor-nome-fantasia', data.nome_fantasia || '—');
    setText('fornecedor-cnpj-display', formatCNPJ(data.cnpj) || '—');
    // Mostrar IE se existir, senão mostrar "Isento" se for isento, senão "—"
    const ieDisplay = data.ie ? data.ie : (data.isento_icms ? 'Isento' : '—');
    setText('fornecedor-ie', ieDisplay);
    
    // Montar endereço completo
    const enderecoParts = [];
    if (data.logradouro) enderecoParts.push(data.logradouro);
    if (data.numero) enderecoParts.push('nº ' + data.numero);
    if (data.complemento) enderecoParts.push(data.complemento);
    if (data.bairro) enderecoParts.push(data.bairro);
    const enderecoCompleto = enderecoParts.length > 0 ? enderecoParts.join(', ') : '—';
    setText('fornecedor-endereco', enderecoCompleto);
    
    // Cidade / UF
    const cidadeUF = [];
    if (data.municipio) cidadeUF.push(data.municipio);
    if (data.uf) cidadeUF.push(data.uf);
    setText('fornecedor-cidade-uf', cidadeUF.length > 0 ? cidadeUF.join(' / ') : '—');
    
    setText('fornecedor-cep', data.cep ? formatCNPJ(data.cep).replace(/^(\d{5})(\d{3})$/, '$1-$2') : '—');
    
    const telefone = data.telefone1 || data.telefone2 || '';
    setText('fornecedor-telefone', telefone || '—');
    setText('fornecedor-email', data.email || '—');
  }

  /**
   * Limpa os dados do fornecedor
   */
  function limparFornecedor() {
    window.FORNECEDOR_DATA = null;
    const cnpjInput = document.getElementById('fornecedor-cnpj');
    const statusEl = document.getElementById('fornecedor-status');
    const dadosContainer = document.getElementById('fornecedor-dados');
    
    if (cnpjInput) cnpjInput.value = '';
    if (statusEl) statusEl.innerText = '';
    if (dadosContainer) dadosContainer.style.display = 'none';
  }

  /**
   * Inicializa eventos do formulário de fornecedor
   */
  function initFornecedorEvents() {
    const btnConsultar = document.getElementById('btn-consultar-fornecedor');
    const cnpjInput = document.getElementById('fornecedor-cnpj');

    if (btnConsultar) {
      btnConsultar.addEventListener('click', consultarFornecedorCNPJ);
    }

    if (cnpjInput) {
      // Permitir consulta ao pressionar Enter
      cnpjInput.addEventListener('keyup', function(e) {
        if (e.key === 'Enter') {
          consultarFornecedorCNPJ();
        }
      });

      // Máscara de CNPJ
      cnpjInput.addEventListener('input', function(e) {
        let value = e.target.value.replace(/\D/g, '');
        if (value.length <= 14) {
          value = value.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
          e.target.value = value;
        }
      });
    }
  }

  // Inicializar quando o DOM estiver pronto
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFornecedorEvents);
  } else {
    initFornecedorEvents();
  }

  // Exportar funções globais se necessário
  window.consultarFornecedorCNPJ = consultarFornecedorCNPJ;
  window.limparFornecedor = limparFornecedor;
  window.preencherDadosFornecedor = preencherDadosFornecedor;

})();



