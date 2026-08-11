import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class DropUserRolesTable1760449340000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Remover tabela user_roles
    await queryRunner.dropTable('user_roles');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Recriar tabela user_roles caso seja necessário reverter
    await queryRunner.createTable(
      new Table({
        name: 'user_roles',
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
            name: 'role_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
          },
        ],
        indices: [
          {
            name: 'IDX_user_roles_user_id',
            columnNames: ['user_id'],
          },
          {
            name: 'IDX_user_roles_role_id',
            columnNames: ['role_id'],
          },
          {
            name: 'IDX_user_roles_unique',
            columnNames: ['user_id', 'role_id'],
            isUnique: true,
          },
        ],
      }),
    );

    // Recriar foreign keys
    await queryRunner.createForeignKey(
      'user_roles',
      new TableForeignKey({
        columnNames: ['user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
        name: 'FK_user_roles_user_id',
      }),
    );

    await queryRunner.createForeignKey(
      'user_roles',
      new TableForeignKey({
        columnNames: ['role_id'],
        referencedTableName: 'roles',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
        name: 'FK_user_roles_role_id',
      }),
    );
  }
}