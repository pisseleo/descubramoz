import { MigrationInterface, QueryRunner } from 'typeorm';

export class ChangeConfigurationValueToLongtext1764000000003 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Mudar coluna value de TEXT para LONGTEXT
    // TEXT: ~65KB, LONGTEXT: ~4GB
    await queryRunner.query(
      `ALTER TABLE configurations MODIFY COLUMN value LONGTEXT NULL 
       COMMENT 'Valor da configuração (suporta base64 de imagens)'`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Reverter para TEXT
    await queryRunner.query(
      `ALTER TABLE configurations MODIFY COLUMN value TEXT NULL 
       COMMENT 'Valor da configuração'`
    );
  }
}

