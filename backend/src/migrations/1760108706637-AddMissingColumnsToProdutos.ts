import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMissingColumnsToProdutos1760108706637 implements MigrationInterface {
    name = 'AddMissingColumnsToProdutos1760108706637'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Corrigir tipo da coluna is_primary na tabela media
        await queryRunner.query(`ALTER TABLE \`media\` CHANGE \`is_primary\` \`is_primary\` int(1) NULL DEFAULT '0'`);
        
        // FORÇAR criação das colunas em falta na tabela produtos
        const missingColumns = [
            { name: 'start_date', definition: 'DATE NULL' },
            { name: 'end_date', definition: 'DATE NULL' },
            { name: 'start_time', definition: 'TIME NULL' },
            { name: 'end_time', definition: 'TIME NULL' },
            { name: 'week_days', definition: "VARCHAR(20) NULL COMMENT 'Dias da semana (1-7) separados por vírgula'" },
            { name: 'capacity', definition: 'INT NULL' },
            { name: 'price', definition: 'DECIMAL(10,2) NULL' }
        ];

        for (const column of missingColumns) {
            try {
                // Tentar adicionar a coluna diretamente, sem verificação prévia
                await queryRunner.query(`
                    ALTER TABLE produtos ADD COLUMN ${column.name} ${column.definition}
                `);
                console.log(`Coluna ${column.name} adicionada com sucesso`);
            } catch (error) {
                // Se der erro (coluna já existe), verificar se realmente existe
                const columnExists = await queryRunner.query(`
                    SELECT COUNT(*) as count 
                    FROM INFORMATION_SCHEMA.COLUMNS 
                    WHERE TABLE_SCHEMA = DATABASE() 
                    AND TABLE_NAME = 'produtos' 
                    AND COLUMN_NAME = '${column.name}'
                `);

                if (columnExists[0].count > 0) {
                    console.log(`Coluna ${column.name} já existe, ignorando...`);
                } else {
                    // Se não existe mas deu erro, tentar forçar novamente com sintaxe alternativa
                    try {
                        await queryRunner.query(`
                            ALTER TABLE \`produtos\` ADD COLUMN \`${column.name}\` ${column.definition}
                        `);
                        console.log(`Coluna ${column.name} forçada com sucesso (sintaxe alternativa)`);
                    } catch (secondError) {
                        console.error(`Erro ao forçar criação da coluna ${column.name}:`, secondError.message);
                        // Continuar com as outras colunas mesmo se uma falhar
                    }
                }
            }
        }

        // Verificação final - listar todas as colunas da tabela produtos
        console.log('\nVerificação final das colunas da tabela produtos:');
        const allColumns = await queryRunner.query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'produtos' 
            ORDER BY ORDINAL_POSITION
        `);
        
        const columnNames = allColumns.map(col => col.COLUMN_NAME);
        console.log('Colunas existentes:', columnNames.join(', '));
        
        // Verificar se todas as colunas necessárias estão presentes
        const requiredColumns = missingColumns.map(col => col.name);
        const missingAfterMigration = requiredColumns.filter(col => !columnNames.includes(col));
        
        if (missingAfterMigration.length > 0) {
            console.error('Colunas ainda em falta:', missingAfterMigration.join(', '));
        } else {
            console.log('Todas as colunas necessárias estão presentes!');
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Reverter alteração na tabela media
        await queryRunner.query(`ALTER TABLE \`media\` CHANGE \`is_primary\` \`is_primary\` int NULL DEFAULT '0'`);
        
        // Remover colunas adicionadas na tabela produtos com tratamento de erro
        const columnsToRemove = ['start_date', 'end_date', 'start_time', 'end_time', 'week_days', 'capacity', 'price'];

        for (const columnName of columnsToRemove) {
            try {
                // Tentar remover a coluna diretamente
                await queryRunner.query(`
                    ALTER TABLE produtos DROP COLUMN ${columnName}
                `);
                console.log(`Coluna ${columnName} removida com sucesso`);
            } catch (error) {
                // Se der erro, verificar se a coluna realmente existe
                const columnExists = await queryRunner.query(`
                    SELECT COUNT(*) as count 
                    FROM INFORMATION_SCHEMA.COLUMNS 
                    WHERE TABLE_SCHEMA = DATABASE() 
                    AND TABLE_NAME = 'produtos' 
                    AND COLUMN_NAME = '${columnName}'
                `);

                if (columnExists[0].count === 0) {
                    console.log(`Coluna ${columnName} não existe, ignorando...`);
                } else {
                    // Se existe mas deu erro, tentar com sintaxe alternativa
                    try {
                        await queryRunner.query(`
                            ALTER TABLE \`produtos\` DROP COLUMN \`${columnName}\`
                        `);
                        console.log(`Coluna ${columnName} removida com sucesso (sintaxe alternativa)`);
                    } catch (secondError) {
                        console.error(`Erro ao remover coluna ${columnName}:`, secondError.message);
                        // Continuar com as outras colunas mesmo se uma falhar
                    }
                }
            }
        }
    }

}
