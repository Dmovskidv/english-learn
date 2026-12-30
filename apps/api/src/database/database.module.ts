import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { createDataSourceOptions } from './data-source.factory';

/**
 * Runtime TypeORM connection. Entities register themselves through
 * TypeOrmModule.forFeature in each feature module (autoLoadEntities).
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService): TypeOrmModuleOptions =>
        ({
          ...createDataSourceOptions(config.get<string>('DATABASE_URL')),
          autoLoadEntities: true, // Nest-specific: entities from TypeOrmModule.forFeature
        }) as TypeOrmModuleOptions,
    }),
  ],
})
export class DatabaseModule {}
