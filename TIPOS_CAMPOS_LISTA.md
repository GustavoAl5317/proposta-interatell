# 📋 Tipos de Campos para Lista de Controle de Proposta

Este documento especifica os **tipos de campo** que devem ser configurados na lista do Bitrix24 para o controle de versões de proposta.

---

## 🔧 Configuração dos Campos

### 1. **DEAL_ID** (Obrigatório)
- **Tipo:** `Número inteiro` (Integer) ou `Link para CRM Deal`
- **Recomendação:** `Link para CRM Deal` (melhor para integração)
- **Alternativa:** `Número inteiro` (Integer)
- **Obrigatório:** ✅ Sim
- **Uso:** Armazena o ID do negócio vinculado à versão

**Configuração recomendada:**
- Tipo: **Link para CRM Deal** (se disponível)
- Ou: **Número inteiro** (Integer)
- Obrigatório: Sim

---

### 2. **QUOTE_ID** (Opcional)
- **Tipo:** `Número inteiro` (Integer) ou `Link para CRM Quote`
- **Recomendação:** `Link para CRM Quote` (melhor para integração)
- **Alternativa:** `Número inteiro` (Integer)
- **Obrigatório:** ❌ Não
- **Uso:** Armazena o ID da proposta vinculada à versão

**Configuração recomendada:**
- Tipo: **Link para CRM Quote** (se disponível)
- Ou: **Número inteiro** (Integer)
- Obrigatório: Não

---

### 3. **VERSAO** (Obrigatório)
- **Tipo:** `Número inteiro` (Integer)
- **Obrigatório:** ✅ Sim
- **Uso:** Número da versão (1, 2, 3, 4...)
- **Observação:** Usado para ordenação das versões

**Configuração:**
- Tipo: **Número inteiro** (Integer)
- Obrigatório: Sim
- Valor padrão: 1 (opcional)

---

### 4. **ALTERACAO** (Obrigatório)
- **Tipo:** `Texto` (Text) ou `Área de texto` (Textarea)
- **Recomendação:** `Área de texto` (Textarea) - permite textos maiores
- **Obrigatório:** ✅ Sim
- **Uso:** Descrição das alterações feitas nesta versão

**Configuração recomendada:**
- Tipo: **Área de texto** (Textarea)
- Obrigatório: Sim
- Tamanho: Múltiplas linhas (recomendado)

---

### 5. **AUTOR_NOME** (Opcional)
- **Tipo:** `Texto` (Text)
- **Obrigatório:** ❌ Não
- **Uso:** Nome completo do autor da versão
- **Observação:** Se não existir, o sistema busca automaticamente via `CREATED_BY`

**Configuração:**
- Tipo: **Texto** (Text)
- Obrigatório: Não
- Tamanho: 255 caracteres (padrão)

---

### 6. **DATA** (Opcional)
- **Tipo:** `Data` (Date)
- **Recomendação:** `Data` (Date) - formato YYYY-MM-DD
- **Obrigatório:** ❌ Não
- **Uso:** Data da versão
- **Observação:** Se não existir, o sistema usa `DATE_CREATE` automaticamente

**Configuração recomendada:**
- Tipo: **Data** (Date)
- Obrigatório: Não
- Formato: Data (sem hora)

---

## 📊 Resumo dos Tipos

| Campo | Tipo Recomendado | Tipo Alternativo | Obrigatório |
|-------|----------------|------------------|-------------|
| **DEAL_ID** | Link para CRM Deal | Número inteiro | ✅ Sim |
| **QUOTE_ID** | Link para CRM Quote | Número inteiro | ❌ Não |
| **VERSAO** | Número inteiro | - | ✅ Sim |
| **ALTERACAO** | Área de texto | Texto | ✅ Sim |
| **AUTOR_NOME** | Texto | - | ❌ Não |
| **DATA** | Data | - | ❌ Não |

---

## ⚙️ Como Configurar no Bitrix24

1. Acesse **Listas** → Sua lista
2. Vá em **Configurações** → **Campos**
3. Para cada campo acima:
   - Clique em **Adicionar campo**
   - Selecione o tipo recomendado
   - Configure como obrigatório (se aplicável)
   - Salve

---

## 🔍 Verificação

Após configurar os campos, verifique se os nomes correspondem exatamente aos códigos em `LIST_FIELD_CODES`:

- `DEAL_ID` → Nome do campo na lista deve ser "DEAL_ID"
- `QUOTE_ID` ou `QUOTE` → Nome do campo na lista deve ser "QUOTE_ID" ou "QUOTE"
- `VERSAO` → Nome do campo na lista deve ser "VERSAO"
- `ALTERACAO` → Nome do campo na lista deve ser "ALTERACAO"
- `AUTOR_NOME` → Nome do campo na lista deve ser "AUTOR_NOME"
- `DATA` → Nome do campo na lista deve ser "DATA"

**⚠️ Importante:** Os nomes dos campos na lista devem corresponder **exatamente** aos códigos usados em `LIST_FIELD_CODES`.

---

## 📝 Exemplo de Configuração

### Campos Obrigatórios:
1. **DEAL_ID** - Link para CRM Deal (obrigatório)
2. **VERSAO** - Número inteiro (obrigatório)
3. **ALTERACAO** - Área de texto (obrigatório)

### Campos Opcionais:
4. **QUOTE_ID** - Link para CRM Quote (opcional)
5. **AUTOR_NOME** - Texto (opcional)
6. **DATA** - Data (opcional)

---

**Última atualização:** 2025-01-27

