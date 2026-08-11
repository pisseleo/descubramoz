import { MigrationInterface, QueryRunner } from 'typeorm';

export class RenameProdutoViewStatsToProductViewStats1767000000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const productExists: any[] = await queryRunner.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'product_view_stats'`,
    );
    if (Number(productExists[0]?.count || 0) > 0) {
      return;
    }

    const produtoExists: any[] = await queryRunner.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'produto_view_stats'`,
    );
    if (Number(produtoExists[0]?.count || 0) === 0) {
      return;
    }

    await queryRunner.query(`RENAME TABLE produto_view_stats TO product_view_stats`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const produtoExists: any[] = await queryRunner.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'produto_view_stats'`,
    );
    if (Number(produtoExists[0]?.count || 0) > 0) {
      return;
    }

    const productExists: any[] = await queryRunner.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'product_view_stats'`,
    );
    if (Number(productExists[0]?.count || 0) === 0) {
      return;
    }

    await queryRunner.query(`RENAME TABLE product_view_stats TO produto_view_stats`);
  }
}

