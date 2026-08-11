import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey } from 'typeorm';

export class CreateProviderCommissionAndSessionTables1766000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Criar tabela provider_commissions
    const providerCommissionTableExists = await queryRunner.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'provider_commissions'`
    );

    if (Number(providerCommissionTableExists[0]?.count || 0) === 0) {
      await queryRunner.createTable(
        new Table({
          name: 'provider_commissions',
          columns: [
            {
              name: 'id',
              type: 'int',
              isPrimary: true,
              isGenerated: true,
              generationStrategy: 'increment',
            },
            {
              name: 'provider_id',
              type: 'int',
              isNullable: false,
            },
            {
              name: 'commission_rate',
              type: 'decimal',
              precision: 5,
              scale: 2,
              comment: 'Taxa de comissão em percentagem (ex: 8.00 = 8%)',
            },
            {
              name: 'notes',
              type: 'text',
              isNullable: true,
            },
            {
              name: 'is_active',
              type: 'tinyint',
              width: 1,
              default: 1,
            },
            {
              name: 'created_at',
              type: 'timestamp',
              default: 'CURRENT_TIMESTAMP',
            },
            {
              name: 'created_by',
              type: 'int',
              isNullable: true,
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
            },
            {
              name: 'deleted_at',
              type: 'timestamp',
              isNullable: true,
            },
            {
              name: 'deleted_by',
              type: 'int',
              isNullable: true,
            },
          ],
        }),
        true,
      );

      // Criar índices para provider_commissions
      await queryRunner.createIndex(
        'provider_commissions',
        new TableIndex({
          name: 'IDX_PROVIDER_COMMISSIONS_PROVIDER_ID',
          columnNames: ['provider_id'],
        }),
      );

      // Criar foreign keys
      await queryRunner.createForeignKey(
        'provider_commissions',
        new TableForeignKey({
          columnNames: ['provider_id'],
          referencedColumnNames: ['id'],
          referencedTableName: 'providers',
          onDelete: 'CASCADE',
        }),
      );

      await queryRunner.createForeignKey(
        'provider_commissions',
        new TableForeignKey({
          columnNames: ['created_by'],
          referencedColumnNames: ['id'],
          referencedTableName: 'users',
          onDelete: 'SET NULL',
        }),
      );

      await queryRunner.createForeignKey(
        'provider_commissions',
        new TableForeignKey({
          columnNames: ['updated_by'],
          referencedColumnNames: ['id'],
          referencedTableName: 'users',
          onDelete: 'SET NULL',
        }),
      );
    }

    // Criar tabela sessions
    const sessionTableExists = await queryRunner.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sessions'`
    );

    if (Number(sessionTableExists[0]?.count || 0) === 0) {
      await queryRunner.createTable(
        new Table({
          name: 'sessions',
          columns: [
            {
              name: 'id',
              type: 'int',
              isPrimary: true,
              isGenerated: true,
              generationStrategy: 'increment',
            },
            {
              name: 'user_id',
              type: 'int',
              isNullable: true,
            },
            {
              name: 'session_id',
              type: 'varchar',
              length: '100',
              isNullable: true,
            },
            {
              name: 'traffic_source',
              type: 'enum',
              enum: ['organic', 'paid', 'social', 'referral', 'direct', 'email', 'other'],
              default: "'direct'",
            },
            {
              name: 'referrer',
              type: 'varchar',
              length: '500',
              isNullable: true,
            },
            {
              name: 'utm_source',
              type: 'varchar',
              length: '100',
              isNullable: true,
            },
            {
              name: 'utm_medium',
              type: 'varchar',
              length: '100',
              isNullable: true,
            },
            {
              name: 'utm_campaign',
              type: 'varchar',
              length: '100',
              isNullable: true,
            },
            {
              name: 'ip_address',
              type: 'varchar',
              length: '45',
              isNullable: true,
            },
            {
              name: 'user_agent',
              type: 'text',
              isNullable: true,
            },
            {
              name: 'device_type',
              type: 'varchar',
              length: '10',
              isNullable: true,
            },
            {
              name: 'browser',
              type: 'varchar',
              length: '50',
              isNullable: true,
            },
            {
              name: 'os',
              type: 'varchar',
              length: '50',
              isNullable: true,
            },
            {
              name: 'country_code',
              type: 'varchar',
              length: '10',
              isNullable: true,
            },
            {
              name: 'page_views',
              type: 'int',
              default: 0,
            },
            {
              name: 'interactions',
              type: 'int',
              default: 0,
            },
            {
              name: 'is_bounce',
              type: 'tinyint',
              width: 1,
              default: 0,
            },
            {
              name: 'duration',
              type: 'int',
              isNullable: true,
              comment: 'Duração da sessão em segundos',
            },
            {
              name: 'created_at',
              type: 'timestamp',
              default: 'CURRENT_TIMESTAMP',
            },
            {
              name: 'ended_at',
              type: 'timestamp',
              isNullable: true,
            },
          ],
        }),
        true,
      );

      // Criar índices para sessions
      await queryRunner.createIndex(
        'sessions',
        new TableIndex({
          name: 'IDX_SESSIONS_CREATED_AT',
          columnNames: ['created_at'],
        }),
      );

      await queryRunner.createIndex(
        'sessions',
        new TableIndex({
          name: 'IDX_SESSIONS_USER_ID',
          columnNames: ['user_id'],
        }),
      );

      await queryRunner.createIndex(
        'sessions',
        new TableIndex({
          name: 'IDX_SESSIONS_TRAFFIC_SOURCE',
          columnNames: ['traffic_source'],
        }),
      );

      // Criar foreign key para user_id
      await queryRunner.createForeignKey(
        'sessions',
        new TableForeignKey({
          columnNames: ['user_id'],
          referencedColumnNames: ['id'],
          referencedTableName: 'users',
          onDelete: 'SET NULL',
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remover foreign keys primeiro
    const providerCommissionTableExists = await queryRunner.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'provider_commissions'`
    );

    if (Number(providerCommissionTableExists[0]?.count || 0) > 0) {
      const fks = await queryRunner.query(
        `SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'provider_commissions' 
         AND REFERENCED_TABLE_NAME IS NOT NULL`
      );

      for (const fk of fks) {
        try {
          await queryRunner.query(`ALTER TABLE provider_commissions DROP FOREIGN KEY ${fk.CONSTRAINT_NAME}`);
        } catch (e) {
          // Ignorar se não existir
        }
      }

      await queryRunner.dropTable('provider_commissions', true);
    }

    const sessionTableExists = await queryRunner.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sessions'`
    );

    if (Number(sessionTableExists[0]?.count || 0) > 0) {
      const fks = await queryRunner.query(
        `SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sessions' 
         AND REFERENCED_TABLE_NAME IS NOT NULL`
      );

      for (const fk of fks) {
        try {
          await queryRunner.query(`ALTER TABLE sessions DROP FOREIGN KEY ${fk.CONSTRAINT_NAME}`);
        } catch (e) {
          // Ignorar se não existir
        }
      }

      await queryRunner.dropTable('sessions', true);
    }
  }
}

