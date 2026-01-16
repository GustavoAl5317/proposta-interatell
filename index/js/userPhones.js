// js/userPhones.js
/**
 * Helper para buscar telefones de USUÁRIOS (não CRM) relacionados a um negócio
 * 
 * Grupos:
 * 1) Responsável do negócio (ASSIGNED_BY_ID)
 * 2) Gerente do responsável (UF_HEAD_ID, UF_MANAGER_ID, UF_CRM_MANAGER_ID, ou via departamento)
 * 3) Supervisor (campo customizado UF_CRM_1765550733 do Deal)
 * 4) Engenharia (cards SPA 178 vinculados ao negócio)
 */

// =========================
// Utilitários: Promisificar BX24.callMethod
// =========================
function promisifyBX24Call(method, params) {
  return new Promise((resolve, reject) => {
    BX24.callMethod(method, params, function(res) {
      if (res.error()) {
        reject(new Error(res.error()));
      } else {
        resolve(res.data());
      }
    });
  });
}

// =========================
// Helper: Buscar telefones de um usuário
// =========================
/**
 * Busca telefones de um usuário
 * @param {number} userId - ID do usuário
 * @returns {Promise<{id: number, nome: string, email: string, personalPhone: string|null, workPhone: string|null}>}
 */
async function fetchUserPhones(userId) {
  if (!userId || userId <= 0) {
    console.warn('[UserPhones] ID de usuário inválido:', userId);
    return null;
  }

  try {
    console.log('[UserPhones] Buscando usuário ID:', userId);
    
    // Buscar dados do usuário
    const users = await promisifyBX24Call('user.get', { ID: userId });
    
    if (!users || !Array.isArray(users) || users.length === 0) {
      console.warn('[UserPhones] Usuário não encontrado:', userId);
      return null;
    }

    const user = users[0];
    const nome = [user.NAME, user.LAST_NAME].filter(Boolean).join(' ').trim() || '';
    const email = user.EMAIL || '';
    
    // Prioridade: PERSONAL_MOBILE > PERSONAL_PHONE > null
    const personalPhone = user.PERSONAL_MOBILE || user.PERSONAL_PHONE || null;
    const workPhone = user.WORK_PHONE || null;

    const result = {
      id: Number(userId),
      nome: nome,
      email: email,
      personalPhone: personalPhone ? String(personalPhone).trim() : null,
      workPhone: workPhone ? String(workPhone).trim() : null
    };

    console.log('[UserPhones] ✅ Usuário encontrado:', result.nome, {
      personalPhone: result.personalPhone,
      workPhone: result.workPhone
    });

    return result;
  } catch (error) {
    console.error('[UserPhones] ❌ Erro ao buscar usuário ID', userId, ':', error);
    return null;
  }
}

// =========================
// 1) Responsável do Negócio
// =========================
/**
 * Busca telefones do responsável do negócio
 * @param {number} dealId - ID do negócio
 * @returns {Promise<{id: number, nome: string, email: string, personalPhone: string|null, workPhone: string|null}|null>}
 */
async function buscarResponsavelPhones(dealId) {
  try {
    console.log('[UserPhones] [Responsável] Buscando negócio ID:', dealId);
    
    const deal = await promisifyBX24Call('crm.deal.get', { id: dealId });
    
    if (!deal || !deal.ASSIGNED_BY_ID) {
      console.log('[UserPhones] [Responsável] Negócio sem ASSIGNED_BY_ID');
      return null;
    }

    const responsavelId = deal.ASSIGNED_BY_ID;
    console.log('[UserPhones] [Responsável] ID do responsável:', responsavelId);
    
    return await fetchUserPhones(responsavelId);
  } catch (error) {
    console.error('[UserPhones] [Responsável] ❌ Erro:', error);
    return null;
  }
}

// =========================
// 2) Gerente do Responsável
// =========================
/**
 * Busca telefones do gerente do responsável
 * @param {number} responsavelId - ID do responsável
 * @returns {Promise<{id: number, nome: string, email: string, personalPhone: string|null, workPhone: string|null}|null>}
 */
async function buscarGerentePhones(responsavelId) {
  if (!responsavelId || responsavelId <= 0) {
    return null;
  }

  try {
    console.log('[UserPhones] [Gerente] Buscando gerente do responsável ID:', responsavelId);
    
    // Primeiro, listar campos disponíveis do usuário para descobrir campos UF_*
    const userFields = await promisifyBX24Call('user.fields', {});
    console.log('[UserPhones] [Gerente] Campos disponíveis do usuário:', Object.keys(userFields || {}));
    
    // Buscar dados do responsável
    const users = await promisifyBX24Call('user.get', { ID: responsavelId });
    
    if (!users || !Array.isArray(users) || users.length === 0) {
      console.warn('[UserPhones] [Gerente] Responsável não encontrado');
      return null;
    }

    const responsavel = users[0];
    let gerenteId = null;

    // Ordem de prioridade para buscar gerente:
    // 1. UF_HEAD_ID (chefe direto)
    // 2. UF_MANAGER_ID (gerente)
    // 3. UF_CRM_MANAGER_ID (gerente CRM)
    if (responsavel.UF_HEAD_ID) {
      gerenteId = responsavel.UF_HEAD_ID;
      console.log('[UserPhones] [Gerente] ✅ Encontrado via UF_HEAD_ID:', gerenteId);
    } else if (responsavel.UF_MANAGER_ID) {
      gerenteId = responsavel.UF_MANAGER_ID;
      console.log('[UserPhones] [Gerente] ✅ Encontrado via UF_MANAGER_ID:', gerenteId);
    } else if (responsavel.UF_CRM_MANAGER_ID) {
      gerenteId = responsavel.UF_CRM_MANAGER_ID;
      console.log('[UserPhones] [Gerente] ✅ Encontrado via UF_CRM_MANAGER_ID:', gerenteId);
    } else if (responsavel.UF_DEPARTMENT && responsavel.UF_DEPARTMENT.length > 0) {
      // Tentar via departamento
      try {
        const departmentId = Array.isArray(responsavel.UF_DEPARTMENT) 
          ? responsavel.UF_DEPARTMENT[0] 
          : responsavel.UF_DEPARTMENT;
        
        console.log('[UserPhones] [Gerente] Buscando via departamento ID:', departmentId);
        const department = await promisifyBX24Call('department.get', { ID: departmentId });
        
        if (department && department.UF_HEAD) {
          gerenteId = department.UF_HEAD;
          console.log('[UserPhones] [Gerente] ✅ Encontrado via departamento UF_HEAD:', gerenteId);
        }
      } catch (deptError) {
        console.warn('[UserPhones] [Gerente] Erro ao buscar via departamento:', deptError);
      }
    }

    if (!gerenteId || gerenteId <= 0) {
      console.log('[UserPhones] [Gerente] ⚠️ Nenhum gerente encontrado para o responsável');
      return null;
    }

    return await fetchUserPhones(gerenteId);
  } catch (error) {
    console.error('[UserPhones] [Gerente] ❌ Erro:', error);
    return null;
  }
}

// =========================
// 3) Supervisor
// =========================
/**
 * Busca telefones do supervisor (campo customizado UF_CRM_1765550733 do Deal)
 * @param {number} dealId - ID do negócio
 * @returns {Promise<{id: number, nome: string, email: string, personalPhone: string|null, workPhone: string|null}|null>}
 */
async function buscarSupervisorPhones(dealId) {
  try {
    console.log('[UserPhones] [Supervisor] Buscando negócio ID:', dealId);
    
    const deal = await promisifyBX24Call('crm.deal.get', { id: dealId });
    
    if (!deal) {
      console.warn('[UserPhones] [Supervisor] Negócio não encontrado');
      return null;
    }

    const supervisorField = 'UF_CRM_1765550733';
    const rawValue = deal[supervisorField];

    if (!rawValue) {
      console.log('[UserPhones] [Supervisor] Campo UF_CRM_1765550733 não preenchido');
      return null;
    }

    // Extrair ID do supervisor (pode vir em vários formatos)
    let supervisorId = null;

    if (typeof rawValue === 'number') {
      supervisorId = rawValue;
    } else if (typeof rawValue === 'string') {
      const num = Number(rawValue);
      if (!isNaN(num) && num > 0) {
        supervisorId = num;
      }
    } else if (Array.isArray(rawValue) && rawValue.length > 0) {
      const first = rawValue[0];
      if (typeof first === 'number') {
        supervisorId = first;
      } else if (typeof first === 'string') {
        const num = Number(first);
        if (!isNaN(num) && num > 0) {
          supervisorId = num;
        }
      } else if (first && typeof first === 'object') {
        supervisorId = first.VALUE || first.value || null;
        if (typeof supervisorId === 'string') {
          supervisorId = Number(supervisorId);
        }
      }
    } else if (rawValue && typeof rawValue === 'object') {
      supervisorId = rawValue.VALUE || rawValue.value || null;
      if (typeof supervisorId === 'string') {
        supervisorId = Number(supervisorId);
      }
    }

    console.log('[UserPhones] [Supervisor] ID extraído:', supervisorId);

    if (!supervisorId || supervisorId <= 0 || isNaN(supervisorId)) {
      console.warn('[UserPhones] [Supervisor] ⚠️ ID inválido extraído do campo');
      return null;
    }

    return await fetchUserPhones(supervisorId);
  } catch (error) {
    console.error('[UserPhones] [Supervisor] ❌ Erro:', error);
    return null;
  }
}

// =========================
// 4) Engenharia
// =========================
/**
 * Busca telefones dos responsáveis de Engenharia (cards SPA 178)
 * @param {number} dealId - ID do negócio
 * @returns {Promise<Array<{id: number, nome: string, email: string, personalPhone: string|null, workPhone: string|null}>>}
 */
async function buscarEngenhariaPhones(dealId) {
  try {
    console.log('[UserPhones] [Engenharia] Buscando cards de Engenharia para negócio ID:', dealId);
    
    // Buscar cards de Engenharia (SPA 178) vinculados ao negócio
    // Usa crm.item.list com entityTypeId: 178 e parentId2: dealId
    const response = await promisifyBX24Call('crm.item.list', {
      entityTypeId: 178,
      filter: { parentId2: Number(dealId) },
      order: { id: 'DESC' },
      select: ['id', 'stageId', 'assignedById', 'title', 'parentId2']
    });

    const items = (response && response.items) ? response.items : [];

    if (!items || items.length === 0) {
      console.log('[UserPhones] [Engenharia] Nenhum card de Engenharia encontrado');
      return [];
    }

    // Etapas válidas
    const etapasValidas = [
      'DT178_5:NEW',
      'DT178_5:UC_KS47WB',
      'DT178_5:CLIENT',
      'DT178_5:UC_YQUEN1',
      'DT178_5:SUCCESS',
      'DT178_5:FAIL'
    ];

    const resultados = [];
    const userIdsProcessados = new Set(); // Evitar duplicatas

    for (const card of items) {
      // Verificar se está em etapa válida
      if (!etapasValidas.includes(card.stageId)) {
        console.log('[UserPhones] [Engenharia] Card', card.id, 'em etapa inválida:', card.stageId);
        continue;
      }

      const responsavelId = card.assignedById;
      
      if (!responsavelId || userIdsProcessados.has(responsavelId)) {
        continue;
      }

      userIdsProcessados.add(responsavelId);
      
      const userPhones = await fetchUserPhones(responsavelId);
      if (userPhones) {
        resultados.push(userPhones);
      }
    }

    console.log('[UserPhones] [Engenharia] ✅ Encontrados', resultados.length, 'responsável(is)');
    return resultados;
  } catch (error) {
    console.error('[UserPhones] [Engenharia] ❌ Erro:', error);
    return [];
  }
}

// =========================
// Função Principal
// =========================
/**
 * Busca telefones de todos os grupos relacionados a um negócio
 * @param {number} dealId - ID do negócio
 * @returns {Promise<{
 *   responsavel: {id, nome, email, personalPhone, workPhone}|null,
 *   gerente: {id, nome, email, personalPhone, workPhone}|null,
 *   supervisor: {id, nome, email, personalPhone, workPhone}|null,
 *   engenharia: Array<{id, nome, email, personalPhone, workPhone}>
 * }>}
 */
async function getPhonesByDeal(dealId) {
  if (!dealId || dealId <= 0) {
    console.error('[UserPhones] ❌ Deal ID inválido:', dealId);
    return {
      responsavel: null,
      gerente: null,
      supervisor: null,
      engenharia: []
    };
  }

  console.log('═══════════════════════════════════════════════════════════');
  console.log('[UserPhones] 🚀 Iniciando busca de telefones para Deal ID:', dealId);
  console.log('═══════════════════════════════════════════════════════════');

  try {
    // Buscar responsável primeiro (necessário para buscar gerente)
    const responsavel = await buscarResponsavelPhones(dealId);
    
    // Buscar gerente (depende do responsável)
    const gerente = responsavel ? await buscarGerentePhones(responsavel.id) : null;
    
    // Buscar supervisor (independente)
    const supervisor = await buscarSupervisorPhones(dealId);
    
    // Buscar engenharia (independente)
    const engenharia = await buscarEngenhariaPhones(dealId);

    const resultado = {
      responsavel: responsavel,
      gerente: gerente,
      supervisor: supervisor,
      engenharia: engenharia
    };

    console.log('═══════════════════════════════════════════════════════════');
    console.log('[UserPhones] ✅ Resultado final:');
    console.log('  Responsável:', resultado.responsavel ? resultado.responsavel.nome : 'não encontrado');
    console.log('  Gerente:', resultado.gerente ? resultado.gerente.nome : 'não encontrado');
    console.log('  Supervisor:', resultado.supervisor ? resultado.supervisor.nome : 'não encontrado');
    console.log('  Engenharia:', resultado.engenharia.length, 'responsável(is)');
    console.log('═══════════════════════════════════════════════════════════');

    return resultado;
  } catch (error) {
    console.error('[UserPhones] ❌ Erro geral:', error);
    return {
      responsavel: null,
      gerente: null,
      supervisor: null,
      engenharia: []
    };
  }
}

// =========================
// Expor globalmente
// =========================
window.fetchUserPhones = fetchUserPhones;
window.getPhonesByDeal = getPhonesByDeal;
window.buscarResponsavelPhones = buscarResponsavelPhones;
window.buscarGerentePhones = buscarGerentePhones;
window.buscarSupervisorPhones = buscarSupervisorPhones;
window.buscarEngenhariaPhones = buscarEngenhariaPhones;

