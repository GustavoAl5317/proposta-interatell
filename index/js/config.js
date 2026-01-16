// js/config.js

let CONTACT_DATA = null;

// ====== CONFIG ======
let PRODUCT_GROUPS = ["Sem grupo"];
let ACTIVE_GROUP_FILTER = null;

const CRM_TEMPLATE_ID = 159;
const ENTITY_TYPE_ID_DEAL = 2;
const BACKEND_URL = 'https://34b27fade43f.ngrok-free.app/bitrix-download';
const LIST_ID = 55; // Lista de produtos/itens da proposta
const VERSION_LIST_ID = 59; // Lista de versionamento de propostas
window.VERSION_LIST_ID = VERSION_LIST_ID; // Expor globalmente

window.PRODUCT_CUSTOM_FIELDS = {
  PARTNUMBER:      'PROPERTY_171',
  PARTNUMBER_TYPE: 'PROPERTY_173',
  NCM:             'PROPERTY_175',

  COST:       'UF_CRM_COST',     // mantenha como está (se isso for UF mesmo no seu portal)
  SALE:       'UF_CRM_SALE',
  MARGIN:     'UF_CRM_MARGIN',
  IS_SERVICE: 'UF_CRM_IS_SERVICE'

};
const PRODUCT_CUSTOM_FIELDS = window.PRODUCT_CUSTOM_FIELDS;

// CAMPOS CUSTOMIZADOS DA EMPRESA (✅ AGORA GLOBAL)
window.COMPANY_CUSTOM_FIELDS = {
  CNPJ: 'UF_CRM_62C328883F39D',
  IE:   'UF_CRM_1763136375',
};
const COMPANY_CUSTOM_FIELDS = window.COMPANY_CUSTOM_FIELDS;

// BACKEND CNPJ
const GOV_CNPJ_BACKEND_URL = 'https://34b27fade43f.ngrok-free.app/cnpj-lookup';
window.GOV_CNPJ_BACKEND_URL = GOV_CNPJ_BACKEND_URL; // Expor globalmente

// API do Hub do Desenvolvedor (URL específica para busca automática de CNPJ)
const HUB_API_URL = 'https://34b27fade43f.ngrok-free.app/cnpj-lookup';
window.HUB_API_URL = HUB_API_URL; // Expor globalmente

// LISTA: campos opcionais
let LIST_FIELD_CODES = {};

// EMPRESA: possíveis campos de isenção
const COMPANY_ISENTO_FIELDS = ['UF_CRM_ISENTO_ICMS','UF_CRM_IE_ISENTA','UF_CRM_ISENCAO_ICMS'];

let CURRENT_USER = null;
let SELECTED_DEAL = null;
let COMPANY_DATA = null;

// CLIENT_OPTIONS - inicializado com valores padrão
let CLIENT_OPTIONS = {
  faturamentoUF: 'SP',
  isentoICMS: false,
  hasProducts: true,
  hasServices: true
};
window.CLIENT_OPTIONS = window.CLIENT_OPTIONS || CLIENT_OPTIONS;

let ALL_PRODUCTS = [];
let SELECTED_PRODUCTS = {}; // { [id]: {...} }

// Serviços
let ALL_SERVICES = [];
let SELECTED_SERVICES_CATALOG = {};
let MANUAL_SERVICES = []; // {NAME, QUANTITY, SALE/PRICE, CURRENCY_ID, GROUP}

// Fornecedor
let FORNECEDOR_DATA = null;
window.FORNECEDOR_DATA = window.FORNECEDOR_DATA || null;

// Wizard
let CURRENT_STEP = 5; // Step 5 (Versão) é o primeiro
const TOTAL_STEPS = 6;


let PRODUCT_SEARCH_TEXT = '';
let SERVICE_SEARCH_TEXT = '';
let PRODUCT_NEXT_START = 0;
let SERVICE_NEXT_START = 0;
