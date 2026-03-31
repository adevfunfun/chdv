import { Injectable, NotFoundException } from '@nestjs/common';
import { RoomStatus } from '@prisma/client';
import { serialize } from '../common/serialize';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PublicListingsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Available + explicitly marked public (opt-in listing) */
  list() {
    return this.prisma.room
      .findMany({
        where: {
          status: RoomStatus.AVAILABLE,
          isPublic: true,
        },
        orderBy: [{ price: 'asc' }],
        include: {
          property: {
            select: {
              id: true,
              name: true,
              address: true,
              ward: true,
              lat: true,
              lng: true,
              numberOfFloors: true,
              description: true,
              galleryImageUrls: true,
              videoUrls: true,
            },
          },
          images: { orderBy: { sortOrder: 'asc' } },
        },
      })
      .then(serialize);
  }

  /** Chi tiết phòng cho site public (không lộ dữ liệu khách / hợp đồng) */
  async roomById(id: string) {
    const room = await this.prisma.room.findFirst({
      where: {
        id,
        status: RoomStatus.AVAILABLE,
        isPublic: true,
      },
      include: {
        property: {
          select: {
            id: true,
            name: true,
            address: true,
            ward: true,
            numberOfFloors: true,
            description: true,
            galleryImageUrls: true,
            videoUrls: true,
          },
        },
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!room) {
      throw new NotFoundException();
    }
    const s = serialize(room) as unknown as {
      id: string;
      roomNumber: string;
      floor: number;
      price: number;
      area: number;
      amenities: string[];
      videoUrls: string[];
      images: { url: string }[];
      property: {
        id: string;
        name: string;
        address: string;
        ward: string | null;
        lat: number | null;
        lng: number | null;
        numberOfFloors: number;
        description: string | null;
        galleryImageUrls: string[];
        videoUrls: string[];
      };
    };
    return {
      id: s.id,
      roomNumber: s.roomNumber,
      floor: s.floor,
      price: s.price,
      area: s.area,
      amenities: s.amenities,
      videoUrls: s.videoUrls ?? [],
      images: s.images.map((i) => ({ url: i.url })),
      property: {
        id: s.property.id,
        name: s.property.name,
        address: s.property.address,
        ward: s.property.ward ?? null,
        lat: s.property.lat != null ? Number(s.property.lat) : null,
        lng: s.property.lng != null ? Number(s.property.lng) : null,
        numberOfFloors: s.property.numberOfFloors,
        description: s.property.description ?? null,
        galleryImageUrls: s.property.galleryImageUrls ?? [],
        videoUrls: s.property.videoUrls ?? [],
      },
    };
  }
}
