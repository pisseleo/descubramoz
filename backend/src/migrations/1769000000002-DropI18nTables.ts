import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropI18nTables1769000000002 implements MigrationInterface {
  name = 'DropI18nTables1769000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasTranslations = await queryRunner.hasTable('translations');
    if (hasTranslations) {
      await queryRunner.query('DROP TABLE IF EXISTS translations');
    }

    const hasLanguages = await queryRunner.hasTable('languages');
    if (hasLanguages) {
      await queryRunner.query('DROP TABLE IF EXISTS languages');
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {}
}
