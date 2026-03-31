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
exports.RolesService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
function slugify(name) {
    const base = name
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    return base || 'role';
}
let RolesService = class RolesService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list() {
        const rows = await this.prisma.role.findMany({
            orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
            include: {
                permissions: true,
                _count: { select: { users: true } },
            },
        });
        return rows.map((r) => ({
            id: r.id,
            name: r.name,
            slug: r.slug,
            isSystem: r.isSystem,
            userCount: r._count.users,
            permissions: r.permissions.map((p) => p.permission),
            createdAt: r.createdAt,
            updatedAt: r.updatedAt,
        }));
    }
    async create(dto) {
        const slug = (dto.slug?.trim() || slugify(dto.name)).toLowerCase();
        const exists = await this.prisma.role.findUnique({ where: { slug } });
        if (exists) {
            throw new common_1.ConflictException('Slug đã tồn tại');
        }
        try {
            const role = await this.prisma.role.create({
                data: {
                    name: dto.name.trim(),
                    slug,
                    isSystem: false,
                    permissions: {
                        create: dto.permissions.map((permission) => ({ permission })),
                    },
                },
                include: { permissions: true },
            });
            return {
                id: role.id,
                name: role.name,
                slug: role.slug,
                isSystem: role.isSystem,
                userCount: 0,
                permissions: role.permissions.map((p) => p.permission),
                createdAt: role.createdAt,
                updatedAt: role.updatedAt,
            };
        }
        catch (e) {
            if (e &&
                typeof e === 'object' &&
                'code' in e &&
                e.code === 'P2002') {
                throw new common_1.ConflictException('Slug đã tồn tại');
            }
            throw e;
        }
    }
    async update(id, dto) {
        const role = await this.prisma.role.findUnique({ where: { id } });
        if (!role) {
            throw new common_1.NotFoundException();
        }
        if (role.slug === 'owner') {
            throw new common_1.BadRequestException('Không chỉnh sửa vai trò chủ sở hữu');
        }
        await this.prisma.$transaction(async (tx) => {
            if (dto.name !== undefined) {
                await tx.role.update({
                    where: { id },
                    data: { name: dto.name.trim() },
                });
            }
            if (dto.permissions !== undefined) {
                await tx.rolePermission.deleteMany({ where: { roleId: id } });
                if (dto.permissions.length) {
                    await tx.rolePermission.createMany({
                        data: dto.permissions.map((permission) => ({ roleId: id, permission })),
                    });
                }
            }
        });
        return this.list().then((all) => all.find((r) => r.id === id));
    }
    async remove(id) {
        const role = await this.prisma.role.findUnique({
            where: { id },
            include: { _count: { select: { users: true } } },
        });
        if (!role) {
            throw new common_1.NotFoundException();
        }
        if (role.isSystem) {
            throw new common_1.BadRequestException('Không xóa vai trò hệ thống');
        }
        if (role._count.users > 0) {
            throw new common_1.BadRequestException('Còn nhân viên đang dùng vai trò này — hãy đổi vai trò trước');
        }
        await this.prisma.role.delete({ where: { id } });
        return { ok: true };
    }
};
exports.RolesService = RolesService;
exports.RolesService = RolesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], RolesService);
//# sourceMappingURL=roles.service.js.map