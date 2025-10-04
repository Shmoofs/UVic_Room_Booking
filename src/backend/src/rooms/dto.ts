export class RoomQueryDto {
  page?: number; // 1-based
  pageSize?: number; // default 10
  minCapacity?: number;
  maxCapacity?: number;
  buildings?: string; // comma-separated building names
  date?: string; // YYYY-MM-DD
  start?: string; // HH:mm
  end?: string; // HH:mm
}

export type RoomListItem = {
  room_id: number;
  name: string;
  building: string;
  capacity: number;
  available: boolean;
};

export type PaginatedRooms = {
  data: RoomListItem[];
  total: number;
  page: number;
  pageSize: number;
};
