import { MigrationInterface, QueryRunner } from "typeorm";

export class Migrations1765267122112 implements MigrationInterface {
    name = 'Migrations1765267122112'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`languages\` (\`id\` int NOT NULL AUTO_INCREMENT, \`code\` varchar(10) NOT NULL, \`name\` varchar(100) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`created_by\` int NULL, \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updated_by\` int NULL, \`deleted_at\` datetime(6) NULL, \`deleted_by\` int NULL, INDEX \`IDX_7397752718d1c9eb873722ec9b\` (\`code\`), UNIQUE INDEX \`UQ_languages_code\` (\`code\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`translations\` (\`id\` int NOT NULL AUTO_INCREMENT, \`page\` varchar(100) NOT NULL, \`key\` varchar(150) NOT NULL, \`value\` text NOT NULL, \`language_id\` int NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`created_by\` int NULL, \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updated_by\` int NULL, \`deleted_at\` datetime(6) NULL, \`deleted_by\` int NULL, INDEX \`IDX_f0a23078d8b3d2355ad0952d71\` (\`page\`), INDEX \`IDX_53f09a1414bace37a1b821bf1b\` (\`key\`), INDEX \`IDX_914fcf1be64606618e76b06e82\` (\`language_id\`), UNIQUE INDEX \`UQ_translations_page_key_lang\` (\`page\`, \`key\`, \`language_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`media\` CHANGE \`is_primary\` \`is_primary\` int(1) NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE \`languages\` ADD CONSTRAINT \`FK_bd4688ea61310401a60f6b86e3f\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`languages\` ADD CONSTRAINT \`FK_59d8d58a4df3aec72d12b769b16\` FOREIGN KEY (\`updated_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`languages\` ADD CONSTRAINT \`FK_47c1885b1091ad6f704b7c3230e\` FOREIGN KEY (\`deleted_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`translations\` ADD CONSTRAINT \`FK_914fcf1be64606618e76b06e821\` FOREIGN KEY (\`language_id\`) REFERENCES \`languages\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`translations\` ADD CONSTRAINT \`FK_46f48b18ae6a17564688677e58d\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`translations\` ADD CONSTRAINT \`FK_a554271369a618276841bc7f696\` FOREIGN KEY (\`updated_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`translations\` ADD CONSTRAINT \`FK_26ba463b1c93de2fc30e7915773\` FOREIGN KEY (\`deleted_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`translations\` DROP FOREIGN KEY \`FK_26ba463b1c93de2fc30e7915773\``);
        await queryRunner.query(`ALTER TABLE \`translations\` DROP FOREIGN KEY \`FK_a554271369a618276841bc7f696\``);
        await queryRunner.query(`ALTER TABLE \`translations\` DROP FOREIGN KEY \`FK_46f48b18ae6a17564688677e58d\``);
        await queryRunner.query(`ALTER TABLE \`translations\` DROP FOREIGN KEY \`FK_914fcf1be64606618e76b06e821\``);
        await queryRunner.query(`ALTER TABLE \`languages\` DROP FOREIGN KEY \`FK_47c1885b1091ad6f704b7c3230e\``);
        await queryRunner.query(`ALTER TABLE \`languages\` DROP FOREIGN KEY \`FK_59d8d58a4df3aec72d12b769b16\``);
        await queryRunner.query(`ALTER TABLE \`languages\` DROP FOREIGN KEY \`FK_bd4688ea61310401a60f6b86e3f\``);
        await queryRunner.query(`ALTER TABLE \`media\` CHANGE \`is_primary\` \`is_primary\` int NULL DEFAULT '0'`);
        await queryRunner.query(`DROP INDEX \`UQ_translations_page_key_lang\` ON \`translations\``);
        await queryRunner.query(`DROP INDEX \`IDX_914fcf1be64606618e76b06e82\` ON \`translations\``);
        await queryRunner.query(`DROP INDEX \`IDX_53f09a1414bace37a1b821bf1b\` ON \`translations\``);
        await queryRunner.query(`DROP INDEX \`IDX_f0a23078d8b3d2355ad0952d71\` ON \`translations\``);
        await queryRunner.query(`DROP TABLE \`translations\``);
        await queryRunner.query(`DROP INDEX \`UQ_languages_code\` ON \`languages\``);
        await queryRunner.query(`DROP INDEX \`IDX_7397752718d1c9eb873722ec9b\` ON \`languages\``);
        await queryRunner.query(`DROP TABLE \`languages\``);
    }

}
