import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateProdutosAndBookings1700000000020 implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE produtos
        ADD COLUMN booking_url VARCHAR(500) NULL,
      ADD COLUMN cancellation_policy JSON NULL
    `);

    await queryRunner.query(`
      ALTER TABLE bookings
        ADD COLUMN cancellation_fee DECIMAL(10, 2) DEFAULT 0,
      ADD COLUMN payment_status ENUM('not_required', 'pending', 'paid', 'refunded', 'failed') DEFAULT 'not_required',
      ADD COLUMN requires_payment BOOLEAN DEFAULT FALSE,
      ADD COLUMN confirmed_at TIMESTAMP NULL,
      ADD COLUMN confirmed_by INT NULL,
      ADD COLUMN provider_notes TEXT NULL,
      ADD COLUMN internal_notes TEXT NULL,
      ADD COLUMN cancellation_policy_snapshot JSON NULL
    `);

    // Update booking status enum
    await queryRunner.query(`
      ALTER TABLE bookings
        MODIFY COLUMN status ENUM('pending', 'confirmed', 'cancelled', 'completed', 'no_show') DEFAULT 'pending'
    `);

    // Add foreign key for confirmed_by
    await queryRunner.query(`
      ALTER TABLE bookings
        ADD CONSTRAINT FK_bookings_confirmed_by
          FOREIGN KEY (confirmed_by) REFERENCES users (id) ON DELETE SET NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove foreign key
    await queryRunner.query(`
      ALTER TABLE bookings
      DROP
      FOREIGN KEY FK_bookings_confirmed_by
    `);

    // Remove new columns from bookings
    await queryRunner.query(`
      ALTER TABLE bookings
      DROP
      COLUMN cancellation_fee,
      DROP
      COLUMN payment_status,
      DROP
      COLUMN requires_payment,
      DROP
      COLUMN confirmed_at,
      DROP
      COLUMN confirmed_by,
      DROP
      COLUMN provider_notes,
      DROP
      COLUMN internal_notes,
      DROP
      COLUMN cancellation_policy_snapshot
    `);

    await queryRunner.query(`
      ALTER TABLE produtos
      DROP
      COLUMN booking_url,
      DROP
      COLUMN cancellation_policy
    `);
  }
}
