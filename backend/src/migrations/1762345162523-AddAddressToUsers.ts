import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddAddressToUsers1762345162523 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        const hasAddressColumn = await queryRunner.hasColumn('users', 'address');
        if (!hasAddressColumn) {
            await queryRunner.addColumn(
                'users',
                new TableColumn({
                    name: 'address',
                    type: 'varchar',
                    length: '255',
                    isNullable: true,
                }),
            );
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const hasAddressColumn = await queryRunner.hasColumn('users', 'address');
        if (hasAddressColumn) {
            await queryRunner.dropColumn('users', 'address');
        }
    }
}
