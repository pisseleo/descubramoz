import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAuthFieldsToUsers1700000000017 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users
        ADD COLUMN reset_password_token VARCHAR(255) NULL,
      ADD COLUMN reset_password_expires TIMESTAMP NULL,
      ADD COLUMN refresh_token VARCHAR(255) NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users
      DROP
      COLUMN reset_password_token,
      DROP
      COLUMN reset_password_expires,
      DROP
      COLUMN refresh_token
    `);
  }
}
