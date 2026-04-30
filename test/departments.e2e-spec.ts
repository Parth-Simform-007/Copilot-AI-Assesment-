import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ConflictException } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';

describe('Departments Deletion (e2e)', () => {
  let app: INestApplication;
  let departmentId: string;
  let employeeId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('should create a department and an employee assigned to it', async () => {
    // Create department
    const deptRes = await request(app.getHttpServer())
      .post('/departments')
      .send({ name: 'TestDept', description: 'Test department' })
      .expect(201);
    departmentId = deptRes.body.id || deptRes.body._id;
    expect(departmentId).toBeDefined();

    // Create employee
    const empRes = await request(app.getHttpServer())
      .post('/employees')
      .send({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: 'Password123!',
        designation: 'Developer',
        departmentId,
        joiningDate: '2026-04-30',
      })
      .expect(201);
    employeeId = empRes.body.id || empRes.body._id;
    expect(employeeId).toBeDefined();
  });

  it('should NOT allow deleting a department with active employees', async () => {
    const res = await request(app.getHttpServer())
      .delete(`/departments/${departmentId}`)
      .expect(200); // Controller returns 200 with error message
    expect(res.body.error).toMatch(/active employee/);
  });

  it('should allow deleting a department with no employees', async () => {
    // Deactivate employee
    await request(app.getHttpServer())
      .put(`/employees/${employeeId}`)
      .send({ isActive: false })
      .expect(200);

    // Now delete department
    const res = await request(app.getHttpServer())
      .delete(`/departments/${departmentId}`)
      .expect(200);
    expect(res.body.message).toBe('Department deleted');
  });

  afterAll(async () => {
    await app.close();
  });
});
