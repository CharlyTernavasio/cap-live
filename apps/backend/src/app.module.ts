import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { ProductsModule } from './modules/products/products.module';
import { AssetsModule } from './modules/assets/assets.module';
import { IdentifiersModule } from './modules/identifiers/identifiers.module';
import { LocationsModule } from './modules/locations/locations.module';
import { InputSourcesModule } from './modules/input-sources/input-sources.module';
import { ReadEventsModule } from './modules/read-events/read-events.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { PartiesModule } from './modules/parties/parties.module';
import { OwnershipModule } from './modules/ownership/ownership.module';
import { CampaignsModule } from './modules/campaigns/campaigns.module';
import { EngagementModule } from './modules/engagement/engagement.module';
import { RewardsModule } from './modules/rewards/rewards.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ReceptionModule } from './modules/reception/reception.module';
import { OrdersModule } from './modules/orders/orders.module';
import { SettingsModule } from './modules/settings/settings.module';
import { UploadModule } from './modules/upload/upload.module';
import appConfig from './config/app.config';
import databaseConfig from './config/database.config';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [appConfig, databaseConfig], envFilePath: '.env' }),
    EventEmitterModule.forRoot({ wildcard: true, delimiter: '.', maxListeners: 20 }),
    ServeStaticModule.forRoot({
      rootPath:   join(process.cwd(), 'uploads'),
      serveRoot:  '/uploads',
      serveStaticOptions: { index: false },
    }),
    DatabaseModule,
    AuthModule,
    ProductsModule, AssetsModule, IdentifiersModule, LocationsModule,
    InputSourcesModule, ReadEventsModule, InventoryModule,
    PartiesModule, OwnershipModule, CampaignsModule, EngagementModule,
    RewardsModule, SettingsModule, UploadModule, OrdersModule, ReceptionModule, DashboardModule,
  ],
})
export class AppModule {}
