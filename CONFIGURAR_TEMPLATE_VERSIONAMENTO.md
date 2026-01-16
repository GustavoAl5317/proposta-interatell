# 🔧 Como Configurar o Template para Versionamento

Este guia explica **exatamente** como configurar a tabela de controle de proposta no template Word do Bitrix Document Generator.

---

## ⚠️ PROBLEMA COMUM

Se as versões não aparecem no documento, verifique:

1. ✅ **Nome da região repetível** está correto?
2. ✅ **Variáveis dentro da região** estão corretas?
3. ✅ **Região repetível** está configurada corretamente?

---

## 📋 PASSO A PASSO

### 1. Criar a Tabela no Template Word

Crie uma tabela com 4 colunas:

```
┌──────────┬─────────┬──────────────────┬──────────────────┐
│ Data     │ Versão  │ Autor            │ Alteração        │
├──────────┼─────────┼──────────────────┼──────────────────┤
│          │         │                  │                  │
└──────────┴─────────┴──────────────────┴──────────────────┘
```

### 2. Preencher a Segunda Linha com Variáveis

Na **segunda linha** da tabela (linha de dados), coloque:

```
┌──────────┬─────────┬──────────────────┬──────────────────┐
│ Data     │ Versão  │ Autor            │ Alteração        │
├──────────┼─────────┼──────────────────┼──────────────────┤
│ {DATA}   │ {VERSAO}│ {AUTOR}          │ {ALTERACAO}      │
└──────────┴─────────┴──────────────────┴──────────────────┘
```

**⚠️ IMPORTANTE:** Use exatamente esses nomes (tudo maiúsculo):
- `{DATA}` (não `{Data}` ou `{data}`)
- `{VERSAO}` (não `{Versão}` ou `{VERSÃO}`)
- `{AUTOR}` (não `{Autor}` ou `{autor}`)
- `{ALTERACAO}` (não `{Alteração}` ou `{alteracao}`)

### 3. Configurar Região Repetível

1. **Selecione APENAS a segunda linha** da tabela (a linha com `{DATA}`, `{VERSAO}`, etc.)
   - ⚠️ NÃO selecione a tabela inteira
   - ⚠️ NÃO selecione o cabeçalho
   - ✅ Selecione APENAS a linha de dados

2. No menu do Document Generator:
   - Clique em **"Adicionar região repetível"** ou **"Repeatable Region"**
   - Nome da região: `ProposalControl`
     - ⚠️ Exatamente assim: `ProposalControl`
     - ⚠️ Sem espaços
     - ⚠️ Case-sensitive (P maiúsculo, C maiúsculo)

3. Salve o template

---

## ✅ VERIFICAÇÃO

### No Console do Navegador (F12)

Ao gerar o documento, você deve ver:

```
═══════════════════════════════════════════════════════
[Document Generator] 📋 Valores sendo enviados ao template:
═══════════════════════════════════════════════════════
  - ProposalControl existe? true
  - Tipo: Array
  - Total de versões: 2
  ✅ Primeira versão: {DATA: "05/01/2026", VERSAO: "1", ...}
  ✅ JSON completo: [...]
═══════════════════════════════════════════════════════
```

### Se ProposalControl estiver vazio:

```
  ⚠️ ProposalControl está VAZIO ou não é um array!
  ⚠️ Verifique se buscarControleProposta() foi executada corretamente
```

---

## 🔍 PROBLEMAS COMUNS E SOLUÇÕES

### Problema 1: Nome da região errado

**Sintoma:** Versões não aparecem

**Solução:**
- Verifique se o nome da região é exatamente `ProposalControl`
- No Bitrix, vá em **Configurações do Template** → **Regiões Repetíveis**
- Verifique o nome exato

### Problema 2: Variáveis com nomes diferentes

**Sintoma:** Dados aparecem vazios

**Solução:**
- Use exatamente: `{DATA}`, `{VERSAO}`, `{AUTOR}`, `{ALTERACAO}`
- Case-sensitive: tudo maiúsculo
- Sem acentos: `VERSAO` (não `VERSÃO`)

### Problema 3: Região repetível não configurada

**Sintoma:** Tabela aparece mas sem dados

**Solução:**
- Certifique-se de que a linha de dados está marcada como região repetível
- Não é suficiente ter as variáveis, precisa configurar a região

### Problema 4: ProposalControl vazio no console

**Sintoma:** Console mostra `ProposalControl está VAZIO`

**Solução:**
- Verifique se o campo "Alteração desta versão" foi preenchido
- Verifique se há versões na lista 59 para esse DEAL_ID
- Verifique os logs: `[Controle Proposta] Verificando criação de VERSAO`

---

## 📝 ESTRUTURA CORRETA DO TEMPLATE

```
┌─────────────────────────────────────────────────────────┐
│ CONTROLE DE PROPOSTA                                     │
├──────────┬─────────┬──────────────────┬──────────────────┤
│ Data     │ Versão  │ Autor            │ Alteração        │
├──────────┼─────────┼──────────────────┼──────────────────┤
│ {DATA}   │ {VERSAO}│ {AUTOR}          │ {ALTERACAO}      │ ← REGIÃO REPETÍVEL: ProposalControl
└──────────┴─────────┴──────────────────┴──────────────────┘
```

**A linha com `{DATA}`, `{VERSAO}`, etc. deve estar marcada como região repetível.**

---

## 🧪 TESTE RÁPIDO

1. Abra o console (F12)
2. Gere uma proposta preenchendo "Alteração desta versão"
3. Procure por: `[Document Generator] 📋 Valores sendo enviados`
4. Verifique se `ProposalControl` tem dados
5. Se tiver dados mas não aparecer no documento:
   - Verifique o nome da região repetível
   - Verifique os nomes das variáveis

---

**Última atualização:** 2025-01-27

