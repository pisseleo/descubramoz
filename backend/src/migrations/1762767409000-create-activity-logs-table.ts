import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateActivityLogsTable1762767409000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'activity_logs',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'user_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'action_type',
            type: 'enum',
            enum: [
              'login',
              'logout',
              'booking_created',
              'booking_updated',
              'booking_cancelled',
              'payment_initiated',
              'payment_completed',
              'payment_failed',
              'review_submitted',
              'review_updated',
              'review_deleted',
              'profile_updated',
              'password_changed',
              'provider_created',
              'provider_updated',
              'provider_status_changed',
              'product_created',
              'product_updated',
              'product_deleted',
              'favorite_added',
              'favorite_removed',
              'account_access_request',
              'system_event',
              'other',
            ],
            isNullable: false,
          },
          {
            name: 'details',
            type: 'json',
            isNullable: true,
          },
          {
            name: 'ip_address',
            type: 'varchar',
            length: '45',
            isNullable: true,
          },
          {
            name: 'user_agent',
            type: 'text',
            isNullable: true,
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

    await queryRunner.createForeignKey(
      'activity_logs',
      new TableForeignKey({
        columnNames: ['user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('activity_logs');
  }
}