import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateMetricsTable1699999999999 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'metrics',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'metric_type',
            type: 'enum',
            enum: [
              // Visualizações
              'produto_view',
              'provider_view',
              'category_view',
              // Interações
              'produto_favorite',
              'produto_unfavorite',
              'produto_share',
              // Reservas
              'booking_created',
              'booking_confirmed',
              'booking_cancelled',
              'booking_completed',
              'booking_no_show',
              // Avaliações
              'review_created',
              'review_updated',
              'review_deleted',
              // Conversão
              'view_to_booking',
              'favorite_to_booking',
              // Pagamentos
              'payment_initiated',
              'payment_success',
              'payment_failed',
              // Busca
              'search_performed',
              'search_result_clicked',
              // Sistema
              'user_registration',
              'user_login',
              'provider_registration',
            ],
          },
          {
            name: 'entity_type',
            type: 'varchar',
            length: '50',
            isNullable: true,
            comment: 'Tipo da entidade (produto, booking, user, provider, etc.)',
          },
          {
            name: 'entity_id',
            type: 'int',
            isNullable: true,
            comment: 'ID da entidade relacionada',
          },
          {
            name: 'user_id',
            type: 'int',
            isNullable: true,
            comment: 'ID do usuário que gerou a métrica',
          },
          {
            name: 'metadata',
            type: 'json',
            isNullable: true,
            comment: 'Metadados adicionais (location, device, rating, price, etc.)',
          },
          {
            name: 'ip_address',
            type: 'varchar',
            length: '45',
            isNullable: true,
            comment: 'Endereço IP do usuário',
          },
          {
            name: 'user_agent',
            type: 'text',
            isNullable: true,
            comment: 'User agent do navegador/dispositivo',
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Criar índices para otimizar queries
    await queryRunner.createIndex(
      'metrics',
      new TableIndex({
        name: 'IDX_METRICS_TYPE_DATE',
        columnNames: ['metric_type', 'created_at'],
      }),
    );

    await queryRunner.createIndex(
      'metrics',
      new TableIndex({
        name: 'IDX_METRICS_ENTITY',
        columnNames: ['entity_type', 'entity_id'],
      }),
    );

    await queryRunner.createIndex(
      'metrics',
      new TableIndex({
        name: 'IDX_METRICS_USER',
        columnNames: ['user_id'],
      }),
    );

    await queryRunner.createIndex(
      'metrics',
      new TableIndex({
        name: 'IDX_METRICS_DATE',
        columnNames: ['created_at'],
      }),
    );

    await queryRunner.createIndex(
      'metrics',
      new TableIndex({
        name: 'IDX_METRICS_TYPE',
        columnNames: ['metric_type'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('metrics');
  }
}

