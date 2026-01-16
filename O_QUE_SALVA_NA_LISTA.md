# 📝 O que o Sistema Salva na Lista de Versionamento

Este documento explica **exatamente** o que o sistema salva na lista (ID: 59) quando uma nova versão é criada.

---

## 🎯 Quando uma Versão é Criada?

Uma nova versão é criada automaticamente quando:
- Você preenche o campo **"Alteração desta versão"** no Step 5 (Revisão)
- E clica em **"Gerar proposta"**

---

## 📦 Campos Salvos na Lista

### 1. **DEAL_ID** (Obrigatório)
- **Valor:** ID numérico do negócio selecionado
- **Tipo:** Número inteiro
- **Exemplo:** `12345`
- **Origem:** `window.SELECTED_DEAL.ID` ou `dealIdForUpload`

```javascript
fields[DEAL_ID_FIELD] = Number(dealId);
```

---

### 2. **VERSAO** (Obrigatório)
- **Valor:** Número da versão (calculado automaticamente)
- **Tipo:** Número inteiro
- **Exemplo:** `1`, `2`, `3`, `4`...
- **Cálculo:** 
  - Busca todas as versões existentes para o mesmo DEAL_ID
  - Encontra o maior número de versão
  - Adiciona +1
  - Se não houver versões anteriores, começa com `1`

```javascript
fields[VERSAO_FIELD] = Number(versao); // Ex: 1, 2, 3...
```

---

### 3. **ALTERACAO** (Obrigatório)
- **Valor:** Texto que você digitou no campo "Alteração desta versão"
- **Tipo:** Texto (string)
- **Exemplo:** `"Ajuste de valores e inclusão de novos produtos"`
- **Origem:** Campo `proposalAlteracao` do Step 5

```javascript
fields[ALTERACAO_FIELD] = String(alteracao || "").trim();
```

---

### 4. **QUOTE_ID** (Opcional)
- **Valor:** ID numérico da proposta criada
- **Tipo:** Número inteiro
- **Exemplo:** `67890`
- **Origem:** ID da proposta gerada pelo sistema
- **Observação:** Só é salvo se a proposta foi criada com sucesso

```javascript
if (QUOTE_ID_FIELD && quoteId) {
  fields[QUOTE_ID_FIELD] = Number(quoteId);
}
```

---

### 5. **AUTOR_NOME** (Opcional)
- **Valor:** Nome completo do usuário atual
- **Tipo:** Texto (string)
- **Exemplo:** `"Gustavo Alves Santana"`
- **Origem:** 
  - Busca o usuário atual via `window.CURRENT_USER.ID`
  - Chama `user.get` para obter nome completo (NAME + LAST_NAME)
- **Observação:** Só é salvo se o campo `AUTOR_NOME` existir na lista

```javascript
if (AUTOR_NOME_FIELD && autorNome) {
  fields[AUTOR_NOME_FIELD] = String(autorNome).trim();
}
```

---

### 6. **DATA** (Opcional)
- **Valor:** Data atual no formato `YYYY-MM-DD`
- **Tipo:** Data (string no formato ISO)
- **Exemplo:** `"2025-01-27"`
- **Origem:** Data/hora atual do sistema
- **Observação:** Só é salvo se o campo `DATA` existir na lista

```javascript
if (DATA_FIELD) {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  fields[DATA_FIELD] = `${year}-${month}-${day}`; // Ex: "2025-01-27"
}
```

---

### 7. **ELEMENT_CODE** (Automático)
- **Valor:** Código único gerado automaticamente
- **Tipo:** Texto (string)
- **Formato:** `versao_{dealId}_{quoteId}_{versao}_{timestamp}_{random}`
- **Exemplo:** `versao_12345_67890_2_1706389200000_1234`
- **Uso:** Identificador único do elemento na lista

```javascript
const uniqueCode = `versao_${dealId}_${quoteId || 0}_${versao}_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
```

---

## 📊 Exemplo Completo

Quando você gera uma proposta com:
- **Negócio ID:** 12345
- **Proposta ID:** 67890
- **Alteração:** "Ajuste de valores e inclusão de novos produtos"
- **Usuário:** Gustavo Alves Santana
- **Data:** 27/01/2025
- **Versão:** 2 (já existe versão 1)

O sistema salva na lista:

```javascript
{
  DEAL_ID: 12345,
  QUOTE_ID: 67890,
  VERSAO: 2,
  ALTERACAO: "Ajuste de valores e inclusão de novos produtos",
  AUTOR_NOME: "Gustavo Alves Santana",
  DATA: "2025-01-27",
  ELEMENT_CODE: "versao_12345_67890_2_1706389200000_1234"
}
```

---

## 🔍 Campos que NÃO são Salvos

O sistema **NÃO salva**:
- Nome do negócio (só o ID)
- Título da proposta (só o ID)
- Descrição completa da proposta
- Itens da proposta
- Valores financeiros
- Outros dados do negócio

**Apenas os campos listados acima são salvos.**

---

## ⚠️ Validações

Antes de salvar, o sistema verifica:
1. ✅ `DEAL_ID` existe em `LIST_FIELD_CODES`
2. ✅ `VERSAO` existe em `LIST_FIELD_CODES`
3. ✅ `ALTERACAO` existe em `LIST_FIELD_CODES`
4. ✅ `dealId` foi fornecido
5. ✅ `versao` foi calculada

Se algum campo obrigatório não existir, o sistema **rejeita** a operação e mostra erro.

---

## 📝 Logs de Debug

Se `DEBUG = true` no código, você verá logs como:

```
[Controle Proposta] Salvando nova versão: {
  IBLOCK_TYPE_ID: "lists",
  IBLOCK_ID: 59,
  ELEMENT_CODE: "versao_12345_67890_2_...",
  FIELDS: {
    DEAL_ID: 12345,
    QUOTE_ID: 67890,
    VERSAO: 2,
    ALTERACAO: "Ajuste de valores...",
    AUTOR_NOME: "Gustavo Alves Santana",
    DATA: "2025-01-27"
  }
}
```

---

**Última atualização:** 2025-01-27

