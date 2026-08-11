import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddProviderRoleField1700000000025 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Adicionar o campo providerRole
    await queryRunner.addColumn(
      'provider_users',
      new TableColumn({
        name: 'providerRole',
        type: 'enum',
        enum: ['owner', 'manager', 'staff'],
        default: "'staff'",
        isNullable: false,
      }),
    );

    // Atualizar registros existentes baseado no role_id
    // Assumindo que role_id 1 = owner, 2 = manager, 3 = staff
    await queryRunner.query(`
      UPDATE provider_users 
      SET providerRole = CASE 
        WHEN role_id = 1 THEN 'owner'
        WHEN role_id = 2 THEN 'manager'
        WHEN role_id = 3 THEN 'staff'
        ELSE 'staff'
      END
      WHERE providerRole IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('provider_users', 'providerRole');
  }
}
