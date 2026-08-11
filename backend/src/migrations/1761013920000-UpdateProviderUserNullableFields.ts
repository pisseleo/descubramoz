import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateProviderUserNullableFields1761013920000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Tornar role_id nullable
    await queryRunner.query(`
      ALTER TABLE provider_users 
      MODIFY COLUMN role_id int NULL
    `);

    // Remover a constraint de enum do providerRole e torná-lo nullable
    await queryRunner.query(`
      ALTER TABLE provider_users 
      MODIFY COLUMN providerRole varchar(255) NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Reverter role_id para NOT NULL (assumindo um valor padrão se necessário)
    await queryRunner.query(`
      UPDATE provider_users SET role_id = 3 WHERE role_id IS NULL
    `);
    
    await queryRunner.query(`
      ALTER TABLE provider_users 
      MODIFY COLUMN role_id int NOT NULL
    `);

    // Reverter providerRole para enum e NOT NULL
    await queryRunner.query(`
      UPDATE provider_users SET providerRole = 'staff' WHERE providerRole IS NULL
    `);
    
    await queryRunner.query(`
      ALTER TABLE provider_users 
      MODIFY COLUMN providerRole enum('owner', 'manager', 'staff') NOT NULL DEFAULT 'staff'
    `);
  }
}