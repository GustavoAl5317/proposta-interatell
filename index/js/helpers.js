// js/helpers.js

function normalizeNumber(v){
  if (v === null || v === undefined) return 0;

  let s = String(v).trim();
  if (!s) return 0;

  // remove tudo que não for dígito, ponto, vírgula ou sinal
  s = s.replace(/[^\d.,-]/g, '');

  const lastComma = s.lastIndexOf(',');
  const lastDot   = s.lastIndexOf('.');

  let decSep = null;

  // se tem os dois, o último que aparece é o separador decimal
  if (lastComma > -1 && lastDot > -1){
    decSep = lastComma > lastDot ? ',' : '.';
  } else if (lastComma > -1){
    decSep = ',';
  } else if (lastDot > -1){
    decSep = '.';
  }

  if (decSep){
    const thouSep = decSep === ',' ? '.' : ',';

    // remove separador de milhar
    s = s.replace(new RegExp('\\' + thouSep, 'g'), '');

    // troca separador decimal por ponto
    if (decSep === ',') s = s.replace(/,/g, '.');
  }

  const num = parseFloat(s);
  return isNaN(num) ? 0 : num;
}
function postJSON(url, data, cb){
  const xhr=new XMLHttpRequest();
  xhr.open('POST', url, true);
  xhr.setRequestHeader('Content-Type','application/json;charset=UTF-8');
  
  // Adicionar header para ngrok (se for ngrok)
  if(url.includes('ngrok')) {
    xhr.setRequestHeader('ngrok-skip-browser-warning', 'true');
  }
  
  xhr.onreadystatechange=function(){
    if(xhr.readyState===4){
      if(xhr.status===0 || (xhr.status>=200 && xhr.status<300)){
        try{ 
          const response = xhr.responseText;
          if(!response || response.trim() === '') {
            cb('Resposta vazia do servidor');
            return;
          }
          cb(null, JSON.parse(response)); 
        }
        catch(e){ cb('Erro ao parsear JSON do backend: '+e.message+'. Resposta: '+xhr.responseText.substring(0,100)); }
      } else {
        // Tratamento específico para CORS
        if(xhr.status === 0) {
          cb('Erro de CORS: O servidor não permite requisições deste domínio. Verifique as configurações CORS do backend.');
        } else {
          cb('HTTP '+xhr.status+' ao chamar backend. Resposta: '+(xhr.responseText || 'Sem resposta'));
        }
      }
    }
  };
  xhr.onerror=function(){ 
    cb('Erro de rede ao chamar backend. Verifique se o servidor está acessível e as configurações CORS estão corretas.');
  };
  xhr.ontimeout=function(){
    cb('Timeout ao chamar backend. O servidor pode estar lento ou inacessível.');
  };
  xhr.timeout = 30000; // 30 segundos
  xhr.send(JSON.stringify(data));
}

function sanitizeCNPJ(val){
  return (val || '').replace(/\D/g, '');
}

function buildGroupOptions(selectedGroup){
  return PRODUCT_GROUPS.map(function(g){
    return '<option value="'+g+'" '+(selectedGroup===g?'selected':'')+'>'+g+'</option>';
  }).join('');
}

// helper simples para setar texto
function setText(id, txt){
  var el = document.getElementById(id);
  if(!el) return;
  el.innerText = (txt && txt.toString().trim()!=='') ? txt : '—';
}
