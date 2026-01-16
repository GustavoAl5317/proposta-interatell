# 📋 Etapas de Negócios no Bitrix24

Este documento explica como descobrir **todas as etapas (stages)** disponíveis no seu Bitrix24 e quais estão sendo filtradas atualmente.

---

## 🔍 Como Descobrir Todas as Etapas

### Método 1: Função de Debug (Recomendado)

Abra o console do navegador (F12) e execute:

```javascript
window.listarTodasEtapas()
```

Isso mostrará:
- ✅ Todas as etapas disponíveis via `crm.status.list`
- ✅ Etapas organizadas por categoria
- ✅ Etapas encontradas em negócios existentes
- ✅ Comparação com as etapas atualmente filtradas

### Método 2: Via Interface do Bitrix24

1. Acesse **CRM** → **Negócios** → **Configurações** → **Etapas**
2. Lá você verá todas as etapas configuradas no seu portal

### Método 3: Via API Diretamente

No console do navegador:

```javascript
// Listar todas as etapas
BX24.callMethod('crm.status.list', {
  filter: { 'ENTITY_ID': 'DEAL_STAGE' }
}, function(res) {
  if (!res.error()) {
    console.table(res.data());
  }
});
```

---

## 📊 Etapas Padrão do Bitrix24

O Bitrix24 geralmente vem com estas etapas padrão (podem variar conforme configuração):

### Etapas de Sucesso (Won)
- `NEW` - Novo
- `PREPARATION` - Preparação
- `PREPAYMENT_INVOICE` - Nota fiscal pré-pagamento ✅ (filtrada)
- `EXECUTING` - Em execução ✅ (filtrada)
- `FINAL_INVOICE` - Nota fiscal final
- `WON` - Ganho

### Etapas de Perda (Lost)
- `LOST` - Perdido
- `APOLOGY` - Desculpas

### Etapas Customizadas
- Podem variar conforme sua configuração
- Podem ter nomes diferentes em português

---

## ⚙️ Etapas Atualmente Filtradas

No arquivo `index/js/deals.js`, linha 38:

```javascript
filter["=STAGE_ID"] = ["PREPAYMENT_INVOICE", "EXECUTING"];
```

**Apenas negócios nestas 2 etapas são exibidos:**
- ✅ `PREPAYMENT_INVOICE` - Nota fiscal pré-pagamento
- ✅ `EXECUTING` - Em execução

---

## 🔧 Como Alterar as Etapas Filtradas

### Opção 1: Adicionar Mais Etapas

Edite o arquivo `index/js/deals.js`, linha 38:

```javascript
// Exemplo: incluir mais etapas
filter["=STAGE_ID"] = [
  "PREPAYMENT_INVOICE", 
  "EXECUTING",
  "NEW",              // Adicionar etapa "Novo"
  "PREPARATION",      // Adicionar etapa "Preparação"
  "FINAL_INVOICE"     // Adicionar etapa "Nota fiscal final"
];
```

### Opção 2: Remover Filtro (Mostrar Todas)

Comente ou remova a linha 38:

```javascript
// filter["=STAGE_ID"] = ["PREPAYMENT_INVOICE", "EXECUTING"];
```

Isso fará com que **TODOS** os negócios sejam exibidos, independente da etapa.

### Opção 3: Filtrar Apenas uma Etapa

```javascript
filter["=STAGE_ID"] = ["EXECUTING"];  // Apenas "Em execução"
```

---

## 📝 Notas Importantes

1. **IDs das Etapas:**
   - Os IDs são **case-sensitive** (maiúsculas/minúsculas importam)
   - Use exatamente como aparecem no Bitrix24

2. **Etapas Customizadas:**
   - Se você criou etapas customizadas, use o ID exato delas
   - Execute `window.listarTodasEtapas()` para ver os IDs corretos

3. **Categorias:**
   - Diferentes categorias de negócios podem ter etapas diferentes
   - O filtro atual funciona para todas as categorias

4. **Performance:**
   - Filtrar por etapas reduz a quantidade de negócios carregados
   - Isso melhora a performance da aplicação

---

## 🎯 Exemplo de Uso

### Ver todas as etapas disponíveis:
```javascript
window.listarTodasEtapas()
```

### Ver apenas negócios em "Novo" e "Preparação":
```javascript
// Editar deals.js linha 38:
filter["=STAGE_ID"] = ["NEW", "PREPARATION"];
```

### Ver todos os negócios (sem filtro de etapa):
```javascript
// Comentar linha 38 em deals.js:
// filter["=STAGE_ID"] = ["PREPAYMENT_INVOICE", "EXECUTING"];
```

---

## 🔗 Referências

- [Documentação Bitrix24 - Etapas de Negócios](https://dev.1c-bitrix.ru/rest_help/crm/cdeals/crm_deal_stage.php)
- [API crm.status.list](https://dev.1c-bitrix.ru/rest_help/crm/crm_status_list.php)



