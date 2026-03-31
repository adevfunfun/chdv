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
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const bcrypt = require("bcrypt");
const permissions_1 = require("../common/constants/permissions");
const prisma_service_1 = require("../prisma/prisma.service");
let UsersService = class UsersService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    actorPermissions(actor) {
        return actor.roleSlug === 'owner'
            ? [...permissions_1.ALL_APP_PERMISSIONS]
            : actor.permissions;
    }
    ensureCanGrant(actor, granted) {
        const allowed = this.actorPermissions(actor);
        const illegal = granted.filter((p) => !allowed.includes(p));
        if (illegal.length) {
            throw new common_1.ForbiddenException('Không gán được quyền bạn không có');
        }
    }
    async permissionsForRoleId(roleId) {
        const role = await this.prisma.role.findUnique({
            where: { id: roleId },
            include: { permissions: true },
        });
        if (!role) {
            throw new common_1.NotFoundException('Không tìm thấy vai trò');
        }
        if (role.slug === 'owner') {
            return [...permissions_1.ALL_APP_PERMISSIONS];
        }
        return role.permissions.map((p) => p.permission);
    }
    async list(actor) {
        const select = {
            id: true,
            email: true,
            name: true,
            isActive: true,
            createdAt: true,
            createdById: true,
            role: { select: { id: true, name: true, slug: true } },
        };
        if (actor.roleSlug === 'owner') {
            return this.prisma.user.findMany({
                orderBy: { createdAt: 'asc' },
                select,
            });
        }
        if (actor.roleSlug === 'admin') {
            return this.prisma.user.findMany({
                where: {
                    OR: [{ id: actor.sub }, { createdById: actor.sub }],
                },
                orderBy: { createdAt: 'asc' },
                select,
            });
        }
        throw new common_1.ForbiddenException();
    }
    async create(actor, dto) {
        const targetRole = await this.prisma.role.findUnique({
            where: { id: dto.roleId },
        });
        if (!targetRole) {
            throw new common_1.NotFoundException('Không tìm thấy vai trò');
        }
        if (targetRole.slug === 'owner') {
            throw new common_1.BadRequestException('Không tạo tài khoản chủ sở hữu qua API');
        }
        if (targetRole.slug === 'admin' && actor.roleSlug !== 'owner') {
            throw new common_1.ForbiddenException('Chỉ chủ sở hữu được tạo quản trị viên');
        }
        const targetPerms = await this.permissionsForRoleId(dto.roleId);
        this.ensureCanGrant(actor, targetPerms);
        if (actor.roleSlug === 'admin') {
        }
        else if (actor.roleSlug !== 'owner') {
            throw new common_1.ForbiddenException();
        }
        const passwordHash = await bcrypt.hash(dto.password, 10);
        return this.prisma.user.create({
            data: {
                email: dto.email.toLowerCase(),
                passwordHash,
                name: dto.name,
                roleId: dto.roleId,
                createdById: actor.sub,
            },
            select: {
                id: true,
                email: true,
                name: true,
                isActive: true,
                role: { select: { id: true, name: true, slug: true } },
            },
        });
    }
    async patch(actor, userId, dto) {
        const target = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { role: true },
        });
        if (!target) {
            throw new common_1.NotFoundException();
        }
        if (target.role.slug === 'owner' && actor.roleSlug !== 'owner') {
            throw new common_1.ForbiddenException();
        }
        if (actor.roleSlug === 'admin') {
            if (target.id !== actor.sub && target.createdById !== actor.sub) {
                throw new common_1.ForbiddenException();
            }
            if (target.role.slug === 'admin') {
                throw new common_1.ForbiddenException();
            }
        }
        else if (actor.roleSlug !== 'owner') {
            throw new common_1.ForbiddenException();
        }
        if (dto.roleId !== undefined) {
            const newRole = await this.prisma.role.findUnique({
                where: { id: dto.roleId },
            });
            if (!newRole) {
                throw new common_1.NotFoundException('Không tìm thấy vai trò');
            }
            if (newRole.slug === 'owner') {
                throw new common_1.BadRequestException('Không gán vai trò chủ sở hữu');
            }
            if (newRole.slug === 'admin' && actor.roleSlug !== 'owner') {
                throw new common_1.ForbiddenException('Chỉ chủ sở hữu gán vai trò quản trị');
            }
            const newPerms = await this.permissionsForRoleId(dto.roleId);
            this.ensureCanGrant(actor, newPerms);
        }
        if (dto.isActive === false && target.role.slug === 'owner') {
            throw new common_1.BadRequestException('Không vô hiệu hóa chủ sở hữu');
        }
        return this.prisma.user.update({
            where: { id: userId },
            data: {
                ...(dto.roleId !== undefined ? { roleId: dto.roleId } : {}),
                ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
            },
            select: {
                id: true,
                email: true,
                name: true,
                isActive: true,
                role: { select: { id: true, name: true, slug: true } },
            },
        });
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], UsersService);
//# sourceMappingURL=users.service.js.map