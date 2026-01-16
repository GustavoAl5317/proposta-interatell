# 📋 Campos Necessários na Lista do Bitrix24

Este documento lista **todos os campos** que devem ser criados na lista do Bitrix24 (ID: 55) para armazenar as informações completas do sistema, incluindo os novos campos do **Fornecedor**.

---

## 📦 Campos Existentes (Produtos/Itens)

Estes campos já devem existir na lista:

| Nome do Campo | Tipo | Descrição | Obrigatório |
|---------------|------|-----------|------------|
| `NEGOCIO` | Número | ID do negócio (Deal) | ✅ |
| `NEGOCIO_ID` | Texto | ID do negócio como string | ❌ |
| `QUOTE` | Número | ID da proposta (Quote) | ❌ |
| `PRODUTO` | Número | ID do produto/serviço | ❌ |
| `NOME_PRODUTO` | Texto | Nome do produto/serviço | ❌ |
| `VALOR_CUSTO` | Número | Valor de custo | ❌ |
| `VALOR_VENDA` | Número | Valor de venda | ❌ |
| `QTD` | Número | Quantidade | ❌ |
| `MARGEM` | Número | Margem de lucro | ❌ |
| `MOEDA` | Lista | Moeda (BRL, USD, etc) | ❌ |
| `GRUPO` | Texto | Grupo do produto | ❌ |
| `UF_FATURAMENTO` | Texto | UF de faturamento | ❌ |
| `ISENTO_ICMS` | Lista | Isento de ICMS (Y/N) | ❌ |
| `TIPO_ITEM` | Texto | Tipo do item (PRODUTO, SERVIÇO) | ❌ |

---

## 🏭 Novos Campos do Fornecedor

**IMPORTANTE:** Estes campos devem ser criados na lista com os **nomes exatos** abaixo:

| Nome do Campo | Tipo | Descrição | Obrigatório |
|---------------|------|-----------|------------|
| `FORNECEDOR_CNPJ` | Texto | CNPJ do fornecedor (apenas números) | ❌ |
| `FORNECEDOR_RAZAO_SOCIAL` | Texto | Razão social do fornecedor | ❌ |
| `FORNECEDOR_NOME_FANTASIA` | Texto | Nome fantasia do fornecedor | ❌ |
| `FORNECEDOR_IE` | Texto | Inscrição Estadual do fornecedor | ❌ |
| `FORNECEDOR_ENDERECO` | Texto | Endereço completo (logradouro, número, complemento, bairro) | ❌ |
| `FORNECEDOR_CIDADE` | Texto | Cidade do fornecedor | ❌ |
| `FORNECEDOR_UF` | Texto | UF do fornecedor (2 caracteres) | ❌ |
| `FORNECEDOR_CEP` | Texto | CEP do fornecedor (apenas números) | ❌ |
| `FORNECEDOR_TELEFONE` | Texto | Telefone do fornecedor | ❌ |
| `FORNECEDOR_EMAIL` | Texto | Email do fornecedor | ❌ |

---

## 📝 Como Criar os Campos no Bitrix24

### Passo a Passo:

1. **Acesse a Lista:**
   - Vá em **CRM** → **Listas** → Encontre a lista com ID **55**
   - Ou acesse diretamente: `https://seu-portal.bitrix24.com/crm/lists/iblock/55/`

2. **Adicione os Campos:**
   - Clique em **"Campos"** ou **"Fields"**
   - Para cada campo da tabela acima:
     - Clique em **"Adicionar campo"** ou **"Add field"**
     - Escolha o **tipo** apropriado (Texto, Número, Lista, etc)
     - **Nome do campo:** Use o nome EXATO da tabela (ex: `FORNECEDOR_CNPJ`)
     - **Código:** O Bitrix24 geralmente gera automaticamente baseado no nome
     - Salve o campo

3. **Verificar Campos:**
   - Após criar todos os campos, use a função de debug no console do navegador:
   ```javascript
   window.debugLista()
   ```
   - Isso mostrará todos os campos disponíveis e seus códigos

---

## ⚠️ Observações Importantes

1. **Nomes dos Campos:**
   - Os nomes devem ser **EXATAMENTE** como na tabela acima
   - O sistema faz busca case-sensitive por nome
   - Se o nome estiver diferente, o campo não será encontrado

2. **Campos Opcionais:**
   - Todos os campos do fornecedor são opcionais
   - Se o fornecedor não for informado, esses campos ficarão vazios
   - O sistema não falhará se algum campo não existir

3. **Formato dos Dados:**
   - **CNPJ:** Armazenado apenas com números (14 dígitos)
   - **CEP:** Armazenado apenas com números (8 dígitos)
   - **UF:** 2 caracteres maiúsculos (ex: SP, RJ, MG)
   - **Telefone:** Formato livre (pode incluir DDD)

4. **Compatibilidade:**
   - Os campos antigos continuam funcionando normalmente
   - Os novos campos são adicionados apenas quando um fornecedor é informado
   - Se os campos não existirem, o sistema apenas não salvará esses dados (não causará erro)

---

## 🔍 Verificação

Após criar os campos, você pode verificar se estão corretos:

1. Abra o console do navegador (F12)
2. Execute: `window.debugLista()`
3. Verifique se todos os campos aparecem na lista de campos esperados

---

## 📊 Estrutura Completa dos Dados Salvos

Cada item salvo na lista conterá:

- **Dados do Negócio:** ID, Quote ID
- **Dados do Item:** Produto/Serviço, valores, quantidades, margem
- **Dados do Cliente:** UF de faturamento, isenção ICMS
- **Dados do Fornecedor:** CNPJ, razão social, endereço completo, contatos

Isso permite rastreabilidade completa de cada item da proposta, incluindo de onde veio (fornecedor) e para onde vai (cliente).



