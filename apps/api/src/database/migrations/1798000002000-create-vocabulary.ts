import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateVocabulary1798000002000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'vocabulary',
        columns: [
          { name: 'id', type: 'uuid', isPrimary: true, default: 'gen_random_uuid()' },
          { name: 'user_id', type: 'uuid', isNullable: false },
          { name: 'word', type: 'varchar', length: '100', isNullable: false },
          { name: 'normalized_word', type: 'varchar', length: '100', isNullable: false },
          { name: 'translation', type: 'varchar', length: '200', isNullable: false },
          { name: 'definition', type: 'text', isNullable: true },
          { name: 'transcription', type: 'varchar', length: '100', isNullable: true },
          { name: 'part_of_speech', type: 'varchar', length: '50', isNullable: true },
          { name: 'example', type: 'text', isNullable: true },
          { name: 'example_translation', type: 'text', isNullable: true },
          { name: 'level', type: 'varchar', length: '2', isNullable: true },
          {
            name: 'status',
            type: 'varchar',
            length: '20',
            isNullable: false,
            default: `'NEW'`,
          },
          { name: 'created_at', type: 'timestamptz', isNullable: false, default: 'now()' },
          { name: 'updated_at', type: 'timestamptz', isNullable: false, default: 'now()' },
        ],
      }),
      true,
    );

    await queryRunner.createIndex(
      'vocabulary',
      new TableIndex({
        name: 'UQ_vocabulary_user_normalized',
        columnNames: ['user_id', 'normalized_word'],
        isUnique: true,
      }),
    );
    await queryRunner.createIndex(
      'vocabulary',
      new TableIndex({
        name: 'IDX_vocabulary_user_created',
        columnNames: ['user_id', 'created_at'],
      }),
    );
    await queryRunner.createIndex(
      'vocabulary',
      new TableIndex({
        name: 'IDX_vocabulary_user_status',
        columnNames: ['user_id', 'status'],
      }),
    );
    await queryRunner.createIndex(
      'vocabulary',
      new TableIndex({
        name: 'IDX_vocabulary_user_level',
        columnNames: ['user_id', 'level'],
      }),
    );

    await queryRunner.createForeignKey(
      'vocabulary',
      new TableForeignKey({
        name: 'FK_vocabulary_user_id',
        columnNames: ['user_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'users',
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropForeignKey('vocabulary', 'FK_vocabulary_user_id');
    await queryRunner.dropIndex('vocabulary', 'IDX_vocabulary_user_level');
    await queryRunner.dropIndex('vocabulary', 'IDX_vocabulary_user_status');
    await queryRunner.dropIndex('vocabulary', 'IDX_vocabulary_user_created');
    await queryRunner.dropIndex('vocabulary', 'UQ_vocabulary_user_normalized');
    await queryRunner.dropTable('vocabulary');
  }
}
