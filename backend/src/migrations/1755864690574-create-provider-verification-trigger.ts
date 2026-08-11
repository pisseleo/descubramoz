import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProviderVerificationTrigger1755864690574 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Remover triggers existentes primeiro para evitar conflitos
    await queryRunner.query('DROP TRIGGER IF EXISTS after_provider_insert');
    await queryRunner.query('DROP TRIGGER IF EXISTS after_provider_update');
    await queryRunner.query('DROP TRIGGER IF EXISTS after_provider_delete');

    // Trigger para quando um provider é criado
    await queryRunner.query(`
      CREATE TRIGGER after_provider_insert
      AFTER INSERT ON providers
      FOR EACH ROW
      BEGIN
        -- Se o provider não está verificado, criar um AccountAccessRequest
        IF NEW.is_verified = 0 THEN
          INSERT INTO account_access_requests (
            request_type,
            status,
            reason,
            requested_by_id,
            provider_id,
            created_at,
            updated_at
          ) VALUES (
            'provider_access',
            'pending',
            CONCAT('Solicitação de aprovação para o provider: ', NEW.company_name),
            NEW.owner_user_id,
            NEW.id,
            NOW(),
            NOW()
          );
        END IF;
      END;
    `);

    // Trigger para quando o is_verified do provider é atualizado
    await queryRunner.query(`
      CREATE TRIGGER after_provider_update
      AFTER UPDATE ON providers
      FOR EACH ROW
      BEGIN
        -- Se o is_verified mudou de 0 para 1 (aprovado)
        IF OLD.is_verified = 0 AND NEW.is_verified = 1 THEN
          UPDATE account_access_requests 
          SET 
            status = 'approved',
            reviewed_by_id = NEW.updated_by,
            reviewed_at = NOW(),
            updated_at = NOW()
          WHERE provider_id = NEW.id 
          AND request_type = 'provider_access' 
          AND status = 'pending';
        END IF;
        
        -- Se o is_verified mudou de 1 para 0 (rejeitado)
        IF OLD.is_verified = 1 AND NEW.is_verified = 0 THEN
          UPDATE account_access_requests 
          SET 
            status = 'rejected',
            reviewed_by_id = NEW.updated_by,
            reviewed_at = NOW(),
            updated_at = NOW()
          WHERE provider_id = NEW.id 
          AND request_type = 'provider_access' 
          AND status = 'approved';
        END IF;
      END;
    `);

    // Trigger para quando um provider é deletado
    await queryRunner.query(`
      CREATE TRIGGER after_provider_delete
      AFTER DELETE ON providers
      FOR EACH ROW
      BEGIN
        -- Cancelar todas as solicitações de acesso relacionadas ao provider
        UPDATE account_access_requests 
        SET 
          status = 'cancelled',
          updated_at = NOW()
        WHERE provider_id = OLD.id 
        AND request_type = 'provider_access' 
        AND status IN ('pending', 'approved');
      END;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remover os triggers
    await queryRunner.query('DROP TRIGGER IF EXISTS after_provider_insert');
    await queryRunner.query('DROP TRIGGER IF EXISTS after_provider_update');
    await queryRunner.query('DROP TRIGGER IF EXISTS after_provider_delete');
  }
}
