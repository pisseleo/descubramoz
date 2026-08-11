import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProdutosAvailabilityFields1700000000029 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Verificar se as colunas já existem antes de adicioná-las
    const columns = [
      { name: 'start_date', definition: 'DATE NULL' },
      { name: 'end_date', definition: 'DATE NULL' },
      { name: 'start_time', definition: 'TIME NULL' },
      { name: 'end_time', definition: 'TIME NULL' },
      { name: 'week_days', definition: "VARCHAR(20) NULL COMMENT 'Dias da semana (1-7) separados por vírgula'" },
      { name: 'capacity', definition: 'INT NULL' },
      { name: 'price', definition: 'DECIMAL(10,2) NULL' }
    ];

    for (const column of columns) {
      const columnExists = await queryRunner.query(`
        SELECT COUNT(*) as count 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME IN ('produtos', 'products')
        AND COLUMN_NAME = '${column.name}'
      `);

      if (Number(columnExists[0]?.count || 0) === 0) {
        await queryRunner.query(`
          ALTER TABLE produtos ADD COLUMN ${column.name} ${column.definition}
        `);
        console.log(`Coluna ${column.name} adicionada com sucesso`);
      } else {
        console.log(`Coluna ${column.name} já existe, ignorando...`);
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Verificar se as colunas existem antes de removê-las
    const columns = ['start_date', 'end_date', 'start_time', 'end_time', 'week_days', 'capacity', 'price'];

    for (const columnName of columns) {
      const columnExists = await queryRunner.query(`
        SELECT COUNT(*) as count 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'produtos' 
        AND COLUMN_NAME = '${columnName}'
      `);

      if (columnExists[0].count > 0) {
        await queryRunner.query(`
          ALTER TABLE produtos DROP COLUMN ${columnName}
        `);
        console.log(`Coluna ${columnName} removida com sucesso`);
      } else {
        console.log(`Coluna ${columnName} não existe, ignorando...`);
      }
    }
  }
}


