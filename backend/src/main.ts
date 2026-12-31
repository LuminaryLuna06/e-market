import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { BigIntSerializerInterceptor } from './common/interceptors/bigint-serializer.interceptor';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const port = Number(configService.get<string>('PORT', '3000'));
  const corsOriginRaw = configService.get<string>('CORS_ORIGIN', '*');

  app.setGlobalPrefix('api/v1');

  app.enableCors({
    origin:
      corsOriginRaw === '*'
        ? true
        : corsOriginRaw.split(',').map((origin) => origin.trim()),
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  app.useGlobalInterceptors(new BigIntSerializerInterceptor());
  app.useGlobalFilters(new GlobalExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('eMarket API')
    .setDescription(
      'Tài liệu OpenAPI cho hệ thống bán lẻ chuỗi siêu thị mini eMarket (EPIC-01 → EPIC-04)',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(port);
  logger.log(`eMarket Backend listening on http://localhost:${port}/api/v1`);
  logger.log(`Swagger Docs available at http://localhost:${port}/api/docs`);
}

void bootstrap();
