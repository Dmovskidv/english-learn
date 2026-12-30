import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateLearningAnswers1798000003100 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'learning_answers',
        columns: [
          { name: 'id', type: 'uuid', isPrimary: true, default: 'gen_random_uuid()' },
          { name: 'session_id', type: 'uuid', isNullable: false },
          { name: 'user_id', type: 'uuid', isNullable: false },
          // Nullable + SET NULL: the answer snapshot survives vocabulary deletion.
          { name: 'vocabulary_id', type: 'uuid', isNullable: true },
          { name: 'answer_type', type: 'varchar', length: '20', isNullable: false },
          { name: 'result', type: 'varchar', length: '20', isNullable: false },
          { name: 'created_at', type: 'timestamptz', isNullable: false, default: 'now()' },
        ],
      }),
      true,
    );
    await queryRunner.createIndex(
      'learning_answers',
      new TableIndex({
        name: 'UQ_learning_answers_session_vocab',
        columnNames: ['session_id', 'vocabulary_id'],
        isUnique: true,
      }),
    );
    await queryRunner.createIndex(
      'learning_answers',
      new TableIndex({
        name: 'IDX_learning_answers_vocab_created',
        columnNames: ['vocabulary_id', 'created_at'],
      }),
    );
    await queryRunner.createForeignKey(
      'learning_answers',
      new TableForeignKey({
        name: 'FK_learning_answers_session_id',
        columnNames: ['session_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'learning_sessions',
        onDelete: 'CASCADE',
      }),
    );
    await queryRunner.createForeignKey(
      'learning_answers',
      new TableForeignKey({
        name: 'FK_learning_answers_user_id',
        columnNames: ['user_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'users',
        onDelete: 'CASCADE',
      }),
    );
    await queryRunner.createForeignKey(
      'learning_answers',
      new TableForeignKey({
        name: 'FK_learning_answers_vocabulary_id',
        columnNames: ['vocabulary_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'vocabulary',
        onDelete: 'SET NULL',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropForeignKey('learning_answers', 'FK_learning_answers_vocabulary_id');
    await queryRunner.dropForeignKey('learning_answers', 'FK_learning_answers_user_id');
    await queryRunner.dropForeignKey('learning_answers', 'FK_learning_answers_session_id');
    await queryRunner.dropIndex('learning_answers', 'IDX_learning_answers_vocab_created');
    await queryRunner.dropIndex('learning_answers', 'UQ_learning_answers_session_vocab');
    await queryRunner.dropTable('learning_answers');
  }
}
