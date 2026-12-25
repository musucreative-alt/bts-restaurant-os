import { Module, NestModule, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as betterSqlite3 from 'better-sqlite3';
import { PosModule } from './pos/pos.module';
import { TablesModule } from './tables/tables.module';
import { PrintingModule } from './printing/printing.module';
import { RestaurantsModule } from './restaurants/restaurants.module';
import { AuditModule } from './audit/audit.module';
import { AccountsModule } from './accounts/accounts.module';
import { StaffModule } from './staff/staff.module';
import { ReportsModule } from './reports/reports.module';
import { InventoryModule } from './inventory/inventory.module';
import { PurchasingModule } from './purchasing/purchasing.module';
import { RecipesModule } from './recipes/recipes.module';
import { WhatsAppModule } from './whatsapp/whatsapp.module';
import { FeedbackModule } from './feedback/feedback.module';
import { PaymentsModule } from './payments/payments.module';
import { InvoicesModule } from './invoices/invoices.module';
import { DeliveryModule } from './delivery/delivery.module';
import { WineModule } from './wine/wine.module';
import { AllergenModule } from './allergen/allergen.module';
import { VipModule } from './vip/vip.module';
import { Wine } from './entities/wine.entity';
import { MenuAllergen } from './entities/high-end.entities';
import { MenuDietary } from './entities/high-end.entities';
import { MenuItemCourse } from './entities/high-end.entities';
import { VipGuest } from './entities/vip.entities';
import { TableTurnover } from './entities/vip.entities';
import { TastingMenu } from './entities/vip.entities';
import { TastingMenuItem } from './entities/vip.entities';
import { CurrentUserMiddleware } from './common/middleware/current-user.middleware';
import { TenantMiddleware } from './tenant/tenant.middleware';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { User } from './entities/user.entity';
import { Branch } from './entities/branch.entity';
import { Restaurant } from './entities/restaurant.entity';
import { Role } from './entities/role.entity';
import { Permission } from './entities/permission.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { AuditLog } from './common/entities/audit-log.entity';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/orderItem.entity';
import { Table } from './entities/table.entity';
import { MenuCategory } from './entities/menuCategory.entity';
import { MenuItem } from './entities/menuItem.entity';
import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cartItem.entity';
import { DeliveryZone } from './entities/deliveryZone.entity';
import { Payment } from './entities/payment.entity';
import { Invoice } from './entities/invoice.entity';
import { InvoiceSetting } from './entities/invoiceSetting.entity';
import { WhatsAppConfig } from './entities/whatsappConfig.entity';
import { Feedback } from './feedback/feedback.entity';

const CORE_ENTITIES = [
  User,
  Branch,
  Restaurant,
  Role,
  Permission,
  RefreshToken,
  AuditLog,
  Order,
  OrderItem,
  Table,
  MenuCategory,
  MenuItem,
  Cart,
  CartItem,
  DeliveryZone,
  Payment,
  Invoice,
  InvoiceSetting,
  WhatsAppConfig,
  Wine,
  MenuAllergen,
  MenuDietary,
  MenuItemCourse,
  VipGuest,
  TableTurnover,
  TastingMenu,
  TastingMenuItem,
  Feedback,
];

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: 'sqlite',
        database: config.get<string>('DB_PATH') || './database.sqlite',
        driver: betterSqlite3,
        entities: CORE_ENTITIES,
        synchronize: true,
        logging: config.get<string>('DB_LOGGING') === 'true',
      }),
      inject: [ConfigService],
    }),
    PosModule,
    TablesModule,
    PrintingModule,
    RestaurantsModule,
    AuditModule,
    AccountsModule,
    StaffModule,
    ReportsModule,
    InventoryModule,
    PurchasingModule,
    RecipesModule,
    WhatsAppModule,
    FeedbackModule,
    PaymentsModule,
    InvoicesModule,
    DeliveryModule,
    WineModule,
    AllergenModule,
    VipModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(TenantMiddleware, CurrentUserMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL });
  }
}
