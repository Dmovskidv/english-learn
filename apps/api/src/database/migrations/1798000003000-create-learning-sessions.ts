import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateLearningSessions1798000003000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'learning_sessions',
        columns: [
          { name: 'id', type: 'uuid', isPrimary: true, default: 'gen_random_uuid()' },
          { name: 'user_id', type: 'uuid', isNullable: false },
          { name: 'mode', type: 'varchar', length: '20', isNullable: false },
          { name: 'total_questions', type: 'int', isNullable: false },
          { name: 'completed_questions', type: 'int', isNullable: false, default: 0 },
          { name: 'correct_count', type: 'int', isNullable: false, default: 0 },
          { name: 'incorrect_count', type: 'int', isNullable: false, default: 0 },
          { name: 'started_at', type: 'timestamptz', isNullable: false, default: 'now()' },
          { name: 'completed_at', type: 'timestamptz', isNullable: true },
        ],
      }),
      true,
    );
    await queryRunner.createIndex(
      'learning_sessions',
      new TableIndex({ name: 'IDX_learning_sessions_user_started', columnNames: ['user_id', 'started_at'] }),
    );
    await queryRunner.createForeignKey(
      'learning_sessions',
      new TableForeignKey({
        name: 'FK_learning_sessions_user_id',
        columnNames: ['user_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'users',
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropForeignKey('learning_sessions', 'FK_learning_sessions_user_id');
    await queryRunner.dropIndex('learning_sessions', 'IDX_learning_sessions_user_started');
    await queryRunner.dropTable('learning_sessions');
  }
}
