"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateRoomDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const create_room_dto_1 = require("./create-room.dto");
const swagger_2 = require("@nestjs/swagger");
class UpdateRoomDto extends (0, swagger_1.PartialType)((0, swagger_2.OmitType)(create_room_dto_1.CreateRoomDto, ['propertyId'])) {
}
exports.UpdateRoomDto = UpdateRoomDto;
//# sourceMappingURL=update-room.dto.js.map