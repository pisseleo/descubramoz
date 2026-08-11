import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateConfigurationsTable1764000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Verificar se a tabela já existe
    const tableExists = await queryRunner.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'configurations'`
    );

    if (Number(tableExists[0]?.count || 0) === 0) {
      // Criar tabela se não existir
      await queryRunner.createTable(
        new Table({
          name: 'configurations',
          columns: [
            {
              name: 'id',
              type: 'int',
              isPrimary: true,
              isGenerated: true,
              generationStrategy: 'increment',
            },
            {
              name: 'configuration_type',
              type: 'varchar',
              length: '100',
              isUnique: true,
              comment: 'Tipo/chave da configuração (ex: site_title, maintenance_mode, etc.)',
            },
            {
              name: 'value',
              type: 'text',
              isNullable: true,
              comment: 'Valor da configuração',
            },
            {
              name: 'enabled',
              type: 'tinyint',
              width: 1,
              default: 1,
              comment: 'Se a configuração está ativa (1) ou desativada (0)',
            },
            {
              name: 'updated_at',
              type: 'timestamp',
              default: 'CURRENT_TIMESTAMP',
              onUpdate: 'CURRENT_TIMESTAMP',
            },
            {
              name: 'updated_by',
              type: 'int',
              isNullable: true,
              comment: 'ID do usuário que atualizou a configuração',
            },
          ],
        }),
        true,
      );

      // Criar índices
      await queryRunner.createIndex(
        'configurations',
        new TableIndex({
          name: 'IDX_CONFIGURATIONS_TYPE',
          columnNames: ['configuration_type'],
          isUnique: true,
        }),
      );

      await queryRunner.createIndex(
        'configurations',
        new TableIndex({
          name: 'IDX_CONFIGURATIONS_ENABLED',
          columnNames: ['enabled'],
        }),
      );

      await queryRunner.createIndex(
        'configurations',
        new TableIndex({
          name: 'IDX_CONFIGURATIONS_UPDATED_BY',
          columnNames: ['updated_by'],
        }),
      );
    } else {
      // Se a tabela já existe, verificar e adicionar colunas faltantes
      const dbNameResult: any[] = await queryRunner.query('SELECT DATABASE() as db');
      const dbName = dbNameResult[0]?.db;

      // Verificar se configuration_type existe
      const configTypeExists: any[] = await queryRunner.query(
        `SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.COLUMNS 
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'configurations' AND COLUMN_NAME = 'configuration_type'`,
        [dbName]
      );

      if (Number(configTypeExists[0]?.cnt || 0) === 0) {
        // Se não existe configuration_type, verificar se existe configuration_key e renomear
        const configKeyExists: any[] = await queryRunner.query(
          `SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.COLUMNS 
           WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'configurations' AND COLUMN_NAME = 'configuration_key'`,
          [dbName]
        );

        if (Number(configKeyExists[0]?.cnt || 0) > 0) {
          await queryRunner.query(
            `ALTER TABLE configurations CHANGE COLUMN configuration_key configuration_type VARCHAR(100) NOT NULL`
          );
        } else {
          await queryRunner.query(
            `ALTER TABLE configurations ADD COLUMN configuration_type VARCHAR(100) NOT NULL UNIQUE FIRST`
          );
        }
      }

      // Verificar se enabled existe
      const enabledExists: any[] = await queryRunner.query(
        `SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.COLUMNS 
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'configurations' AND COLUMN_NAME = 'enabled'`,
        [dbName]
      );

      if (Number(enabledExists[0]?.cnt || 0) === 0) {
        // Se não existe enabled, verificar se existe is_public e renomear
        const isPublicExists: any[] = await queryRunner.query(
          `SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.COLUMNS 
           WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'configurations' AND COLUMN_NAME = 'is_public'`,
          [dbName]
        );

        if (Number(isPublicExists[0]?.cnt || 0) > 0) {
          await queryRunner.query(
            `ALTER TABLE configurations CHANGE COLUMN is_public enabled TINYINT(1) NOT NULL DEFAULT 1`
          );
        } else {
          await queryRunner.query(
            `ALTER TABLE configurations ADD COLUMN enabled TINYINT(1) NOT NULL DEFAULT 1 AFTER value`
          );
        }
      }

      // Garantir que updated_at existe
      const updatedAtExists: any[] = await queryRunner.query(
        `SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.COLUMNS 
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'configurations' AND COLUMN_NAME = 'updated_at'`,
        [dbName]
      );

      if (Number(updatedAtExists[0]?.cnt || 0) === 0) {
        await queryRunner.query(
          `ALTER TABLE configurations ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`
        );
      }

      // Garantir que updated_by existe
      const updatedByExists: any[] = await queryRunner.query(
        `SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.COLUMNS 
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'configurations' AND COLUMN_NAME = 'updated_by'`,
        [dbName]
      );

      if (Number(updatedByExists[0]?.cnt || 0) === 0) {
        await queryRunner.query(
          `ALTER TABLE configurations ADD COLUMN updated_by INT NULL AFTER updated_at`
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Não remover a tabela se já existia antes, apenas reverter alterações se necessário
    const tableExists = await queryRunner.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'configurations'`
    );

    if (Number(tableExists[0]?.count || 0) > 0) {
      // Remover índices
      try {
        await queryRunner.query(`DROP INDEX IDX_CONFIGURATIONS_TYPE ON configurations`);
      } catch (e) {
        // Índice pode não existir
      }

      try {
        await queryRunner.query(`DROP INDEX IDX_CONFIGURATIONS_ENABLED ON configurations`);
      } catch (e) {
        // Índice pode não existir
      }

      try {
        await queryRunner.query(`DROP INDEX IDX_CONFIGURATIONS_UPDATED_BY ON configurations`);
      } catch (e) {
        // Índice pode não existir
      }
    }
  }
}

