import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateRolesDescriptions1760603862832 implements MigrationInterface {
    name = 'UpdateRolesDescriptions1760603862832'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Atualizar role 'manager' para 'Gestor de operações'
        await queryRunner.query(`
            UPDATE roles 
            SET name = 'Gestor de operações', 
                description = 'Operações relacionadas a provedores e turistas',
                updated_at = CURRENT_TIMESTAMP
            WHERE name = 'manager'
        `);

        // Atualizar role 'staff' para 'Suporte ao cliente'
        await queryRunner.query(`
            UPDATE roles 
            SET name = 'Suporte ao cliente', 
                description = 'Gestão de clientes',
                updated_at = CURRENT_TIMESTAMP
            WHERE name = 'staff'
        `);

        // Manter a alteração da tabela media que foi detectada automaticamente
        await queryRunner.query(`ALTER TABLE \`media\` CHANGE \`is_primary\` \`is_primary\` int(1) NULL DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Reverter role 'Gestor de operações' para 'manager'
        await queryRunner.query(`
            UPDATE roles 
            SET name = 'manager', 
                description = 'Gerente de estabelecimento',
                updated_at = CURRENT_TIMESTAMP
            WHERE name = 'Gestor de operações'
        `);

        // Reverter role 'Suporte ao cliente' para 'staff'
        await queryRunner.query(`
            UPDATE roles 
            SET name = 'staff', 
                description = 'Funcionário',
                updated_at = CURRENT_TIMESTAMP
            WHERE name = 'Suporte ao cliente'
        `);

        // Reverter a alteração da tabela media
        await queryRunner.query(`ALTER TABLE \`media\` CHANGE \`is_primary\` \`is_primary\` int NULL DEFAULT '0'`);
    }

}
