import { Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const DB_TOKEN = 'DATABASE_CONNECTION';

@Global()
@Module({
  providers: [
    {
      provide: DB_TOKEN,
      useFactory: (config: ConfigService) => {
        const postgres = require('postgres');
        return postgres({
          host:     config.get('database.host'),
          port:     config.get('database.port'),
          database: config.get('database.name'),
          username: config.get('database.user'),
          password: config.get('database.password'),
          max: 10,
          idle_timeout: 20,
          connect_timeout: 10,
          connection: {
            search_path: 'public',
          },
        });
      },
      inject: [ConfigService],
    },
  ],
  exports: [DB_TOKEN],
})
export class DatabaseModule {}
