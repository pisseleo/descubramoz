import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateRolesEntity1762259911126 implements MigrationInterface {
    name = 'UpdateRolesEntity1762259911126'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`roles\` RENAME COLUMN \`name\` TO \`type\``);
        await queryRunner.query(`ALTER TABLE \`roles\` RENAME COLUMN \`description\` TO \`designation\``);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`roles\` RENAME COLUMN \`type\` TO \`name\``);
        await queryRunner.query(`ALTER TABLE \`roles\` RENAME COLUMN \`designation\` TO \`description\``);
    }

}
