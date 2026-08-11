import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRequiresPaymentToProdutos1759907408869 implements MigrationInterface {
    name = 'AddRequiresPaymentToProdutos1759907408869'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`media\` CHANGE \`is_primary\` \`is_primary\` int(1) NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE \`produtos\` ADD \`requires_payment\` tinyint NOT NULL DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`produtos\` DROP COLUMN \`requires_payment\``);
        await queryRunner.query(`ALTER TABLE \`media\` CHANGE \`is_primary\` \`is_primary\` int NULL DEFAULT '0'`);
    }

}
