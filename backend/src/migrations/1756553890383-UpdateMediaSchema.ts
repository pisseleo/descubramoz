import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateProductSchema1756553890383 implements MigrationInterface {
    name = 'UpdateProductSchema1756553890383'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`media\` CHANGE \`is_primary\` \`is_primary\` int(1) NULL DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`media\` CHANGE \`is_primary\` \`is_primary\` int NULL DEFAULT '0'`);
    }

}
