import { MigrationInterface, QueryRunner } from 'typeorm';
import * as bcrypt from 'bcryptjs';

export class CreateSuperAdminUser1700000000022 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Hash da senha
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash('superadmin', saltRounds);

    // Inserir o usuário super admin
    await queryRunner.query(`
      INSERT IGNORE INTO users (
        name,
        email,
        password,
        user_type,
        is_active,
        email_verified,
        preferred_language,
        created_at,
        updated_at
      ) VALUES (
        'Super Administrator',
        'super@admin.descubra.com',
        '${hashedPassword}',
        'admin',
        1,
        1,
        'pt',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remover o usuário super admin
    await queryRunner.query(`
      DELETE FROM users 
      WHERE email = 'super@admin.descubra.com'
    `);
  }
}
