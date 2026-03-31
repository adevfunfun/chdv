export declare class CreatePropertyDto {
    name: string;
    address: string;
    ward?: string;
    lat?: number;
    lng?: number;
    numberOfFloors: number;
    rentCollectionDay?: number | null;
    description?: string;
    coverImageUrl?: string;
    galleryImageUrls?: string[];
    videoUrls?: string[];
    mainElectricityReading?: number;
    mainWaterReading?: number;
    mainMeterReadingAt?: string;
    mainElectricityPhotoUrl?: string;
    mainWaterPhotoUrl?: string;
}
