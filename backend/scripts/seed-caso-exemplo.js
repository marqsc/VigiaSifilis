require('dotenv').config();

const { createDatabasePool, getDatabaseConfig } = require('../src/config/database');

async function seedCasoExemplo({ pool = null, logger = console } = {}) {
  const databasePool = pool ?? createDatabasePool(getDatabaseConfig(process.env));
  const connection = await databasePool.getConnection();
  try {
    await connection.beginTransaction();

    const [existing] = await connection.execute('SELECT id FROM casos WHERE codigo = ? LIMIT 1', ['VS-0251']);
    if (existing.length > 0) {
      logger.log('Caso VS-0251 já existe no banco de dados.');
      await connection.rollback();
      return { provisionado: false, codigo: 'VS-0251' };
    }

    // 1. Paciente
    const cpfLimpo = '52998224725';
    const [pacienteRows] = await connection.execute('SELECT id FROM pacientes WHERE cpf = ? LIMIT 1', [cpfLimpo]);
    let pacienteId;
    if (pacienteRows.length > 0) {
      pacienteId = pacienteRows[0].id;
    } else {
      const [pacResult] = await connection.execute(
        'INSERT INTO pacientes (nome, cpf, contato) VALUES (?, ?, ?)',
        ['Fernanda Alves', cpfLimpo, '(71) 9 8452-9876']
      );
      pacienteId = pacResult.insertId;
    }

    // 2. Caso
    const [casoResult] = await connection.execute(
      'INSERT INTO casos (codigo, paciente_id, semanas_gestacionais, status_acompanhamento) VALUES (?, ?, ?, ?)',
      ['VS-0251', pacienteId, 28, 'Acompanhamento ativo']
    );
    const casoId = casoResult.insertId;

    // 3. Acompanhamento
    const [acompResult] = await connection.execute(`
      INSERT INTO acompanhamentos (
        caso_id,
        realizou_pre_natal,
        unidade_equipe_pre_natal,
        idade_gestacional_diagnostico,
        resultado_teste_treponemico,
        tipo_teste_treponemico,
        data_teste_treponemico,
        resultado_teste_nao_treponemico,
        titulacao_teste_nao_treponemico,
        data_teste_nao_treponemico,
        classificacao_clinica,
        esquema_prescrito_gestante,
        medicamento,
        justificativa_lesao_dose_unica,
        tratamento_reiniciado,
        justificativa_reinicio,
        parceiro_convocado,
        parceiro_tratado,
        parceiro_tratado_concomitante,
        esquema_tratamento_parceiro,
        motivo_nao_tratar_parceiro,
        necessidade_busca_ativa,
        pendencia_descricao,
        prazo_pendencia,
        classificacao_tratamento
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `, [
      casoId,
      true,
      'APS Norte · Equipe 04',
      '2_TRIMESTRE',
      'REAGENTE',
      'Teste Rápido (Imunocromatografia)',
      '2026-08-08',
      'REAGENTE',
      '1:32',
      '2026-08-10',
      'LATENTE_RECENTE',
      '03_DOSES',
      'Penicilina benzatina · 7,2 milhões UI',
      false,
      false,
      null,
      true,
      false,
      false,
      null,
      'Parceiro convocado, porém não compareceu à unidade de saúde após tentativas de contato.',
      true,
      'Confirmar aplicação na APS Norte. Última tentativa de contato em 24/08.',
      '3ª dose até 26/08',
      'ADEQUADO',
    ]);
    const acompId = acompResult.insertId;

    // 4. Doses
    await connection.execute(`
      INSERT INTO doses_gestante (acompanhamento_id, numero_dose, data_prevista, data_aplicada, situacao, unidade_aplicacao, responsavel)
      VALUES
        (?, 1, '2026-08-12', '2026-08-12', 'APLICADA', 'APS Norte · Equipe 04', 'Enfª. Carla Santos'),
        (?, 2, '2026-08-19', '2026-08-19', 'APLICADA', 'APS Norte · Equipe 04', 'Enfª. Carla Santos'),
        (?, 3, '2026-08-26', NULL, 'PREVISTA', NULL, NULL)
    `, [acompId, acompId, acompId]);

    // 5. VDRL Seguimento
    await connection.execute(`
      INSERT INTO vdrl_seguimento (acompanhamento_id, numero_sequencial, data_exame, titulacao)
      VALUES (?, 1, '2026-09-15', '1:16')
    `, [acompId]);

    // 6. Busca Ativa Contatos
    await connection.execute(`
      INSERT INTO busca_ativa_contatos (acompanhamento_id, data_contato, tipo_contato, profissional, resultado, necessidade_continuar)
      VALUES
        (?, '2026-08-24', 'LIGACAO_TELEFONICA', 'Agente Comunitário de Saúde (ACS)', 'Chamou até a caixa postal, sem atendimento.', true),
        (?, '2026-08-22', 'MENSAGEM_WHATSAPP', 'Equipe de Enfermagem', 'Mensagem recebida, porém sem confirmação de leitura.', true)
    `, [acompId, acompId]);

    await connection.commit();
    logger.log('Caso de exemplo VS-0251 provisionado com sucesso!');
    return { provisionado: true, codigo: 'VS-0251' };
  } catch (error) {
    await connection.rollback();
    logger.error('Erro ao provisionar caso de exemplo:', error.message);
    throw error;
  } finally {
    connection.release();
    if (!pool) {
      await databasePool.end();
    }
  }
}

if (require.main === module) {
  seedCasoExemplo({ logger: console }).catch((error) => {
    process.exitCode = 1;
  });
}

module.exports = { seedCasoExemplo };
