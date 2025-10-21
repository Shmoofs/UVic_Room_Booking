export interface Room {
  room_id: number;
  name: string;
  building: string;
  capacity: number;
  available: boolean;
}

export interface RoomResponse {
  data: Room[];
  total: number;
  page: number;
  pageSize: number;
}

export interface RoomQuery {
  page?: number;
  pageSize?: number;
  minCapacity?: number;
  maxCapacity?: number;
  building?: string;
  startDate?: string;
  startTime?: string;
  endDate?: string;
  endTime?: string;
}