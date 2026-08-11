import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDefaultCoordinatesToProviders1700000000028 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Adicionar coordenadas padrão para provedores que não têm
    // Coordenadas de Maputo como padrão
    await queryRunner.query(`
      UPDATE providers 
      SET latitude = -25.9692, longitude = 32.5732 
      WHERE latitude IS NULL OR longitude IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Não podemos reverter facilmente, então deixamos vazio
    // Em produção, você pode querer fazer backup antes
  }
}
