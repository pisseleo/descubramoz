import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddIsActiveToProviders1761031100000 implements MigrationInterface {
  name = 'AddIsActiveToProviders1761031100000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE providers 
      ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 
      COMMENT 'Indica se o provider está ativo (1) ou inativo (0)'
    `);

    // Garantir que todos os providers existentes sejam marcados como ativos
    await queryRunner.query(`
      UPDATE providers 
      SET is_active = 1 
      WHERE is_active IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE providers 
      DROP COLUMN is_active
    `);
  }
}