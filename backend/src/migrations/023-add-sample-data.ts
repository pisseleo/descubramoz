import { MigrationInterface, QueryRunner } from 'typeorm';
import * as bcrypt from 'bcryptjs';

export class AddSampleData1700000000023 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Hash das senhas
    const saltRounds = 12;
    const hashedPassword1 = await bcrypt.hash('provider123', saltRounds);
    const hashedPassword2 = await bcrypt.hash('manager123', saltRounds);
    const hashedPassword3 = await bcrypt.hash('staff123', saltRounds);

    // 1. Inserir usuários (ignorar se já existirem)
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
      ) VALUES 
      ('João Silva', 'joao.provider@exemplo.com', '${hashedPassword1}', 'provider', 1, 1, 'pt', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
      ('Maria Santos', 'maria.manager@exemplo.com', '${hashedPassword2}', 'provider', 1, 1, 'pt', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
      ('Pedro Costa', 'pedro.staff@exemplo.com', '${hashedPassword3}', 'provider', 1, 1, 'pt', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `);

    // 2. Inserir providers (ignorar se já existirem)
    await queryRunner.query(`
      INSERT IGNORE INTO providers (
        owner_user_id,
        company_name,
        description,
        company_phone,
        company_email,
        website,
        logo,
        address,
        tax_number,
        terms_conditions,
        is_verified,
        verification_date,
        created_at,
        updated_at
      ) VALUES 
      (1, 'Hotel Turismo Premium', 'Hotel de luxo com vista para o mar e serviços de primeira classe', '+244 123 456 789', 'contato@hotelturismo.com', 'https://hotelturismo.com', 'https://exemplo.com/logo1.png', 'Avenida Marginal, Luanda, Angola', '123456789', 'Termos e condições do hotel...', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
      (2, 'Restaurante Sabor Angolano', 'Restaurante tradicional com pratos típicos da culinária angolana', '+244 987 654 321', 'info@saborangolano.com', 'https://saborangolano.com', 'https://exemplo.com/logo2.png', 'Rua da Baixa, Luanda, Angola', '987654321', 'Termos e condições do restaurante...', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
      (3, 'Agência de Viagens Descubra', 'Agência especializada em turismo local e internacional', '+244 555 123 456', 'viagens@descubra.com', 'https://descubra.com', 'https://exemplo.com/logo3.png', 'Centro Comercial, Luanda, Angola', '555123456', 'Termos e condições da agência...', 0, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `);

    // 3. Criar roles básicos se não existirem
    await queryRunner.query(`
      INSERT IGNORE INTO roles (name, description, created_at, updated_at) VALUES 
      ('admin', 'Administrador do sistema', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
      ('manager', 'Gerente de estabelecimento', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
      ('staff', 'Funcionário', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `);

    // 4. Inserir provider_users (relacionamentos) - ignorar se já existirem
    await queryRunner.query(`
      INSERT IGNORE INTO provider_users (
        provider_id,
        user_id,
        role_id,
        is_active,
        invited_by,
        invited_at,
        accepted_at,
        created_at,
        updated_at
      ) VALUES 
      (1, (SELECT id FROM users WHERE email = 'joao.provider@exemplo.com'), (SELECT id FROM roles WHERE name = 'admin'), 1, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
      (2, (SELECT id FROM users WHERE email = 'maria.manager@exemplo.com'), (SELECT id FROM roles WHERE name = 'manager'), 1, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
      (3, (SELECT id FROM users WHERE email = 'pedro.staff@exemplo.com'), (SELECT id FROM roles WHERE name = 'staff'), 1, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remover dados na ordem inversa
    await queryRunner.query(`DELETE FROM provider_users WHERE user_id IN (SELECT id FROM users WHERE email IN ('joao.provider@exemplo.com', 'maria.manager@exemplo.com', 'pedro.staff@exemplo.com'))`);
    await queryRunner.query(`DELETE FROM providers WHERE company_name IN ('Hotel Turismo Premium', 'Restaurante Sabor Angolano', 'Agência de Viagens Descubra')`);
    await queryRunner.query(`DELETE FROM users WHERE email IN ('joao.provider@exemplo.com', 'maria.manager@exemplo.com', 'pedro.staff@exemplo.com')`);
  }
}
