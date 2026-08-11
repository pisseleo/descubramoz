import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSystemPermissions1760604631920 implements MigrationInterface {
    name = 'AddSystemPermissions1760604631920'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Inserir permissões do sistema (ignorar se já existirem)
        await queryRunner.query(`
            INSERT IGNORE INTO permissions (name, description, created_at, updated_at) VALUES 
            -- Permissões de Usuários
            ('ver_usuarios', 'Permissão para ver usuários', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('criar_usuarios', 'Permissão para criar usuários', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('editar_usuarios', 'Permissão para editar usuários', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('activar_usuario', 'Permissão para activar usuário', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('suspender_usuario', 'Permissão para suspender usuário', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('ver_perfil_usuario', 'Permissão para ver perfil do usuário', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            
            -- Permissões de Mapa
            ('ver_mapa', 'Permissão para ver mapa', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            
            -- Permissões de Provedores
            ('ver_provedores', 'Permissão para ver provedores', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('criar_provedor', 'Permissão para criar provedor', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('suspender_provedor', 'Permissão para suspender provedor', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('activar_provedor', 'Permissão para activar provedor', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            
            -- Permissões de Empresas
            ('criar_empresa', 'Permissão para criar empresa', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('aprovar_empresa', 'Permissão para aprovar empresa', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('rejeitar_empresa', 'Permissão para rejeitar empresa', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('ver_detalhes_empresa', 'Permissão para ver detalhes da empresa', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('editar_perfil_empresa', 'Permissão para editar perfil da empresa', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('suspender_empresa', 'Permissão para suspender empresa', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            
            -- Permissões de Funções/Roles
            ('ver_funcoes', 'Permissão para ver funções', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('criar_funcoes', 'Permissão para criar funções', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('editar_funcoes', 'Permissão para editar funções', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('activar_funcoes', 'Permissão para activar funções', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('suspender_funcoes', 'Permissão para suspender funções', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            
            -- Permissões de Clientes
            ('ver_clientes', 'Permissão para ver clientes', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('editar_cliente', 'Permissão para editar cliente', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('activar_clientes', 'Permissão para activar clientes', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('suspender_cliente', 'Permissão para suspender cliente', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            ('ver_historico_cliente', 'Permissão para ver histórico do cliente', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
            
            -- Permissões de Relatórios
            ('ver_relatorios', 'Permissão para ver relatórios', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `);

        // Manter a alteração da tabela media que foi detectada automaticamente
        await queryRunner.query(`ALTER TABLE \`media\` CHANGE \`is_primary\` \`is_primary\` int(1) NULL DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remover as permissões criadas
        await queryRunner.query(`
            DELETE FROM permissions WHERE name IN (
                'ver_usuarios', 'criar_usuarios', 'editar_usuarios', 'activar_usuario', 'suspender_usuario', 'ver_perfil_usuario',
                'ver_mapa',
                'ver_provedores', 'criar_provedor', 'suspender_provedor', 'activar_provedor',
                'criar_empresa', 'aprovar_empresa', 'rejeitar_empresa', 'ver_detalhes_empresa', 'editar_perfil_empresa', 'suspender_empresa',
                'ver_funcoes', 'criar_funcoes', 'editar_funcoes', 'activar_funcoes', 'suspender_funcoes',
                'ver_clientes', 'editar_cliente', 'activar_clientes', 'suspender_cliente', 'ver_historico_cliente',
                'ver_relatorios'
            )
        `);

        // Reverter a alteração da tabela media
        await queryRunner.query(`ALTER TABLE \`media\` CHANGE \`is_primary\` \`is_primary\` int NULL DEFAULT '0'`);
    }

}
