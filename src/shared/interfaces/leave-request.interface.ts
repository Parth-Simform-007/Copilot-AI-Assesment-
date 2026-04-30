export type LeaveRequestStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'cancelled';

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  fromDate: string; // YYYY-MM-DD
  toDate: string; // YYYY-MM-DD
  workingDays: number; // pre-calculated, excludes weekends + public holidays
  reason: string;
  status: LeaveRequestStatus;
  createdAt: Date;
  updatedAt: Date;
  approvedBy?: string; // manager or HR id
  approvedAt?: Date;
  rejectedBy?: string;
  rejectedAt?: Date;
  rejectionReason?: string;
  cancelledBy?: string;
  cancelledAt?: Date;
  auditTrail: Array<{
    action: 'submit' | 'approve' | 'reject' | 'cancel';
    userId: string;
    timestamp: Date;
    note?: string;
  }>;
}
