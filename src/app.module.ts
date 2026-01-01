import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UserModule } from './modules/user/user.module';
import { BrandModule } from './modules/brand/brand.module';
import { CategoryModule } from './modules/category/category.module';
import { SubCategoryModule } from './modules/subcategory/subcategory.module';
import { ProductModule } from './modules/product/product.module';
import { CartModule } from './modules/cart/cart.module';
import { CouponModule } from './modules/coupon/coupon.module';
import { OrderModule } from './modules/order/order.module';
import { CacheModule } from '@nestjs/cache-manager';
import { Keyv } from 'keyv';
import KeyvRedis from '@keyv/redis';

@Module({
  imports: [

    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    // CacheModule.register({
    //   isGlobal: true,
    //   ttl: 5000, // (اختياري) مدة بقاء الكاش بالمللي ثانية - هنا 5 ثواني
    // }),

    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: async () => {
        return {
          stores: [
            // هنا بنعمل اتصال بسيرفر الريديس
            // لو هو شغال عندك محلي البورت الافتراضي 6379
            new Keyv({
              store: new KeyvRedis(process.env.REDIS_URL),
            }),
          ],
        };
      },
    }),


    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>("MONGODB_URI"),
        connectionFactory: (connection) => {
          console.log('Connection factory called');
          if (connection.readyState === 1) {
            console.log('Already connected');
          }
          connection.on('connected', () => {
            console.log('connected');
          });
          connection.on('error', (err) => {
            console.error('Connection error:', err);
          });
          return connection;
        },
      }),
      inject: [ConfigService],
    }),

    UserModule, BrandModule, CategoryModule, SubCategoryModule, ProductModule, CartModule, CouponModule, OrderModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }