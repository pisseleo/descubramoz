import { MigrationInterface, QueryRunner, Table, TableIndex, TableUnique, TableForeignKey } from 'typeorm';

export class CreateI18nTables1765267200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'languages',
        columns: [
          { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
          { name: 'code', type: 'varchar', length: '10', isNullable: false },
          { name: 'name', type: 'varchar', length: '100', isNullable: false },
          { name: 'created_at', type: 'timestamp', default: 'CURRENT_TIMESTAMP' },
          { name: 'created_by', type: 'int', isNullable: true },
          { name: 'updated_at', type: 'timestamp', default: 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' },
          { name: 'updated_by', type: 'int', isNullable: true },
          { name: 'deleted_at', type: 'timestamp', isNullable: true },
          { name: 'deleted_by', type: 'int', isNullable: true },
        ],
        uniques: [
          new TableUnique({ name: 'UQ_languages_code', columnNames: ['code'] }),
        ],
      }),
      true,
    );

    await queryRunner.createIndex('languages', new TableIndex({ name: 'IDX_languages_code', columnNames: ['code'] }));

    await queryRunner.createForeignKey(
      'languages',
      new TableForeignKey({ columnNames: ['created_by'], referencedTableName: 'users', referencedColumnNames: ['id'], onDelete: 'SET NULL' }),
    );
    await queryRunner.createForeignKey(
      'languages',
      new TableForeignKey({ columnNames: ['updated_by'], referencedTableName: 'users', referencedColumnNames: ['id'], onDelete: 'SET NULL' }),
    );
    await queryRunner.createForeignKey(
      'languages',
      new TableForeignKey({ columnNames: ['deleted_by'], referencedTableName: 'users', referencedColumnNames: ['id'], onDelete: 'SET NULL' }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'translations',
        columns: [
          { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
          { name: 'page', type: 'varchar', length: '100', isNullable: false },
          { name: 'key', type: 'varchar', length: '150', isNullable: false },
          { name: 'value', type: 'text', isNullable: false },
          { name: 'language_id', type: 'int', isNullable: false },
          { name: 'created_at', type: 'timestamp', default: 'CURRENT_TIMESTAMP' },
          { name: 'created_by', type: 'int', isNullable: true },
          { name: 'updated_at', type: 'timestamp', default: 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' },
          { name: 'updated_by', type: 'int', isNullable: true },
          { name: 'deleted_at', type: 'timestamp', isNullable: true },
          { name: 'deleted_by', type: 'int', isNullable: true },
        ],
        uniques: [
          new TableUnique({ name: 'UQ_translations_page_key_lang', columnNames: ['page', 'key', 'language_id'] }),
        ],
      }),
      true,
    );

    await queryRunner.createIndex('translations', new TableIndex({ name: 'IDX_translations_page', columnNames: ['page'] }));
    await queryRunner.createIndex('translations', new TableIndex({ name: 'IDX_translations_key', columnNames: ['key'] }));
    await queryRunner.createIndex('translations', new TableIndex({ name: 'IDX_translations_language_id', columnNames: ['language_id'] }));

    await queryRunner.createForeignKey(
      'translations',
      new TableForeignKey({ columnNames: ['language_id'], referencedTableName: 'languages', referencedColumnNames: ['id'], onDelete: 'CASCADE' }),
    );
    await queryRunner.createForeignKey(
      'translations',
      new TableForeignKey({ columnNames: ['created_by'], referencedTableName: 'users', referencedColumnNames: ['id'], onDelete: 'SET NULL' }),
    );
    await queryRunner.createForeignKey(
      'translations',
      new TableForeignKey({ columnNames: ['updated_by'], referencedTableName: 'users', referencedColumnNames: ['id'], onDelete: 'SET NULL' }),
    );
    await queryRunner.createForeignKey(
      'translations',
      new TableForeignKey({ columnNames: ['deleted_by'], referencedTableName: 'users', referencedColumnNames: ['id'], onDelete: 'SET NULL' }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const translationsFks = await queryRunner.getTable('translations');
    if (translationsFks) {
      for (const fk of translationsFks.foreignKeys) {
        await queryRunner.dropForeignKey('translations', fk);
      }
    }
    await queryRunner.dropTable('translations');

    const languagesFks = await queryRunner.getTable('languages');
    if (languagesFks) {
      for (const fk of languagesFks.foreignKeys) {
        await queryRunner.dropForeignKey('languages', fk);
      }
    }
    await queryRunner.dropTable('languages');
  }
}

