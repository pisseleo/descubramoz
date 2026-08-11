import { MigrationInterface, QueryRunner } from 'typeorm';

export class PlaceStatusAfterIsVerified1763000000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const dbNameResult: any[] = await queryRunner.query('SELECT DATABASE() as db');
    const dbName = dbNameResult[0]?.db;

    // Ensure admin_notes exists
    const adminNotesExists: any[] = await queryRunner.query(
      "SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'providers' AND COLUMN_NAME = 'admin_notes'",
      [dbName]
    );
    if (Number(adminNotesExists[0]?.cnt || 0) === 0) {
      await queryRunner.query("ALTER TABLE providers ADD COLUMN admin_notes TEXT NULL");
    }

    // Ensure status exists and is positioned AFTER is_verified
    const statusExists: any[] = await queryRunner.query(
      "SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'providers' AND COLUMN_NAME = 'status'",
      [dbName]
    );
    if (Number(statusExists[0]?.cnt || 0) === 0) {
      await queryRunner.query(
        "ALTER TABLE providers ADD COLUMN status ENUM('Rejected','Pending','Approved') NOT NULL DEFAULT 'Pending' AFTER is_verified"
      );
    } else {
      // Ensure type and position
      await queryRunner.query(
        "ALTER TABLE providers MODIFY COLUMN status ENUM('Rejected','Pending','Approved') NOT NULL DEFAULT 'Pending' AFTER is_verified"
      );
    }

    // Set default Pending for any NULLs (safety)
    await queryRunner.query("UPDATE providers SET status = 'Pending' WHERE status IS NULL");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const dbNameResult: any[] = await queryRunner.query('SELECT DATABASE() as db');
    const dbName = dbNameResult[0]?.db;

    const statusExists: any[] = await queryRunner.query(
      "SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'providers' AND COLUMN_NAME = 'status'",
      [dbName]
    );
    if (Number(statusExists[0]?.cnt || 0) > 0) {
      await queryRunner.query("ALTER TABLE providers DROP COLUMN status");
    }

    const adminNotesExists: any[] = await queryRunner.query(
      "SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'providers' AND COLUMN_NAME = 'admin_notes'",
      [dbName]
    );
    if (Number(adminNotesExists[0]?.cnt || 0) > 0) {
      await queryRunner.query("ALTER TABLE providers DROP COLUMN admin_notes");
    }
  }
}