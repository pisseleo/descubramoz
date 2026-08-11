import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedInitialConfigurations1764000000002 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Configurações iniciais para o CMS
    const configurations = [
      { type: 'site_title', value: 'BIST - Plataforma de Turismo' },
      { type: 'site_description', value: 'Descubra Moçambique' },
      { type: 'site_logo', value: '' },
      { type: 'contact_email', value: 'contato@bist.co.mz' },
      { type: 'contact_phone', value: '+258 84 000 0000' },
      { 
        type: 'homepage_slides', 
        value: JSON.stringify([
          {
            title: '',
            subtitle: '',
            image_url: '',
            is_active: 1
          }
        ])
      },
      { 
        type: 'custom_categories', 
        value: JSON.stringify([
          {
            id: 1,
            name: '',
            slug: '',
            icon: '',
            is_active: 1
          }
        ])
      },
      { 
        type: 'provinces_header', 
        value: 'Explore as Províncias de Moçambique' 
      },
      { 
        type: 'provinces_status', 
        value: JSON.stringify({
          maputo: { enabled: true, highlight: false },
          gaza: { enabled: true, highlight: false },
          inhambane: { enabled: true, highlight: false },
          sofala: { enabled: true, highlight: false },
          manica: { enabled: true, highlight: false },
          tete: { enabled: true, highlight: false },
          zambezia: { enabled: true, highlight: false },
          nampula: { enabled: true, highlight: false },
          niassa: { enabled: true, highlight: false },
          'cabo-delgado': { enabled: true, highlight: false },
          'maputo-cidade': { enabled: true, highlight: false }
        })
      },
      { type: 'about_us_text', value: '' },
      { type: 'footer_text', value: '' },
      { type: 'maintenance_mode', value: 'false' },
      { type: 'registration_enabled', value: 'true' },
      { type: 'max_upload_size', value: '52428800' }, // 50MB em bytes
      { type: 'theme_color', value: '#1976d2' },
      { type: 'default_language', value: 'pt' },
      { type: 'items_per_page', value: '10' },
      { type: 'featured_products_limit', value: '6' },
      { type: 'google_maps_api_key', value: '' },
      { type: 'social_facebook', value: '' },
      { type: 'social_instagram', value: '' },
      { type: 'social_twitter', value: '' },
      { type: 'social_linkedin', value: '' },
    ];

    for (const config of configurations) {
      // Verificar se já existe para evitar duplicatas
      const existing = await queryRunner.query(
        `SELECT id FROM configurations WHERE configuration_type = ?`,
        [config.type]
      );

      if (existing.length === 0) {
        await queryRunner.query(
          `INSERT INTO configurations (configuration_type, value, enabled, updated_at) 
           VALUES (?, ?, 1, CURRENT_TIMESTAMP)`,
          [config.type, config.value]
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Opcional: Remover as configurações criadas
    const configTypes = [
      'site_title',
      'site_description',
      'site_logo',
      'contact_email',
      'contact_phone',
      'homepage_slides',
      'custom_categories',
      'provinces_header',
      'provinces_status',
      'about_us_text',
      'footer_text',
      'maintenance_mode',
      'registration_enabled',
      'max_upload_size',
      'theme_color',
      'default_language',
      'items_per_page',
      'featured_products_limit',
      'google_maps_api_key',
      'social_facebook',
      'social_instagram',
      'social_twitter',
      'social_linkedin',
    ];

    await queryRunner.query(
      `DELETE FROM configurations WHERE configuration_type IN (${configTypes.map(() => '?').join(',')})`,
      configTypes
    );
  }
}

