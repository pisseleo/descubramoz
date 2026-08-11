import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddStatusAndAdminNotesToProviders1763000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add admin_notes column
    await queryRunner.addColumn(
      'providers',
      new TableColumn({
        name: 'admin_notes',
        type: 'text',
        isNullable: true,
      }),
    );

    // Add status enum column after is_verified
    await queryRunner.addColumn(
      'providers',
      new TableColumn({
        name: 'status',
        type: 'enum',
        enum: ['Rejected', 'Pending', 'Approved'],
        default: "'Pending'",
        isNullable: false,
      }),
    );

    // Ensure all existing providers start as Pending (optional safeguard)
    await queryRunner.query(`
      UPDATE providers SET status = 'Pending' WHERE status IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('providers', 'status');
    await queryRunner.dropColumn('providers', 'admin_notes');
  }
}