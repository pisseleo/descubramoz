import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateHiddenPointsTable1700000000026 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'hidden_points',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'type',
            type: 'enum',
            enum: ['provider', 'tourist_point', 'auxiliary_service', 'custom'],
            default: "'custom'",
          },
          {
            name: 'name',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'latitude',
            type: 'decimal',
            precision: 10,
            scale: 8,
          },
          {
            name: 'longitude',
            type: 'decimal',
            precision: 11,
            scale: 8,
          },
          {
            name: 'reason',
            type: 'enum',
            enum: ['inaccurate_location', 'closed', 'temporary_closure', 'inappropriate_content', 'duplicate', 'other'],
            default: "'other'",
          },
          {
            name: 'notes',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'original_provider_id',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'original_produto_id',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'metadata',
            type: 'json',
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
            default: 'CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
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

    // Criar índices para melhor performance
    await queryRunner.createIndex(
      'hidden_points',
      new TableIndex({
        name: 'IDX_HIDDEN_POINTS_COORDINATES',
        columnNames: ['latitude', 'longitude'],
      }),
    );

    await queryRunner.createIndex(
      'hidden_points',
      new TableIndex({
        name: 'IDX_HIDDEN_POINTS_TYPE',
        columnNames: ['type'],
      }),
    );

    await queryRunner.createIndex(
      'hidden_points',
      new TableIndex({
        name: 'IDX_HIDDEN_POINTS_ACTIVE',
        columnNames: ['is_active'],
      }),
    );

    await queryRunner.createIndex(
      'hidden_points',
      new TableIndex({
        name: 'IDX_HIDDEN_POINTS_DELETED',
        columnNames: ['deleted_at'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('hidden_points');
  }
}
