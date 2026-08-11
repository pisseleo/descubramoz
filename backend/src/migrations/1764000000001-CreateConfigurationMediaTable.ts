import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey } from 'typeorm';

export class CreateConfigurationMediaTable1764000000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'configuration_media',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'configuration_type_id',
            type: 'int',
            comment: 'ID da configuração relacionada',
          },
          {
            name: 'media_path',
            type: 'varchar',
            length: '500',
            comment: 'Caminho da imagem (ex: uploads/configs/images/logo.png)',
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Criar índices
    await queryRunner.createIndex(
      'configuration_media',
      new TableIndex({
        name: 'IDX_CONFIG_MEDIA_CONFIG_ID',
        columnNames: ['configuration_type_id'],
      }),
    );

    // Criar chave estrangeira
    await queryRunner.createForeignKey(
      'configuration_media',
      new TableForeignKey({
        name: 'FK_CONFIG_MEDIA_CONFIGURATION',
        columnNames: ['configuration_type_id'],
        referencedTableName: 'configurations',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remover chave estrangeira
    await queryRunner.dropForeignKey('configuration_media', 'FK_CONFIG_MEDIA_CONFIGURATION');
    
    // Remover tabela
    await queryRunner.dropTable('configuration_media');
  }
}

