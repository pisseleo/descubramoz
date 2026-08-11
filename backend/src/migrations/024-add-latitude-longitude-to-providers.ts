import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddLatitudeLongitudeToProviders1700000000024 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Adicionar coluna latitude
    await queryRunner.addColumn(
      'providers',
      new TableColumn({
        name: 'latitude',
        type: 'decimal',
        precision: 10,
        scale: 8,
        isNullable: true,
        comment: 'Latitude do estabelecimento',
      }),
    );

    // Adicionar coluna longitude
    await queryRunner.addColumn(
      'providers',
      new TableColumn({
        name: 'longitude',
        type: 'decimal',
        precision: 11,
        scale: 8,
        isNullable: true,
        comment: 'Longitude do estabelecimento',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remover coluna longitude
    await queryRunner.dropColumn('providers', 'longitude');
    
    // Remover coluna latitude
    await queryRunner.dropColumn('providers', 'latitude');
  }
}
