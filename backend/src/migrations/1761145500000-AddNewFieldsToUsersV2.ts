import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddNewFieldsToUsersV21761145500000 implements MigrationInterface {
  name = 'AddNewFieldsToUsersV21761145500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users 
      ADD COLUMN last_name VARCHAR(150) NULL AFTER name,
      ADD COLUMN country_id INT NULL AFTER nationality,
      ADD COLUMN province_id INT NULL AFTER country_id,
      ADD COLUMN district_id INT NULL AFTER province_id,
      ADD COLUMN nuit VARCHAR(50) NULL AFTER document_type,
      ADD COLUMN type VARCHAR(100) NULL AFTER nuit
    `);

    // Add foreign key constraints
    await queryRunner.query(`
      ALTER TABLE users 
      ADD CONSTRAINT FK_users_country_id 
      FOREIGN KEY (country_id) REFERENCES countries(id) ON DELETE SET NULL ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE users 
      ADD CONSTRAINT FK_users_province_id 
      FOREIGN KEY (province_id) REFERENCES provinces(id) ON DELETE SET NULL ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE users 
      ADD CONSTRAINT FK_users_district_id 
      FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE SET NULL ON UPDATE CASCADE
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints first
    await queryRunner.query(`
      ALTER TABLE users 
      DROP FOREIGN KEY FK_users_district_id
    `);

    await queryRunner.query(`
      ALTER TABLE users 
      DROP FOREIGN KEY FK_users_province_id
    `);

    await queryRunner.query(`
      ALTER TABLE users 
      DROP FOREIGN KEY FK_users_country_id
    `);

    // Drop columns
    await queryRunner.query(`
      ALTER TABLE users 
      DROP COLUMN last_name,
      DROP COLUMN country_id,
      DROP COLUMN province_id,
      DROP COLUMN district_id,
      DROP COLUMN nuit,
      DROP COLUMN type
    `);
  }
}