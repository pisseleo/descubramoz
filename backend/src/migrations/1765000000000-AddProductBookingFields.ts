import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddProductBookingFields1765000000000 implements MigrationInterface {
  name = 'AddProductBookingFields1765000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Verificar se a coluna requires_reservation já existe
    const hasRequiresReservation = await queryRunner.hasColumn('produtos', 'requires_reservation');
    if (!hasRequiresReservation) {
      await queryRunner.addColumn(
        'produtos',
        new TableColumn({
          name: 'requires_reservation',
          type: 'tinyint',
          width: 1,
          default: 0,
          isNullable: false,
          comment: 'Se o produto requer pré-reserva',
        }),
      );
    }

    // Verificar se a coluna requires_checkin já existe
    const hasRequiresCheckin = await queryRunner.hasColumn('produtos', 'requires_checkin');
    if (!hasRequiresCheckin) {
      await queryRunner.addColumn(
        'produtos',
        new TableColumn({
          name: 'requires_checkin',
          type: 'tinyint',
          width: 1,
          default: 0,
          isNullable: false,
          comment: 'Se o produto precisa de check-in/check-out',
        }),
      );
    }

    console.log('Colunas requires_reservation e requires_checkin adicionadas à tabela produtos');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Verificar e remover coluna requires_reservation
    const hasRequiresReservation = await queryRunner.hasColumn('produtos', 'requires_reservation');
    if (hasRequiresReservation) {
      await queryRunner.dropColumn('produtos', 'requires_reservation');
    }

    // Verificar e remover coluna requires_checkin
    const hasRequiresCheckin = await queryRunner.hasColumn('produtos', 'requires_checkin');
    if (hasRequiresCheckin) {
      await queryRunner.dropColumn('produtos', 'requires_checkin');
    }

    console.log('Colunas requires_reservation e requires_checkin removidas da tabela produtos');
  }
}

