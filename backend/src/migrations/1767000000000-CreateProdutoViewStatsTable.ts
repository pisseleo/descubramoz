import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey } from 'typeorm';

export class CreateProdutoViewStatsTable1767000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableExists = await queryRunner.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('product_view_stats', 'produto_view_stats')`,
    );

    if (Number(tableExists[0]?.count || 0) > 0) {
      return;
    }

    await queryRunner.createTable(
      new Table({
        name: 'product_view_stats',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'produto_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'provider_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'view_date',
            type: 'date',
            isNullable: false,
          },
          {
            name: 'view_count',
            type: 'int',
            isNullable: false,
            default: 0,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'product_view_stats',
      new TableForeignKey({
        columnNames: ['produto_id'],
        referencedTableName: 'produtos',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'product_view_stats',
      new TableForeignKey({
        columnNames: ['provider_id'],
        referencedTableName: 'providers',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createIndex(
      'product_view_stats',
      new TableIndex({
        name: 'UQ_PRODUTO_VIEW_STATS_PRODUTO_DATE',
        columnNames: ['produto_id', 'view_date'],
        isUnique: true,
      }),
    );

    await queryRunner.createIndex(
      'product_view_stats',
      new TableIndex({
        name: 'IDX_PRODUTO_VIEW_STATS_DATE',
        columnNames: ['view_date'],
      }),
    );

    await queryRunner.createIndex(
      'product_view_stats',
      new TableIndex({
        name: 'IDX_PRODUTO_VIEW_STATS_PROVIDER',
        columnNames: ['provider_id'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tableExists = await queryRunner.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'product_view_stats'`,
    );

    if (Number(tableExists[0]?.count || 0) === 0) {
      return;
    }

    await queryRunner.dropTable('product_view_stats', true);
  }
}
