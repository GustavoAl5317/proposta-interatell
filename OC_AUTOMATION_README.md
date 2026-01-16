# Agente de Automação - Ordem de Compra (OC)

## Descrição

Este agente automatiza a geração de documentos de **Ordem de Compra** a partir de negócios no Bitrix24 que possuem propostas relacionadas.

## Funcionalidades

- ✅ Monitora o Kanban "Backlog Inside Sales" na coluna "1 - Backlog / Elaboração de OC"
- ✅ Identifica negócios com propostas relacionadas
- ✅ **Separa automaticamente produtos de serviços Interatell**
- ✅ **Gera Ordem de Compra (OC) para produtos** e salva em `ufCrm7_1658411786`
- ✅ **Gera Ordem de Serviço (OS) para serviços Interatell** e salva em `ufCrm7_1679085832`
- ✅ Extrai dados completos do cliente, fornecedor e itens
- ✅ Valida dados antes de gerar
- ✅ Sistema de logs detalhado

## Configuração

### Kanban e Stage

- **Tipo de Negócio**: 129 (Inside Sales)
- **Categoria**: 13
- **Stage Alvo**: `DT129_13:NEW` ("1 - Backlog / Elaboração de OC")
- **URL do Kanban**: https://interatell.bitrix24.com.br/crm/type/129/kanban/category/13/

### Campos Customizados do Negócio

- **Número da Proposta**: `UF_CRM_1655489404344` - Campo que contém o número da proposta anexada
- **Ordem de Compra**: `ufCrm7_1658411786`
- **Ordem de Serviço**: `ufCrm7_1679085832`

### Listas Utilizadas

- **Lista 55**: Lista de produtos/itens da proposta (também armazena cliente/fornecedor)
- **Lista 59**: Lista de versionamento de propostas

## Como Usar

### 1. Executar Automação Completa

No console do navegador (F12), execute:

```javascript
// Processa todos os negócios no stage e gera OCs
window.runOCAutomation()
  .then(result => {
    console.log('Resultado:', result);
  })
  .catch(error => {
    console.error('Erro:', error);
  });
```

### 2. Processar um Negócio Específico

```javascript
// Buscar um negócio específico
BX24.callMethod('crm.deal.get', { id: 12345 }, function(res) {
  if (!res.error()) {
    const deal = res.data();
    window.processDealForOC(deal)
      .then(result => {
        console.log('OC gerada:', result);
      });
  }
});
```

### 3. Usar API Simplificada

```javascript
// Acessar via objeto global
window.OCAutomation.run()
  .then(result => console.log(result));
```

## Separação de Produtos e Serviços

O agente **automaticamente separa** os itens da proposta em:

- **Produtos**: Itens com `ITEM_TYPE` diferente de `SRV` (HW, SW, LC, etc.)
- **Serviços Interatell**: Itens com `ITEM_TYPE === 'SRV'`

### Comportamento

- **Se houver produtos**: Gera **Ordem de Compra (OC)** e salva o número no campo `ufCrm7_1658411786`
- **Se houver serviços Interatell**: Gera **Ordem de Serviço (OS)** e salva o documento completo no campo `ufCrm7_1679085832`

Ambos os documentos podem ser gerados simultaneamente se a proposta contiver produtos e serviços.

## Estrutura dos Documentos Gerados

### Ordem de Compra (OC)

O documento de OC retornado possui a seguinte estrutura:

```javascript
{
  cabecalho: {
    numeroOC: "OC-12345-1234567890",
    data: "15/01/2024",
    referenciaNegocio: "Negócio #12345 - Título do Negócio",
    referenciaProposta: "Proposta #67890 - Título da Proposta"
  },
  cliente: {
    id: 100,
    razaoSocial: "Empresa Exemplo Ltda",
    nomeFantasia: "Exemplo",
    cnpj: "12345678000190",
    ie: "123456789012",
    endereco: {
      logradouro: "Rua Exemplo, 123",
      cidade: "São Paulo",
      estado: "SP",
      cep: "01234-567",
      bairro: "Centro"
    },
    contato: {
      telefone: "(11) 1234-5678",
      email: "contato@exemplo.com",
      website: "www.exemplo.com"
    }
  },
  contato: {
    id: 200,
    nome: "João Silva",
    cargo: "Gerente",
    telefone: "(11) 9876-5432",
    email: "joao@exemplo.com"
  },
  fornecedor: {
    razaoSocial: "Interatell Tecnologia Ltda",
    nomeFantasia: "Interatell",
    cnpj: "",
    endereco: {
      cidade: "Barueri",
      estado: "SP"
    }
  },
  itens: [
    {
      produtoId: 300,
      codigo: "PROD-001",
      descricao: "Produto Exemplo",
      quantidade: 10,
      valorUnitario: 100.00,
      total: 1000.00,
      unidade: "UN",
      ncm: "12345678",
      moeda: "BRL",
      desconto: 0,
      imposto: 18
    }
  ],
  totais: {
    subtotal: 1000.00,
    descontos: 0,
    impostos: 180.00,
    totalGeral: 1180.00
  },
  observacoes: ""
}
```

### Ordem de Serviço (OS)

O documento de OS retornado possui a seguinte estrutura:

```javascript
{
  cabecalho: {
    numeroOS: "OS-12345-1234567890",
    data: "15/01/2024",
    referenciaNegocio: "Negócio #12345 - Título do Negócio",
    referenciaProposta: "Proposta #67890 - Título da Proposta"
  },
  cliente: { ... },
  contato: { ... },
  fornecedor: {
    razaoSocial: "Interatell Tecnologia Ltda",
    nomeFantasia: "Interatell",
    // ...
  },
  itens: [ /* Apenas serviços Interatell */ ],
  totais: { ... },
  observacoes: "Serviços prestados pela Interatell"
}
```

## Resultado da Execução

A função retorna um objeto com o seguinte formato:

```javascript
{
  total: 5,              // Total de negócios encontrados
  processed: 5,          // Total processados
  success: 3,            // Documentos gerados com sucesso
  skipped: 1,            // Negócios pulados (sem proposta)
  errors: 1,             // Erros encontrados
  duration: "12.34",     // Tempo de execução em segundos
  results: [             // Array com resultado de cada negócio
    {
      dealId: 12345,
      status: "success",  // "success" | "skipped" | "error" | "warning"
      referenciaProposta: 67890,
      cliente: { ... },
      fornecedor: { ... },
      produtos: [ ... ],  // Array de produtos
      servicos: [ ... ],  // Array de serviços Interatell
      
      // Dados da OC (se houver produtos)
      ocNumber: "OC-12345-1234567890",
      ocDocument: { ... },
      ocTotais: { ... },
      ocStatus: "success", // "success" | "error" | "warning"
      
      // Dados da OS (se houver serviços)
      osNumber: "OS-12345-1234567890",
      osDocument: { ... },
      osTotais: { ... },
      osStatus: "success" // "success" | "error" | "warning"
    },
    // ... outros resultados
  ]
}
```

## Logs

O agente gera logs detalhados no console:

- `[OC-AUTOMATION]` - Logs gerais
- `✅` - Sucesso
- `❌` - Erro
- `⏭️` - Pulado

### Exemplo de Log

```
[OC-AUTOMATION] Buscando negócios no stage DT129_13:NEW...
[OC-AUTOMATION] ✅ Encontrados 5 negócios no stage
[OC-AUTOMATION] Processando negócio #12345: Título do Negócio
[OC-AUTOMATION] Verificando proposta relacionada para negócio #12345...
[OC-AUTOMATION] ✅ Proposta encontrada: Quote #67890
[OC-AUTOMATION] Extraindo dados do cliente (Company #100)...
[OC-AUTOMATION] ✅ Dados do cliente extraídos
[OC-AUTOMATION] ✅ OC gerada com sucesso para negócio #12345
```

## Sistema de Versões

O agente utiliza um sistema inteligente de versionamento:

1. **Busca o número da proposta** do campo `UF_CRM_1655489404344` do negócio
2. **Compara com as versões** disponíveis na lista de versionamento (Lista 59)
3. **Identifica a versão correta** que corresponde ao número da proposta
4. **Usa os dados da versão correta** para gerar os documentos

Isso garante que os documentos sejam gerados com os dados da versão específica da proposta anexada ao negócio.

## Armazenamento de Cliente/Fornecedor

O agente **automaticamente salva** os dados de cliente e fornecedor na lista (Lista 55) para cada proposta processada:

- **Quando**: Sempre que uma proposta é processada com sucesso
- **Onde**: Lista 55 (mesma lista de produtos)
- **Formato**: Registro especial com nome "Cliente/Fornecedor - Proposta #[ID]"
- **Atualização**: Se já existir registro para a proposta, ele é atualizado

Isso permite rastreabilidade e histórico de cliente/fornecedor por proposta.

## Validações

O agente valida os seguintes dados antes de gerar os documentos:

- ✅ Número da proposta: deve estar preenchido no campo `UF_CRM_1655489404344`
- ✅ Versão encontrada: deve existir versão correspondente na lista de versionamento
- ✅ Cliente: razão social obrigatória
- ✅ Fornecedor: razão social obrigatória
- ✅ Itens: pelo menos um item deve existir (produtos para OC, serviços para OS)

Se algum dado estiver ausente, o documento será gerado com marcação "DADOS PENDENTES" nos campos faltantes.

## Campos Salvos no Negócio

### Campo `ufCrm7_1658411786` (Ordem de Compra)
- **Quando**: Se houver produtos na proposta
- **Valor**: Número da OC gerada (ex: `OC-12345-1234567890`)

### Campo `ufCrm7_1679085832` (Ordem de Serviço)
- **Quando**: Se houver serviços Interatell na proposta
- **Valor**: Número da OS + documento completo formatado em texto

## Fluxo de Processamento

1. **Buscar Negócios**: Busca todos os negócios no stage `DT129_13:NEW`
2. **Buscar Número da Proposta**: Lê o campo `UF_CRM_1655489404344` do negócio para obter o número da proposta
3. **Encontrar Versão Correta**:
   - Busca todas as versões do negócio na lista de versionamento (Lista 59)
   - Compara o número da proposta com os QUOTE_IDs das versões
   - Identifica qual versão usar baseada no número da proposta
4. **Verificar Proposta**: Busca a proposta (quote) correspondente à versão encontrada
5. **Extrair Dados**:
   - Dados do cliente (empresa)
   - Dados do contato (pessoa)
   - Dados do fornecedor
   - Itens da proposta (produtos/serviços) - **separados por tipo**
6. **Salvar Cliente/Fornecedor**: Salva ou atualiza cliente e fornecedor na lista (Lista 55) para a proposta
7. **Processar Produtos** (se houver):
   - Gerar documento de Ordem de Compra (OC)
   - Validar dados
   - Salvar número da OC no campo `ufCrm7_1658411786`
8. **Processar Serviços Interatell** (se houver):
   - Gerar documento de Ordem de Serviço (OS)
   - Validar dados
   - Salvar documento completo no campo `ufCrm7_1679085832`
9. **Retornar Resultado**: Retorna os documentos gerados ou erros

## Personalização

### Configurações

As configurações podem ser ajustadas no objeto `OC_AUTOMATION_CONFIG`:

```javascript
const OC_AUTOMATION_CONFIG = {
  DEAL_TYPE_ID: 129,
  STAGE_ID: "DT129_13:NEW",
  CATEGORY_ID: 13,
  FIELD_ORDEM_COMPRA: "ufCrm7_1658411786",
  FIELD_ORDEM_SERVICO: "ufCrm7_1679085832",
  ENABLE_LOGS: true,
  LOG_PREFIX: "[OC-AUTOMATION]"
};
```

### Fornecedor Padrão

O fornecedor padrão é configurado na função `extractSupplierData()`. Para personalizar, edite o objeto `defaultSupplier`:

```javascript
const defaultSupplier = {
  razaoSocial: 'Interatell Tecnologia Ltda',
  nomeFantasia: 'Interatell',
  // ... outros campos
};
```

## Troubleshooting

### Nenhum negócio encontrado

- Verifique se o stage está correto: `DT129_13:NEW`
- Verifique se o tipo de negócio está correto: `129`
- Verifique se a categoria está correta: `13`

### Proposta não encontrada

- Verifique se o campo `UF_CRM_1655489404344` está preenchido no negócio
- Verifique se o número da proposta corresponde a uma quote existente
- Verifique se há versões cadastradas na lista de versionamento (Lista 59)
- Verifique se o negócio tem quotes vinculadas

### Versão não encontrada

- Verifique se existe versão na lista de versionamento (Lista 59) com o QUOTE_ID correspondente
- Verifique se o número da proposta no campo `UF_CRM_1655489404344` está correto
- O agente usará a quote mais recente como fallback se não encontrar versão

### Dados incompletos

- Verifique se a empresa tem CNPJ cadastrado
- Verifique se a proposta tem produtos/serviços
- Verifique os logs para identificar campos faltantes
- Verifique se cliente/fornecedor foram salvos na lista

## Próximos Passos

Possíveis melhorias futuras:

- [ ] Salvar OC gerada como arquivo/documento no Bitrix24
- [ ] Enviar OC por email automaticamente
- [ ] Atualizar campo "Ordem de Compra" no negócio com número da OC
- [ ] Interface visual para visualizar OCs geradas
- [ ] Exportar OC em PDF
- [ ] Integração com sistema de compras

## Suporte

Para dúvidas ou problemas, verifique os logs no console do navegador (F12).
