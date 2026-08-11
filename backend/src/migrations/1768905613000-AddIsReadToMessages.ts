import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddIsReadToMessages1768905613000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'messages',
      new TableColumn({
        name: 'is_read',
        type: 'tinyint',
        width: 1,
        default: 0,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('messages', 'is_read');
  }
}
