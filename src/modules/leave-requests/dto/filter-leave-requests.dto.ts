export class FilterLeaveRequestsDto {
  employeeId?: string;
  departmentId?: string;
  status?: 'pending' | 'approved' | 'rejected' | 'cancelled';
  startDate?: string;
  endDate?: string;
}
