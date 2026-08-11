import { MigrationInterface, QueryRunner } from 'typeorm';

export class RenameProdutosTableAndDropProdutoAvailability1769000000001
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const produtosExists: any[] = await queryRunner.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'produtos'`,
    );

    if (Number(produtosExists[0]?.count || 0) > 0) {
      await queryRunner.query(`RENAME TABLE produtos TO products`);
    }

    const fkRows: any[] = await queryRunner.query(
      `SELECT CONSTRAINT_NAME
       FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'bookings'
         AND COLUMN_NAME = 'availability_id'
         AND REFERENCED_TABLE_NAME = 'produto_availability'`,
    );

    if (fkRows.length > 0 && fkRows[0]?.CONSTRAINT_NAME) {
      const fkName = fkRows[0].CONSTRAINT_NAME;
      await queryRunner.query(
        `ALTER TABLE bookings DROP FOREIGN KEY \`${fkName}\``,
      );
    }

    const availabilityColumnExists: any[] = await queryRunner.query(
      `SELECT COUNT(*) as count 
       FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_SCHEMA = DATABASE() 
         AND TABLE_NAME = 'bookings' 
         AND COLUMN_NAME = 'availability_id'`,
    );

    if (Number(availabilityColumnExists[0]?.count || 0) > 0) {
      await queryRunner.query(
        `ALTER TABLE bookings DROP COLUMN availability_id`,
      );
    }

    await queryRunner.query(`DROP TABLE IF EXISTS produto_availability`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const productsExists: any[] = await queryRunner.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products'`,
    );

    if (Number(productsExists[0]?.count || 0) > 0) {
      await queryRunner.query(`RENAME TABLE products TO produtos`);
    }
  }
}

