import { MigrationInterface, QueryRunner } from "typeorm";

export class AddViewsColumnToProdutos1757505849792 implements MigrationInterface {
    name = 'AddViewsColumnToProdutos1757505849792'

    public async up(queryRunner: QueryRunner): Promise<void> {
        const hasColumn = await queryRunner.hasColumn('produtos', 'views');
        if (!hasColumn) {
            await queryRunner.query(`ALTER TABLE \`produtos\` ADD \`views\` int NOT NULL DEFAULT '0'`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const hasColumn = await queryRunner.hasColumn('produtos', 'views');
        if (hasColumn) {
            await queryRunner.query(`ALTER TABLE \`produtos\` DROP COLUMN \`views\``);
        }
    }

}
