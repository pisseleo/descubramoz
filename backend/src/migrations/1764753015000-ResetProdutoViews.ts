import { MigrationInterface, QueryRunner } from "typeorm";

export class ResetProdutoViews1764753015000 implements MigrationInterface {
    name = 'ResetProdutoViews1764753015000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`UPDATE \`produtos\` SET \`views\` = 0`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // no-op
    }
}

