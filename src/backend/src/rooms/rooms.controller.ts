import { Controller, Get, Query } from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { RoomQueryDto } from './dto';

@Controller('rooms')
export class RoomsController {
  constructor(private readonly service: RoomsService) {}
  @Get()
  list(@Query() q: RoomQueryDto) {
    return this.service.list(q);
  }
}
