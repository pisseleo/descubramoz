import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceProvidersTable1700000000031 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE providers
        ADD COLUMN service_type VARCHAR(100) NULL COMMENT 'Tipo de serviço (hotel, guia, transporte, etc.)',
        ADD COLUMN nuit VARCHAR(20) NULL COMMENT 'Número Único de Identificação Tributária',
        ADD COLUMN operation_license VARCHAR(255) NULL COMMENT 'Licença de operação',
        ADD COLUMN physical_address TEXT NULL COMMENT 'Endereço físico completo',
        ADD COLUMN social_media JSON NULL COMMENT 'Redes sociais (Facebook, Instagram, etc.)',
        ADD COLUMN service_description TEXT NULL COMMENT 'Descrição detalhada dos serviços',
        ADD COLUMN city VARCHAR(100) NULL COMMENT 'Cidade',
        ADD COLUMN province VARCHAR(100) NULL COMMENT 'Província',
        ADD COLUMN service_languages JSON NULL COMMENT 'Idiomas de atendimento',
        ADD COLUMN attached_documents JSON NULL COMMENT 'Documentos anexos',
        ADD COLUMN license_copy VARCHAR(255) NULL COMMENT 'Cópia da licença/alvará',
        ADD COLUMN logo_photo VARCHAR(255) NULL COMMENT 'Logotipo/foto ilustrativa',
        ADD COLUMN info_confirmed TINYINT(1) DEFAULT 0 COMMENT 'Confirma que as informações são verdadeiras',
        ADD COLUMN data_usage_authorized TINYINT(1) DEFAULT 0 COMMENT 'Autoriza uso dos dados para divulgação'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE providers
        DROP COLUMN service_type,
        DROP COLUMN nuit,
        DROP COLUMN operation_license,
        DROP COLUMN physical_address,
        DROP COLUMN social_media,
        DROP COLUMN service_description,
        DROP COLUMN city,
        DROP COLUMN province,
        DROP COLUMN service_languages,
        DROP COLUMN attached_documents,
        DROP COLUMN license_copy,
        DROP COLUMN logo_photo,
        DROP COLUMN info_confirmed,
        DROP COLUMN data_usage_authorized
    `);
  }
}