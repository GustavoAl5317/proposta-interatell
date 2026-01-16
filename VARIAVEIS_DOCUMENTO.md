# 📋 Variáveis Disponíveis no Template do Documento

Este documento lista **todas as variáveis** que podem ser usadas no template Word do Document Generator.

---

## 👤 **RESPONSÁVEL DO DEAL**

Variáveis relacionadas ao usuário responsável pelo negócio (campo `ASSIGNED_BY_ID` do Deal).

| Variável | Tipo | Descrição |
|----------|------|-----------|
| `{ufCrmResponsavel}` | String | Nome completo do responsável (NAME + LAST_NAME) |
| `{ufCrmResponsavelEmail}` | String | Email do responsável |
| `{ufCrmResponsavelPersonalPhone}` | String | Telefone pessoal (PERSONAL_MOBILE ou PERSONAL_PHONE) |
| `{ufCrmResponsavelWorkPhone}` | String | Telefone de trabalho (WORK_PHONE) |

**Exemplo:**
- `{ufCrmResponsavel}` → "Gustavo Alves Santana"
- `{ufCrmResponsavelEmail}` → "gustavo@interatell.com.br"
- `{ufCrmResponsavelPersonalPhone}` → "(11) 98765-4321"
- `{ufCrmResponsavelWorkPhone}` → "(11) 3456-7890"

---

## 👔 **GERENTE DO RESPONSÁVEL**

Variáveis relacionadas ao gerente do responsável. O sistema tenta encontrar o gerente na seguinte ordem:

1. `UF_HEAD_ID` (chefe direto)
2. `UF_MANAGER_ID` (gerente)
3. `UF_CRM_MANAGER_ID` (gerente CRM)
4. Via departamento (`UF_DEPARTMENT` → `department.get` → `UF_HEAD`)

| Variável | Tipo | Descrição |
|----------|------|-----------|
| `{ufCrmGerenteResponsavel}` | String | Nome completo do gerente |
| `{ufCrmGerenteResponsavelEmail}` | String | Email do gerente |
| `{ufCrmGerenteResponsavelPersonalPhone}` | String | Telefone pessoal (PERSONAL_MOBILE ou PERSONAL_PHONE) |
| `{ufCrmGerenteResponsavelWorkPhone}` | String | Telefone de trabalho (WORK_PHONE) |

**Exemplo:**
- `{ufCrmGerenteResponsavel}` → "João Silva"
- `{ufCrmGerenteResponsavelEmail}` → "joao@interatell.com.br"
- `{ufCrmGerenteResponsavelPersonalPhone}` → "(11) 98765-4321"
- `{ufCrmGerenteResponsavelWorkPhone}` → "(11) 3456-7890"

**⚠️ Nota:** Se nenhum gerente for encontrado, essas variáveis ficarão vazias.

---

## 🎯 **SUPERVISOR**

Variáveis relacionadas ao supervisor do negócio (campo customizado `UF_CRM_1765550733` do Deal).

| Variável | Tipo | Descrição |
|----------|------|-----------|
| `{ufCrmSupervisorNome}` | String | Nome completo do supervisor |
| `{ufCrmSupervisorEmail}` | String | Email do supervisor |
| `{ufCrmSupervisorPersonalPhone}` | String | Telefone pessoal (PERSONAL_MOBILE ou PERSONAL_PHONE) |
| `{ufCrmSupervisorWorkPhone}` | String | Telefone de trabalho (WORK_PHONE) |

**Exemplo:**
- `{ufCrmSupervisorNome}` → "Maria Santos"
- `{ufCrmSupervisorEmail}` → "maria@interatell.com.br"
- `{ufCrmSupervisorPersonalPhone}` → "(11) 98765-4321"
- `{ufCrmSupervisorWorkPhone}` → "(11) 3456-7890"

**⚠️ Nota:** Se o campo `UF_CRM_1765550733` não estiver preenchido no negócio, essas variáveis ficarão vazias.

---

## 🔧 **ENGENHARIA (SPA 178)**

Variáveis relacionadas ao card de Engenharia vinculado ao negócio. O sistema busca o card mais recente (`parentId2 == dealId`) e valida se está em uma etapa válida.

**Etapas válidas:**
- `DT178_5:NEW`
- `DT178_5:UC_KS47WB`
- `DT178_5:CLIENT`
- `DT178_5:UC_YQUEN1`
- `DT178_5:SUCCESS`
- `DT178_5:FAIL`

| Variável | Tipo | Descrição |
|----------|------|-----------|
| `{ufCrmEngStageId}` | String | ID da etapa do card de Engenharia |
| `{ufCrmEngRespNome}` | String | Nome completo do responsável do card de Engenharia |
| `{ufCrmEngRespEmail}` | String | Email do responsável do card de Engenharia |
| `{ufCrmEngRespPersonalPhone}` | String | Telefone pessoal do responsável (PERSONAL_MOBILE ou PERSONAL_PHONE) |
| `{ufCrmEngRespWorkPhone}` | String | Telefone de trabalho do responsável (WORK_PHONE) |

**Exemplo:**
- `{ufCrmEngStageId}` → "DT178_5:CLIENT"
- `{ufCrmEngRespNome}` → "Carlos Oliveira"
- `{ufCrmEngRespEmail}` → "carlos@interatell.com.br"
- `{ufCrmEngRespPersonalPhone}` → "(11) 98765-4321"
- `{ufCrmEngRespWorkPhone}` → "(11) 3456-7890"

**⚠️ Nota:** Se não houver card de Engenharia vinculado ou se estiver em etapa inválida, essas variáveis ficarão vazias.

---

## 📄 **PROPOSTA**

Variáveis relacionadas aos dados da proposta preenchidos na etapa de revisão.

| Variável | Tipo | Descrição |
|----------|------|-----------|
| `{ufCrmObjetivoProposta}` | String | Objetivo da proposta (ex: "Renovação", "Expansão de portas", etc.) |
| `{ufCrmFormaPagamento}` | String | Forma de pagamento (ex: "Boleto", "Cartão", "PIX", etc.) - **Obrigatório** |
| `{ufCrmPrazoDeEntrega}` | Number | Prazo de entrega em dias (ex: 30) |

**Exemplo:**
- `{ufCrmObjetivoProposta}` → "Renovação de contrato"
- `{ufCrmFormaPagamento}` → "Boleto bancário"
- `{ufCrmPrazoDeEntrega}` → 30

---

## 🏢 **EMPRESA**

Variáveis relacionadas à empresa vinculada ao negócio.

| Variável | Tipo | Descrição |
|----------|------|-----------|
| `{CompanyTitle}` | String | Razão social da empresa |
| `{CompanyAddress}` | String | Endereço completo |
| `{CompanyCity}` | String | Cidade |
| `{CompanyRegion}` | String | Estado/Região |
| `{CompanyPostalCode}` | String | CEP |
| `{CompanyCNPJ}` | String | CNPJ (campo customizado `UF_CRM_62C328883F39D`) |
| `{CompanyIE}` | String | Inscrição Estadual (campo customizado `UF_CRM_1763136375`) |

**Exemplo:**
- `{CompanyTitle}` → "INTERATELL INTEGRACOES E TELECOMUNICACOES LTDA"
- `{CompanyCNPJ}` → "12.345.678/0001-90"
- `{CompanyIE}` → "123.456.789.012"

---

## 💼 **NEGÓCIO**

Variáveis relacionadas ao negócio e à proposta.

| Variável | Tipo | Descrição |
|----------|------|-----------|
| `{QUOTE_ID}` | Number | ID da proposta criada |
| `{QUOTE_COMMENTS}` | String | Comentários da proposta |

---

## 📊 **PRODUTOS E SERVIÇOS**

As variáveis de produtos e serviços são geradas automaticamente pela tabela do documento. Elas seguem o padrão do Bitrix24 Document Generator e incluem:

- Nome do item
- Quantidade
- Preço unitário
- Preço total
- Grupo
- Tipo (HW/SW/LC/SRV)
- Custo
- Margem
- Comissão

**⚠️ Nota:** Produtos e serviços usam as **mesmas variáveis** no template, sem diferenciação.

---

## 🔍 **DEBUG E LOGS**

Para verificar quais variáveis estão sendo preenchidas, abra o console do navegador (F12) durante a geração do documento. Você verá logs detalhados como:

```
═══════════════════════════════════════════════════════════
📋 TODAS AS VARIÁVEIS DISPONÍVEIS NO TEMPLATE:
═══════════════════════════════════════════════════════════
👤 RESPONSÁVEL DO DEAL:
  - ufCrmResponsavel: Gustavo Alves Santana
  - ufCrmResponsavelEmail: gustavo@interatell.com.br
...
```

---

## ⚠️ **PROBLEMAS COMUNS**

### Gerente não aparece

1. **Verifique os logs no console** - Procure por `[Responsável/Gerente]` para ver qual estratégia foi usada
2. **Verifique os campos do usuário responsável:**
   - `UF_HEAD_ID`
   - `UF_MANAGER_ID`
   - `UF_CRM_MANAGER_ID`
   - `UF_DEPARTMENT` (e se o departamento tem `UF_HEAD`)
3. **Se nenhum campo estiver preenchido**, o gerente não será encontrado

### Supervisor não aparece

1. **Verifique se o campo `UF_CRM_1765550733` está preenchido no negócio**
2. **Verifique os logs no console** - Procure por `[Supervisor]` para ver o valor bruto e o ID extraído

### Engenharia não aparece

1. **Verifique se existe um card de Engenharia vinculado ao negócio**
2. **Verifique se o card está em uma etapa válida** (veja lista acima)
3. **Verifique os logs no console** - Procure por `Buscando cards de Engenharia`

---

## 📝 **COMO USAR NO TEMPLATE WORD**

No template Word, use as variáveis entre chaves `{}`:

```
Responsável: {ufCrmResponsavel}
Email: {ufCrmResponsavelEmail}
Telefone Pessoal: {ufCrmResponsavelPersonalPhone}
Telefone Trabalho: {ufCrmResponsavelWorkPhone}

Gerente: {ufCrmGerenteResponsavel}
Email do Gerente: {ufCrmGerenteResponsavelEmail}
Telefone Pessoal: {ufCrmGerenteResponsavelPersonalPhone}
Telefone Trabalho: {ufCrmGerenteResponsavelWorkPhone}

Supervisor: {ufCrmSupervisorNome}
Email do Supervisor: {ufCrmSupervisorEmail}
Telefone Pessoal: {ufCrmSupervisorPersonalPhone}
Telefone Trabalho: {ufCrmSupervisorWorkPhone}

Engenharia: {ufCrmEngRespNome}
Email: {ufCrmEngRespEmail}
Telefone Pessoal: {ufCrmEngRespPersonalPhone}
Telefone Trabalho: {ufCrmEngRespWorkPhone}
```

Se a variável não estiver preenchida, ela aparecerá vazia no documento.

---

**Última atualização:** 2025-01-27

---

## 📊 **CONTROLE DE PROPOSTA**

Variável relacionada ao histórico de versões da proposta. A tabela é preenchida automaticamente com todas as versões anteriores armazenadas em uma lista do Bitrix24.

| Variável | Tipo | Descrição |
|----------|------|-----------|
| `{ProposalControl}` | Array de objetos | Lista de versões da proposta com campos: DATA, VERSAO, AUTOR, ALTERACAO |

**Estrutura do array:**
```javascript
values.ProposalControl = [
  {
    DATA: "27/01/2025",
    VERSAO: "1",
    AUTOR: "Gustavo Alves Santana",
    ALTERACAO: "Versão inicial da proposta"
  },
  {
    DATA: "28/01/2025",
    VERSAO: "2",
    AUTOR: "João Silva",
    ALTERACAO: "Ajuste de valores e inclusão de novos produtos"
  },
  {
    DATA: "29/01/2025",
    VERSAO: "3",
    AUTOR: "Maria Santos",
    ALTERACAO: "Correção de informações fiscais"
  }
]
```

**Como usar no template Word:**

1. **Configure a tabela como região repetível** no template do Document Generator
2. **Nome da região repetível:** `ProposalControl`
3. **Campos disponíveis dentro da região:**
   - `{DATA}` - Data da versão (formato: dd/mm/aaaa)
   - `{VERSAO}` - Número da versão
   - `{AUTOR}` - Nome do autor da versão
   - `{ALTERACAO}` - Descrição das alterações

**Exemplo de tabela no template:**
```
| Data       | Versão | Autor                  | Alteração                    |
|------------|--------|------------------------|------------------------------|
| {DATA}     | {VERSAO} | {AUTOR}              | {ALTERACAO}                  |
```

**Configuração da Lista no Bitrix24:**

A lista deve ter os seguintes campos (configurados em `LIST_FIELD_CODES`):
- `DEAL_ID` - ID do negócio (obrigatório)
- `QUOTE_ID` ou `QUOTE` - ID da proposta (opcional)
- `VERSAO` - Número da versão (obrigatório)
- `ALTERACAO` - Descrição das alterações (obrigatório)
- `AUTOR_NOME` - Nome do autor (opcional, será buscado via `CREATED_BY` se não existir)
- `DATA` - Data da versão (opcional, será usado `DATE_CREATE` se não existir)

**Comportamento:**
- Ao gerar o documento, o sistema busca **todas as versões** anteriores da proposta na lista
- Se o campo **"Alteração desta versão"** (no Step 5 - Revisão) estiver preenchido, uma **nova versão** será criada automaticamente
- A nova versão será adicionada à tabela e ordenada por número (1, 2, 3...) de forma ascendente
- O campo "Alteração desta versão" é um campo de texto livre onde você pode descrever o que mudou nesta versão

**⚠️ Nota:** Se não houver versões anteriores ou se ocorrer algum erro na busca, a tabela ficará vazia, mas a geração do documento continuará normalmente.

---

## 📞 **TELEFONES**

Todas as variáveis de telefone seguem a mesma lógica de prioridade:
- **PersonalPhone**: `PERSONAL_MOBILE` (prioridade) ou `PERSONAL_PHONE` (fallback)
- **WorkPhone**: `WORK_PHONE`

Se o telefone não estiver disponível, a variável ficará vazia.

