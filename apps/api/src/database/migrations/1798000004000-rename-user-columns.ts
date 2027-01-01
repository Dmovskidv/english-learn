import { MigrationInterface, QueryRunner } from 'typeorm';

/** Renames verbose User columns to their short names (password, name, language). */
export class RenameUserColumns1798000004000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.renameColumn('users', 'password_hash', 'password');
    await queryRunner.renameColumn('users', 'display_name', 'name');
    await queryRunner.renameColumn('users', 'preferred_language', 'language');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.renameColumn('users', 'language', 'preferred_language');
    await queryRunner.renameColumn('users', 'name', 'display_name');
    await queryRunner.renameColumn('users', 'password', 'password_hash');
  }
}
