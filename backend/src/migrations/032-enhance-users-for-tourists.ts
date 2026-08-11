import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceUsersForTourists1700000000032 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users
        ADD COLUMN nationality VARCHAR(100) NULL COMMENT 'Nacionalidade do turista',
        ADD COLUMN document_id VARCHAR(255) NULL COMMENT 'ID do documento(Passaporte/BI)',
        ADD COLUMN document_type VARCHAR(255) NULL COMMENT '(Passaporte/BI)',
        ADD COLUMN tourist_interests JSON NULL COMMENT 'Interesses turísticos (até 3)',
        ADD COLUMN terms_accepted TINYINT(1) DEFAULT 0 COMMENT 'Aceita os termos e condições'
    `);

    // Atualizar enum do UserType para incluir SUPERADMIN
    await queryRunner.query(`
      ALTER TABLE users 
      MODIFY COLUMN user_type ENUM('tourist', 'provider', 'content_manager', 'admin', 'superadmin') NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users
        DROP COLUMN nationality,
        DROP COLUMN identification_document,
        DROP COLUMN tourist_interests,
        DROP COLUMN terms_accepted
    `);

    // Reverter enum do UserType
    await queryRunner.query(`
      ALTER TABLE users 
      MODIFY COLUMN user_type ENUM('tourist', 'provider', 'content_manager', 'admin') NOT NULL
    `);
  }
}