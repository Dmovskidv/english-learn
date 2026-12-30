import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateRefreshSessions1798000001000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'refresh_sessions',
        columns: [
          { name: 'id', type: 'uuid', isPrimary: true, default: 'gen_random_uuid()' },
          { name: 'user_id', type: 'uuid', isNullable: false },
          // Only the SHA-256 hash of the opaque refresh token is stored.
          { name: 'token_hash', type: 'varchar', length: '64', isNullable: false },
          { name: 'expires_at', type: 'timestamptz', isNullable: false },
          { name: 'revoked_at', type: 'timestamptz', isNullable: true },
          { name: 'created_at', type: 'timestamptz', isNullable: false, default: 'now()' },
        ],
      }),
      true,
    );
    await queryRunner.createIndex(
      'refresh_sessions',
      new TableIndex({
        name: 'UQ_refresh_sessions_token_hash',
        columnNames: ['token_hash'],
        isUnique: true,
      }),
    );
    await queryRunner.createIndex(
      'refresh_sessions',
      new TableIndex({
        name: 'IDX_refresh_sessions_user_id',
        columnNames: ['user_id'],
      }),
    );
    await queryRunner.createForeignKey(
      'refresh_sessions',
      new TableForeignKey({
        name: 'FK_refresh_sessions_user_id',
        columnNames: ['user_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'users',
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropForeignKey('refresh_sessions', 'FK_refresh_sessions_user_id');
    await queryRunner.dropIndex('refresh_sessions', 'IDX_refresh_sessions_user_id');
    await queryRunner.dropIndex('refresh_sessions', 'UQ_refresh_sessions_token_hash');
    await queryRunner.dropTable('refresh_sessions');
  }
}
