import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddImagePathToProvinces1768000000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn('provinces', 'image_path');
    if (!hasColumn) {
      await queryRunner.addColumn(
        'provinces',
        new TableColumn({
          name: 'image_path',
          type: 'varchar',
          length: '255',
          isNullable: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn('provinces', 'image_path');
    if (hasColumn) {
      await queryRunner.dropColumn('provinces', 'image_path');
    }
  }
}

