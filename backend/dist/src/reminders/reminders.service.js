"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RemindersService = void 0;
const common_1 = require("@nestjs/common");
const serialize_1 = require("../common/serialize");
const prisma_service_1 = require("../prisma/prisma.service");
let RemindersService = class RemindersService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    findAll() {
        return this.prisma.reminder
            .findMany({
            orderBy: { dueDate: 'asc' },
        })
            .then(serialize_1.serialize);
    }
    findOne(id) {
        return this.prisma.reminder
            .findUnique({ where: { id } })
            .then((r) => {
            if (!r) {
                throw new common_1.NotFoundException();
            }
            return (0, serialize_1.serialize)(r);
        });
    }
    create(dto) {
        return this.prisma.reminder
            .create({
            data: {
                type: dto.type,
                message: dto.message,
                dueDate: new Date(dto.dueDate),
                entityRef: dto.entityRef,
                assigneeName: dto.assigneeName,
                contactPhone: dto.contactPhone,
                contactEmail: dto.contactEmail,
                contactHow: dto.contactHow,
            },
        })
            .then(serialize_1.serialize);
    }
    async update(id, dto) {
        await this.ensure(id);
        const data = {};
        if (dto.type !== undefined)
            data.type = dto.type;
        if (dto.message !== undefined)
            data.message = dto.message;
        if (dto.dueDate !== undefined)
            data.dueDate = new Date(dto.dueDate);
        if (dto.entityRef !== undefined) {
            data.entityRef = dto.entityRef?.trim() || null;
        }
        if (dto.isSent !== undefined)
            data.isSent = dto.isSent;
        if (dto.assigneeName !== undefined)
            data.assigneeName = dto.assigneeName;
        if (dto.contactPhone !== undefined)
            data.contactPhone = dto.contactPhone;
        if (dto.contactEmail !== undefined)
            data.contactEmail = dto.contactEmail;
        if (dto.contactHow !== undefined)
            data.contactHow = dto.contactHow;
        return this.prisma.reminder
            .update({ where: { id }, data })
            .then(serialize_1.serialize);
    }
    async remove(id) {
        await this.ensure(id);
        await this.prisma.reminder.delete({ where: { id } });
        return { ok: true };
    }
    async mockSend(id) {
        await this.ensure(id);
        return this.prisma.reminder
            .update({
            where: { id },
            data: { isSent: true },
        })
            .then(serialize_1.serialize);
    }
    async ensure(id) {
        const r = await this.prisma.reminder.findUnique({ where: { id } });
        if (!r)
            throw new common_1.NotFoundException();
    }
};
exports.RemindersService = RemindersService;
exports.RemindersService = RemindersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], RemindersService);
//# sourceMappingURL=reminders.service.js.map