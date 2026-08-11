import { MigrationInterface, QueryRunner } from 'typeorm';

export class MigrateUserRolesToUsers1760449330000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Migrar dados da tabela user_roles para a coluna role_id na tabela users
    // Assumindo que cada usuário tem apenas um role (pegar o primeiro se houver múltiplos)
    await queryRunner.query(`
      UPDATE users 
      SET role_id = (
        SELECT role_id 
        FROM user_roles 
        WHERE user_roles.user_id = users.id 
        LIMIT 1
      )
      WHERE EXISTS (
        SELECT 1 
        FROM user_roles 
        WHERE user_roles.user_id = users.id
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Reverter a migração: copiar role_id de volta para user_roles
    await queryRunner.query(`
      INSERT INTO user_roles (user_id, role_id, created_at)
      SELECT id, role_id, NOW()
      FROM users 
      WHERE role_id IS NOT NULL
    `);

    // Limpar a coluna role_id da tabela users
    await queryRunner.query(`
      UPDATE users SET role_id = NULL
    `);
  }
}