import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

const NGROK_HOST_SUFFIXES = [
  '.ngrok-free.app',
  '.ngrok.io',
  '.ngrok.app',
  '.ngrok.dev',
] as const;

function isAllowedNgrokTunnelOrigin(origin: string): boolean {
  if (process.env.CORS_ALLOW_NGROK_TUNNELS !== 'true') {
    return false;
  }
  try {
    const { hostname } = new URL(origin);
    return NGROK_HOST_SUFFIXES.some((s) => hostname.endsWith(s));
  } catch {
    return false;
  }
}

function corsOriginDelegate() {
  const envList = (process.env.FRONTEND_ORIGIN ?? 'http://localhost:3001')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void,
  ) => {
    if (!origin) {
      callback(null, true);
      return;
    }
    if (envList.includes(origin)) {
      callback(null, true);
      return;
    }
    if (isAllowedNgrokTunnelOrigin(origin)) {
      callback(null, true);
      return;
    }
    callback(null, false);
  };
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.enableCors({
    origin: corsOriginDelegate(),
    credentials: true,
  });
  app.setGlobalPrefix('api');

  const swagger = new DocumentBuilder()
    .setTitle('CHDV Property API')
    .setDescription('Serviced apartments / rental room SaaS backend')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swagger);
  SwaggerModule.setup('docs', app, document);

  const port = process.env.PORT ?? 4000;
  await app.listen(port);
}
bootstrap();
