import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config'; // ⬅️ يجب استيراد ConfigService أيضًا
import { UserModule } from './modules/user/user.module';

@Module({
  imports: [
    // 1. إعداد ConfigModule
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // 2. استخدام forRootAsync لقراءة متغير البيئة MONGODB_URI
    MongooseModule.forRootAsync({
      imports: [ConfigModule], // ⬅️ ضروري لضمان توفر ConfigService
      useFactory: async (configService: ConfigService) => ({
        // ⬅️ قراءة القيمة من ملف .env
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
      // ⬅️ حقن ConfigService داخل useFactory
      inject: [ConfigService],
    }),

    UserModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }