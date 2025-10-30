export interface Booking {
  id: string;
  user_id: string;
  room_id: number;
  booking_date: string;
  start_time: string;
  end_time: string;
  attendees: number;
  status: string;
  created_at: Date;
  updated_at: Date;
}

export interface BookingResponse {
  data: Booking[];
  total: number;
}

export interface CreateBookingDto {
  user_id: string;
  room_id: number;
  booking_date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  attendees: number;
  status?: string;
}