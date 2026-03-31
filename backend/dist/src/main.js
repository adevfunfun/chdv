"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const swagger_1 = require("@nestjs/swagger");
const app_module_1 = require("./app.module");
const NGROK_HOST_SUFFIXES = [
    '.ngrok-free.app',
    '.ngrok.io',
    '.ngrok.app',
    '.ngrok.dev',
];
function isAllowedNgrokTunnelOrigin(origin) {
    if (process.env.CORS_ALLOW_NGROK_TUNNELS !== 'true') {
        return false;
    }
    try {
        const { hostname } = new URL(origin);
        return NGROK_HOST_SUFFIXES.some((s) => hostname.endsWith(s));
    }
    catch {
        return false;
    }
}
function corsOriginDelegate() {
    const envList = (process.env.FRONTEND_ORIGIN ?? 'http://localhost:3001')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    return (origin, callback) => {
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
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
    }));
    app.enableCors({
        origin: corsOriginDelegate(),
        credentials: true,
    });
    app.setGlobalPrefix('api');
    const swagger = new swagger_1.DocumentBuilder()
        .setTitle('CHDV Property API')
        .setDescription('Serviced apartments / rental room SaaS backend')
        .setVersion('1.0')
        .addBearerAuth()
        .build();
    const document = swagger_1.SwaggerModule.createDocument(app, swagger);
    swagger_1.SwaggerModule.setup('docs', app, document);
    const port = process.env.PORT ?? 4000;
    await app.listen(port);
}
bootstrap();
//# sourceMappingURL=main.js.map