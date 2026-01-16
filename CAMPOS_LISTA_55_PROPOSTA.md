# 📋 Campos Necessários na Lista 55 (Dados da Proposta)

Este documento lista **todos os campos** que devem ser criados na **Lista 55** para armazenar os dados completos da proposta (pagamento, objetivo, prazos, CNPJs, etc.).

---

## ⚠️ IMPORTANTE: Nomes dos Campos

Os campos devem ter os **nomes exatos** abaixo. O sistema aceita variações (alternativas), mas os nomes principais são:

---

## 📝 Campos de Dados da Proposta

### 1. **Forma de Pagamento**
- **Nome Principal:** `PAGAMENTO`
- **Nome Alternativo:** `FORMA_PAGAMENTO`
- **Tipo:** Texto
- **Descrição:** Forma de pagamento da proposta
- **Obrigatório:** ❌ Não

### 2. **Objetivo da Proposta**
- **Nome Principal:** `OBJETIVO`
- **Nome Alternativo:** `OBJETIVO_PROPOSTA`
- **Tipo:** Texto
- **Descrição:** Objetivo da proposta
- **Obrigatório:** ❌ Não

### 3. **Prazo de Entrega**
- **Nome Principal:** `PRAZO_ENTREGA`
- **Nome Alternativo:** `PRAZO_DE_ENTREGA`
- **Tipo:** Número
- **Descrição:** Prazo de entrega em dias
- **Obrigatório:** ❌ Não
- **Exemplo:** `30`, `45`, `60`

### 4. **CNPJ de Faturamento**
- **Nome:** `CNPJ_FATURAMENTO`
- **Tipo:** Texto
- **Descrição:** CNPJ de faturamento (apenas números)
- **Obrigatório:** ❌ Não
- **Formato:** 14 dígitos (sem pontos, traços ou barras)

### 5. **CNPJ de Entrega**
- **Nome:** `CNPJ_ENTREGA`
- **Tipo:** Texto
- **Descrição:** CNPJ de entrega (apenas números)
- **Obrigatório:** ❌ Não
- **Formato:** 14 dígitos (sem pontos, traços ou barras)

---

## 📊 Resumo da Tabela

| Campo | Nome Principal | Nome Alternativo | Tipo | Obrigatório |
|-------|---------------|------------------|------|-------------|
| Forma de Pagamento | `PAGAMENTO` | `FORMA_PAGAMENTO` | Texto | ❌ |
| Objetivo | `OBJETIVO` | `OBJETIVO_PROPOSTA` | Texto | ❌ |
| Prazo de Entrega | `PRAZO_ENTREGA` | `PRAZO_DE_ENTREGA` | Número | ❌ |
| CNPJ Faturamento | `CNPJ_FATURAMENTO` | - | Texto | ❌ |
| CNPJ Entrega | `CNPJ_ENTREGA` | - | Texto | ❌ |

---

## 🔧 Como Criar os Campos no Bitrix24

### Passo a Passo:

1. **Acesse a Lista 55:**
   - Vá em **CRM** → **Listas** → Encontre a lista com ID **55**
   - Ou acesse diretamente: `https://seu-portal.bitrix24.com/crm/lists/iblock/55/`

2. **Adicione os Campos:**
   - Clique em **"Campos"** ou **"Fields"**
   - Para cada campo da tabela acima:
     - Clique em **"Adicionar campo"** ou **"Add field"**
     - Escolha o **tipo** apropriado:
       - **Texto** para: `PAGAMENTO`, `OBJETIVO`, `CNPJ_FATURAMENTO`, `CNPJ_ENTREGA`
       - **Número** para: `PRAZO_ENTREGA`
     - **Nome do campo:** Use o nome EXATO da tabela (ex: `PAGAMENTO`)
     - **Código:** O Bitrix24 geralmente gera automaticamente baseado no nome (ex: `PROPERTY_XXX`)
     - Salve o campo

3. **Verificar Campos:**
   - Após criar todos os campos, recarregue a página do sistema
   - Abra o console do navegador (F12)
   - Os logs mostrarão se os campos foram encontrados:
     - `[Proposta Completa] Campos mapeados: ...` - deve mostrar os códigos dos campos (ex: `PROPERTY_XXX`)

---

## ⚠️ Observações Importantes

### 1. **Nomes dos Campos:**
   - Os nomes devem ser **EXATAMENTE** como na tabela acima
   - O sistema faz busca case-sensitive por nome
   - Se o nome estiver diferente, o campo não será encontrado
   - O sistema aceita variações (ex: `PAGAMENTO` ou `FORMA_PAGAMENTO`), mas prefere o nome principal

### 2. **Campos Opcionais:**
   - Todos os campos são opcionais
   - Se não forem preenchidos, ficarão vazios
   - O sistema não falhará se algum campo não existir

### 3. **Formato dos Dados:**
   - **CNPJ:** Armazenado apenas com números (14 dígitos)
   - **Prazo:** Número inteiro (ex: 30, 45, 60)
   - **Pagamento e Objetivo:** Texto livre

### 4. **Como o Sistema Funciona:**
   - O sistema primeiro tenta encontrar o campo pelo nome principal
   - Se não encontrar, tenta o nome alternativo
   - Se não encontrar nenhum, tenta salvar com o nome direto (mas isso pode não funcionar corretamente)
   - **Recomendação:** Use sempre o nome principal

### 5. **Debug:**
   - Se os campos não estiverem sendo salvos, verifique os logs no console:
     - `[Proposta Completa] Campo PAGAMENTO não mapeado, usando nome direto` - indica que o campo não foi encontrado
   - Se aparecer esse aviso, verifique se o nome do campo na lista está correto

---

## 🔍 Verificação Rápida

Para verificar se os campos estão corretos, execute no console do navegador (F12):

```javascript
// Verificar campos mapeados
console.log("Campos mapeados:", window.LIST_FIELD_CODES);
```

Ou verifique os logs quando salvar uma proposta:
- `[Proposta Completa] Campos mapeados: ...` - deve mostrar os códigos dos campos encontrados

---

## 📌 Exemplo de Estrutura Completa da Lista 55

A Lista 55 deve ter:

1. **Campos de Produtos/Itens** (já existentes):
   - `NEGOCIO`, `NEGOCIO_ID`, `QUOTE`, `PRODUTO`, `NOME_PRODUTO`, `VALOR_CUSTO`, `VALOR_VENDA`, `QTD`, `MARGEM`, `MOEDA`, `GRUPO`, etc.

2. **Campos de Dados da Proposta** (novos - este documento):
   - `PAGAMENTO` (ou `FORMA_PAGAMENTO`)
   - `OBJETIVO` (ou `OBJETIVO_PROPOSTA`)
   - `PRAZO_ENTREGA` (ou `PRAZO_DE_ENTREGA`)
   - `CNPJ_FATURAMENTO`
   - `CNPJ_ENTREGA`

3. **Campos de Fornecedor** (se aplicável):
   - `FORNECEDOR_CNPJ`, `FORNECEDOR_RAZAO_SOCIAL`, etc.

---

## ✅ Checklist

Antes de usar o sistema, verifique se todos os campos foram criados:

- [ ] `PAGAMENTO` ou `FORMA_PAGAMENTO` criado (Tipo: Texto)
- [ ] `OBJETIVO` ou `OBJETIVO_PROPOSTA` criado (Tipo: Texto)
- [ ] `PRAZO_ENTREGA` ou `PRAZO_DE_ENTREGA` criado (Tipo: Número)
- [ ] `CNPJ_FATURAMENTO` criado (Tipo: Texto)
- [ ] `CNPJ_ENTREGA` criado (Tipo: Texto)

---

**Última atualização:** 2025-01-12
