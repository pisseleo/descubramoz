import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddStartEndDateToBookings1764259300000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'bookings',
      new TableColumn({
        name: 'start_date',
        type: 'date',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'bookings',
      new TableColumn({
        name: 'end_date',
        type: 'date',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('bookings', 'end_date');
    await queryRunner.dropColumn('bookings', 'start_date');
  }
}

