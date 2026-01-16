# 🔧 Solução para Erro de CORS

Este documento explica como resolver o erro de CORS ao consultar CNPJ via API.

---

## ❌ Erro Encontrado

```
Access to XMLHttpRequest at 'https://1c2482c090fb.ngrok-free.app/cnpj-lookup' 
from origin 'https://cdn.bitrix24.com.br' has been blocked by CORS policy: 
Response to preflight request doesn't pass access control check: 
No 'Access-Control-Allow-Origin' header is present on the requested resource.
```

---

## ✅ Soluções

### Solução 1: Verificar Configuração CORS no Backend (app.js)

O arquivo `app.js` já tem CORS configurado, mas verifique se está assim:

```javascript
// CORS liberado
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, ngrok-skip-browser-warning");
  if (req.method === "OPTIONS") return res.sendStatus(200);
  next();
});
```

**Importante:** A ordem dos middlewares importa! O CORS deve estar **ANTES** das rotas.

### Solução 2: Configurar ngrok para Permitir CORS

Se estiver usando ngrok, você pode precisar:

1. **Adicionar header no ngrok:**
   ```bash
   ngrok http 3000 --request-header-add "ngrok-skip-browser-warning: true"
   ```

2. **Ou configurar no arquivo de configuração do ngrok:**
   Crie um arquivo `ngrok.yml`:
   ```yaml
   version: "2"
   authtoken: SEU_TOKEN_AQUI
   tunnels:
     app:
       proto: http
       addr: 3000
       request_header:
         add:
           - "ngrok-skip-browser-warning: true"
   ```

### Solução 3: Atualizar Backend para Aceitar Preflight

Certifique-se de que o backend responde corretamente ao OPTIONS:

```javascript
// No app.js, antes das rotas:
app.options('*', (req, res) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, ngrok-skip-browser-warning");
  res.sendStatus(200);
});
```

### Solução 4: Usar Proxy no Bitrix24 (Alternativa)

Se o CORS continuar sendo um problema, você pode criar um proxy usando o próprio Bitrix24:

1. Criar um webhook no Bitrix24 que chama sua API
2. O frontend chama o webhook ao invés da API diretamente
3. O webhook faz a requisição para sua API (sem CORS)

---

## 🔍 Verificação

### Testar CORS Manualmente

Use o curl para testar:

```bash
# Testar preflight (OPTIONS)
curl -X OPTIONS https://1c2482c090fb.ngrok-free.app/cnpj-lookup \
  -H "Origin: https://cdn.bitrix24.com.br" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Content-Type" \
  -v

# Deve retornar headers CORS:
# Access-Control-Allow-Origin: *
# Access-Control-Allow-Methods: POST, GET, OPTIONS
# Access-Control-Allow-Headers: Content-Type
```

### Testar Requisição POST

```bash
curl -X POST https://1c2482c090fb.ngrok-free.app/cnpj-lookup \
  -H "Content-Type: application/json" \
  -H "Origin: https://cdn.bitrix24.com.br" \
  -d '{"cnpj":"12345678000190"}' \
  -v
```

---

## 📝 Código Frontend Atualizado

O código frontend já foi atualizado para:

1. ✅ Adicionar header `ngrok-skip-browser-warning` quando usar ngrok
2. ✅ Melhor tratamento de erros CORS
3. ✅ Timeout de 30 segundos
4. ✅ Mensagens de erro mais claras

---

## 🚀 Passos para Resolver

1. **Verifique o backend (app.js):**
   - CORS está configurado corretamente?
   - Está respondendo ao OPTIONS?
   - Headers estão corretos?

2. **Reinicie o servidor:**
   ```bash
   # Pare o servidor (Ctrl+C)
   # Inicie novamente
   node app.js
   # ou
   npm start
   ```

3. **Teste no navegador:**
   - Abra o console (F12)
   - Tente consultar um CNPJ
   - Verifique se o erro de CORS desapareceu

4. **Se ainda não funcionar:**
   - Verifique se o ngrok está configurado corretamente
   - Teste a API diretamente com curl
   - Verifique os logs do servidor

---

## ⚠️ Nota sobre CSS 404

O erro `renderProduct.css:1 Failed to load resource: the server responded with a status of 404` pode ser:

1. **Caminho relativo:** Quando a aplicação roda no Bitrix24, os caminhos relativos podem não funcionar
2. **Solução:** Use caminhos absolutos ou verifique a estrutura de pastas no Bitrix24

O arquivo existe em `index/css/renderProduct.css`, então o problema é apenas de caminho quando hospedado no Bitrix24.

---

## 📞 Suporte

Se o problema persistir:
1. Verifique os logs do servidor backend
2. Teste a API diretamente (sem passar pelo Bitrix24)
3. Verifique a configuração do ngrok (se estiver usando)







