import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InMemoryStore } from '../../store/in-memory.store';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { LeaveRequest } from '../../shared/interfaces/leave-request.interface';

/**
 * ============================================================
 * MODULE 4 — TRAINEE IMPLEMENTATION
 * ============================================================
 * This service is intentionally left empty for trainees to implement.
 *
 * Refer to HRFLOW_BACKEND_IMPLEMENTATION.md → Section 8 for:
 *  - Endpoint specifications
 *  - Business rules (working days calc, balance check, overlap detection, etc.)
 *  - DTO definitions
 *
 * Key business rules to implement:
 * 1. Working days calculation (exclude weekends + public holidays)
 * 2. Balance check before submission
 * 3. Overlap detection against existing approved leaves
 * 4. Deduct balance only on APPROVAL (not on submission)
 * 5. Restore balance on cancellation of an approved leave
 * 6. Manager scope — can only approve direct reports
 * 7. Self-approval forbidden
 * 8. Mandatory reject reason (non-empty comments)
 */
@Injectable()
export class LeaveRequestsService {
	constructor(private readonly store: InMemoryStore) {}

	create(dto: CreateLeaveRequestDto, user: any): LeaveRequest {
		// Only employees or HR can submit
		if (user.role !== 'employee' && user.role !== 'hr_admin') {
			throw new ForbiddenException('Only employees or HR can submit leave requests');
		}

		// Validate leave type exists
		const leaveType = this.store.leaveTypes.find((lt) => lt.id === dto.leaveTypeId);
		if (!leaveType) throw new BadRequestException('Invalid leave type');

		// Validate dates
		const from = new Date(dto.fromDate);
		const to = new Date(dto.toDate);
		if (isNaN(from.getTime()) || isNaN(to.getTime()) || from > to) {
			throw new BadRequestException('Invalid date range');
		}

		// Calculate working days (excluding weekends, public holidays)
		const publicHolidays = this.store.publicHolidays.map((h) => h.date);
		let workingDays = 0;
		for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
			const day = d.getDay();
			const iso = d.toISOString().slice(0, 10);
			if (day !== 0 && day !== 6 && !publicHolidays.includes(iso)) {
				workingDays++;
			}
		}
		if (workingDays <= 0) throw new BadRequestException('No working days in range');

		// Check for overlapping approved leaves
		const employeeId = user.role === 'employee' ? user.id : dto['employeeId'] || user.id;
		const overlaps = this.store.leaveRequests.some((lr) =>
			lr.employeeId === employeeId &&
			lr.status === 'approved' &&
			((from <= new Date(lr.toDate) && to >= new Date(lr.fromDate)))
		);
		if (overlaps) throw new BadRequestException('Overlapping approved leave exists');

		// Check leave balance (find balance for employee and leave type)
		const balance = this.store.leaveBalances.find(
			(b) => b.employeeId === employeeId && b.leaveTypeId === dto.leaveTypeId
		);
		if (!balance || balance.balance < workingDays) {
			throw new BadRequestException('Insufficient leave balance');
		}

		// Create leave request
		const now = this.store.now();
		const leaveRequest: LeaveRequest = {
			id: this.store.generateId(),
			employeeId,
			leaveTypeId: dto.leaveTypeId,
			fromDate: dto.fromDate,
			toDate: dto.toDate,
			workingDays,
			reason: dto.reason,
			status: 'pending',
			createdAt: now,
			updatedAt: now,
			auditTrail: [
				{
					action: 'submit',
					userId: user.id,
					timestamp: now,
				},
			],
		};
		this.store.leaveRequests.push(leaveRequest);
		return leaveRequest;
	}
}
