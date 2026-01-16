// js/lists.js

function loadListFields(cb){
  BX24.callMethod('lists.field.get',{ IBLOCK_TYPE_ID:'lists', IBLOCK_ID: LIST_ID }, function(res){
    if(res.error()){ 
      console.warn('[Lista] Erro ao ler campos da lista:', res.error()); 
      if(cb) cb(); 
      return; 
    }
    const fieldsObj=res.data(); 
    const map={};
    
    console.log('[Lista] Carregando campos da lista (ID: ' + LIST_ID + ')');
    console.log('[Lista] Estrutura recebida:', fieldsObj);
    
    for(const key in fieldsObj){
      const f=fieldsObj[key];
      if(f && f.NAME && f.FIELD_ID){
        map[f.NAME]=f.FIELD_ID;
        map[f.FIELD_ID]=f.FIELD_ID;
      }
    }
    
    LIST_FIELD_CODES=map;
    console.log('[Lista] Campos mapeados:', map);
    console.log('[Lista] Total de campos encontrados:', Object.keys(map).length / 2); // Dividido por 2 porque cada campo tem 2 entradas (NAME e FIELD_ID)
    
    if(cb) cb();
  });
}

// Carrega campos da lista de versionamento (ID: 59)
function loadVersionListFields(cb) {
  // Tenta pegar VERSION_LIST_ID de várias fontes
  const versionListId = (typeof VERSION_LIST_ID !== 'undefined' ? VERSION_LIST_ID : null) 
    || window.VERSION_LIST_ID 
    || 59;
  
  console.log('[Lista Versionamento] Usando LIST_ID:', versionListId);
  
  BX24.callMethod('lists.field.get', {
    IBLOCK_TYPE_ID: 'lists',
    IBLOCK_ID: versionListId
  }, function(res) {
    if(res.error()) {
      console.warn('[Lista Versionamento] Erro ao ler campos da lista:', res.error());
      if(cb) cb();
      return;
    }
    
    const fieldsObj = res.data();
    const map = {};
    
    console.log('[Lista Versionamento] Carregando campos da lista (ID: ' + versionListId + ')');
    console.log('[Lista Versionamento] Estrutura recebida:', fieldsObj);
    
    for(const key in fieldsObj) {
      const f = fieldsObj[key];
      if(f && f.NAME && f.FIELD_ID) {
        map[f.NAME] = f.FIELD_ID;
        map[f.FIELD_ID] = f.FIELD_ID;
      }
    }
    
    // Armazena em uma variável separada ou mescla com LIST_FIELD_CODES
    window.VERSION_LIST_FIELD_CODES = map;
    console.log('[Lista Versionamento] Campos mapeados:', map);
    console.log('[Lista Versionamento] Total de campos encontrados:', Object.keys(map).length / 2);
    
    // Mescla com LIST_FIELD_CODES para compatibilidade
    if (window.LIST_FIELD_CODES) {
      Object.assign(window.LIST_FIELD_CODES, map);
      console.log('[Lista Versionamento] Campos mesclados com LIST_FIELD_CODES');
    }
    
    if(cb) cb();
  });
}

/**
 * Função de debug para inspecionar a lista completa
 * Use no console: window.debugLista()
 */
window.debugLista = function() {
  console.group('🔍 [DEBUG] Informações da Lista (ID: ' + LIST_ID + ')');
  
  // Carregar campos
  BX24.callMethod('lists.field.get', { 
    IBLOCK_TYPE_ID: 'lists', 
    IBLOCK_ID: LIST_ID 
  }, function(res) {
    if (res.error()) {
      console.error('❌ Erro ao buscar campos:', res.error());
      console.groupEnd();
      return;
    }
    
    const fieldsObj = res.data();
    console.log('📋 Estrutura completa dos campos:', fieldsObj);
    
    // Mapear campos
    const map = {};
    const fieldsArray = [];
    
    for (const key in fieldsObj) {
      const f = fieldsObj[key];
      if (f && f.NAME && f.FIELD_ID) {
        map[f.NAME] = f.FIELD_ID;
        map[f.FIELD_ID] = f.FIELD_ID;
        fieldsArray.push({
          NAME: f.NAME,
          FIELD_ID: f.FIELD_ID,
          TYPE: f.TYPE || f.type || 'N/A',
          CODE: f.CODE || f.code || 'N/A',
          REQUIRED: f.REQUIRED || f.required || false,
          MULTIPLE: f.MULTIPLE || f.multiple || false
        });
      }
    }
    
    console.log('📊 Campos encontrados (' + fieldsArray.length + '):');
    console.table(fieldsArray);
    
    console.log('🗺️ Mapeamento atual (LIST_FIELD_CODES):');
    console.log(LIST_FIELD_CODES);
    
    // Verificar campos esperados
    const expectedFields = [
      'NEGOCIO', 'PRODUTO', 'VALOR_CUSTO', 'VALOR_VENDA', 'QTD', 'MARGEM',
      'QUOTE', 'NEGOCIO_ID', 'NOME_PRODUTO', 'MOEDA', 'GRUPO', 
      'UF_FATURAMENTO', 'ISENTO_ICMS', 'TIPO_ITEM'
    ];
    
    console.log('✅ Campos esperados vs encontrados:');
    const missingFields = [];
    expectedFields.forEach(function(fieldName) {
      const found = map[fieldName];
      if (found) {
        console.log('  ✅ ' + fieldName + ' → FIELD_ID: ' + found);
      } else {
        console.warn('  ❌ ' + fieldName + ' → NÃO ENCONTRADO');
        missingFields.push(fieldName);
      }
    });
    
    if (missingFields.length > 0) {
      console.warn('⚠️ Campos faltando:', missingFields);
      console.log('💡 Dica: Verifique se os nomes dos campos na lista do Bitrix24 correspondem exatamente aos nomes esperados.');
    }
    
    // Buscar alguns elementos de exemplo
    BX24.callMethod('lists.element.get', {
      IBLOCK_TYPE_ID: 'lists',
      IBLOCK_ID: LIST_ID,
      ELEMENT_ID: 1 // Tentar pegar o primeiro elemento
    }, function(elemRes) {
      if (!elemRes.error() && elemRes.data()) {
        console.log('📦 Exemplo de elemento salvo:');
        console.log(elemRes.data());
      }
      
      console.groupEnd();
    });
  });
};

function listarTemplates(){
  BX24.callMethod('crm.documentgenerator.template.list', {}, function(res){
    if(res.error()){ alert(res.error()); return; }
    const templates=res.data().templates||[];
    var msg = "Templates:\n\n";
    templates.forEach(function(t){
      msg += t.id+" - "+t.name+"\n";
    });
    alert(msg);
  });
}

// Função de debug para verificar campos da lista de versionamento
window.debugVersionList = function() {
  const versionListId = (typeof VERSION_LIST_ID !== 'undefined' ? VERSION_LIST_ID : null) 
    || window.VERSION_LIST_ID 
    || 59;
  
  console.group('🔍 [DEBUG] Lista de Versionamento (ID: ' + versionListId + ')');
  
  BX24.callMethod('lists.field.get', {
    IBLOCK_TYPE_ID: 'lists',
    IBLOCK_ID: versionListId
  }, function(res) {
    if (res.error()) {
      console.error('❌ Erro ao buscar campos:', res.error());
      console.groupEnd();
      return;
    }
    
    const fieldsObj = res.data();
    console.log('📋 Estrutura completa dos campos:', fieldsObj);
    
    const map = {};
    const fieldsArray = [];
    const expectedFields = ['DEAL_ID', 'QUOTE_ID', 'VERSAO', 'ALTERACAO', 'AUTOR_NOME', 'DATA'];
    
    for (const key in fieldsObj) {
      const f = fieldsObj[key];
      if (f && f.NAME && f.FIELD_ID) {
        map[f.NAME] = f.FIELD_ID;
        map[f.FIELD_ID] = f.FIELD_ID;
        fieldsArray.push({
          NAME: f.NAME,
          FIELD_ID: f.FIELD_ID,
          TYPE: f.TYPE || f.type || 'N/A',
          REQUIRED: f.REQUIRED || f.required || false
        });
      }
    }
    
    console.log('📊 Campos encontrados (' + fieldsArray.length + '):');
    console.table(fieldsArray);
    
    console.log('✅ Campos esperados vs encontrados:');
    expectedFields.forEach(function(fieldName) {
      const found = map[fieldName];
      if (found) {
        console.log('  ✅ ' + fieldName + ' → FIELD_ID: ' + found);
      } else {
        console.warn('  ❌ ' + fieldName + ' → NÃO ENCONTRADO');
      }
    });
    
    console.log('🗺️ Mapeamento atual (VERSION_LIST_FIELD_CODES):');
    console.log(window.VERSION_LIST_FIELD_CODES || 'Não carregado');
    
    console.groupEnd();
  });
};
