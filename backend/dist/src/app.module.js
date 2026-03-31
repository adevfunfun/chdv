"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const core_1 = require("@nestjs/core");
const auth_module_1 = require("./auth/auth.module");
const billing_module_1 = require("./billing/billing.module");
const jwt_auth_guard_1 = require("./common/guards/jwt-auth.guard");
const permissions_guard_1 = require("./common/guards/permissions.guard");
const contracts_module_1 = require("./contracts/contracts.module");
const dashboard_module_1 = require("./dashboard/dashboard.module");
const debt_module_1 = require("./debt/debt.module");
const maintenance_module_1 = require("./maintenance/maintenance.module");
const meter_readings_module_1 = require("./meter-readings/meter-readings.module");
const prisma_module_1 = require("./prisma/prisma.module");
const properties_module_1 = require("./properties/properties.module");
const public_listings_module_1 = require("./public-listings/public-listings.module");
const reminders_module_1 = require("./reminders/reminders.module");
const reports_module_1 = require("./reports/reports.module");
const roles_module_1 = require("./roles/roles.module");
const rooms_module_1 = require("./rooms/rooms.module");
const tenants_module_1 = require("./tenants/tenants.module");
const users_module_1 = require("./users/users.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({ isGlobal: true }),
            prisma_module_1.PrismaModule,
            auth_module_1.AuthModule,
            roles_module_1.RolesModule,
            users_module_1.UsersModule,
            properties_module_1.PropertiesModule,
            rooms_module_1.RoomsModule,
            tenants_module_1.TenantsModule,
            contracts_module_1.ContractsModule,
            billing_module_1.BillingModule,
            meter_readings_module_1.MeterReadingsModule,
            maintenance_module_1.MaintenanceModule,
            debt_module_1.DebtModule,
            reminders_module_1.RemindersModule,
            dashboard_module_1.DashboardModule,
            public_listings_module_1.PublicListingsModule,
            reports_module_1.ReportsModule,
        ],
        providers: [
            { provide: core_1.APP_GUARD, useClass: jwt_auth_guard_1.JwtAuthGuard },
            { provide: core_1.APP_GUARD, useClass: permissions_guard_1.PermissionsGuard },
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map