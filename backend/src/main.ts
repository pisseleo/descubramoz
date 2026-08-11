import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe, BadRequestException } from '@nestjs/common';
import * as express from 'express';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ErrorHandlingInterceptor, PerformanceLoggingInterceptor } from './common/interceptors/error-handling.interceptor';

async function bootstrap() {
  // Configurar timezone para Maputo/Moçambique
  process.env.TZ = 'Africa/Maputo';
  
  const app = await NestFactory.create(AppModule);

  // Configurar limite de tamanho para requisições JSON
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // Configuração global de validação e transformação
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      whitelist: true,
      forbidNonWhitelisted: true,
      exceptionFactory: (errors) => {
        const formattedErrors = errors.reduce((acc, error) => {
          const field = error.property;
          const messages = Object.values(error.constraints || {});
          acc[field] = messages;
          return acc;
        }, {});
        
        return new BadRequestException({
          message: Object.values(formattedErrors).flat(),
          error: 'Validation Failed',
          details: formattedErrors,
        });
      },
    }),
  );

  // Aplicar filtros e interceptors globais
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(
    new ErrorHandlingInterceptor(),
    new PerformanceLoggingInterceptor(),
  );

  app.enableCors({
    origin: [
    'https://bistfront.entretech.co.mz',
    'https://turismo.entretech.co.mz',
    'https://descubramoz.co.mz',
    'https://staging.entretech.co.mz',
    'http://localhost:3000',
    'http://localhost:4200',
    ],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    //credentials: true,
  });

  const config = new DocumentBuilder()
    .setTitle('BIST API')
    .setDescription('BIST API desenvolvida por entretech.co.mz')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('openswagger', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`Aplicação rodando na porta ${port} com timezone ${process.env.TZ}`);
}

bootstrap();
