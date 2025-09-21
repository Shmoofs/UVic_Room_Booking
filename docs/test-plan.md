# Test Plan – UVic Classroom Booking (Cycle I)

## 1. Purpose  
This test plan describes how we will verify that the classroom booking tool meets the **functional requirements** (sign-in, booking, cancellation, role permissions) and **quality attributes** (performance, security, usability, reliability, availability, maintainability, accessibility) defined in our PRD and utility tree.  

Our goal is to provide clear evidence that the system works as intended, using a combination of automated tests (with Jest) and manual acceptance walkthroughs.

---

## 2. Test Approach  
We will use a layered testing strategy:

- **Unit tests** (using **Jest**) for core business logic such as booking validation, role permissions, and conflict detection.  
- **Integration/API tests** (Jest with supertest) for verifying endpoints, database interactions (SQLite), and session handling.  
- **System/acceptance tests** as manual walkthroughs to demonstrate booking flows, role permissions, and rollback scenarios.  
- **Performance/concurrency checks** using parallel Jest test runners to simulate multiple users booking the same slot.  

All tests will be runnable inside **Docker containers** so that CI/CD pipelines and local environments behave consistently.  

**Coverage target:** ~80% backend, ~70% frontend, ensuring every requirement and scenario is linked to at least one test.

---

## 3. Functional Test Flows  

### Staff role  
- Sign in with UVic account (via Auth.js stub in test environment).  
- Search available classrooms with filters.  
- Reserve with one click.  
- Cancel a booking and optionally undo it.  
- View booking history with filters.  

### Registrar role  
- Maintain classrooms, capacities, and availability.  
- Mark maintenance windows.  
- View booking/cancellation analytics chart.  
- Resolve booking conflicts and ensure schedule integrity.  

### Admin role  
- View audit logs (who, when, what).  
- Access system health/configuration page.  

---

## 4. Quality Attribute Scenarios  

| Attribute      | Test Scenario | Testing Approach |
|----------------|---------------|------------------|
| **Performance** | Page/data loads <10s; feedback <1s | Basic timing logs; API response checks |
| **Security** | Only UVic logins; sessions stored server-side | API tests with Jest; verify session cookies |
| **Usability** | Staff learns system <15 min; bookings <5 min, <10 clicks | Manual walkthroughs |
| **Reliability** | No double bookings; cancel/undo accurate; handle 30 concurrent users; conflicts resolved <10s | Concurrency tests with Jest; booking lifecycle tests |
| **Availability** | System up 99% during demo; recovery within 30 min | Manual container restart and recovery test |
| **Maintainability** | Well-documented code; features added within 2 person-weeks | Code review + documentation check |
| **Accessibility** | Labels and error messages on UI; navigation simple | Manual walkthroughs |

---

## 5. Acceptance Tests

1. **Staff makes a booking**  
   - Sign in → Search room → Reserve → See success → Appears in history.  

2. **Prevent double booking**  
   - Two users reserve same slot → One success, other gets failure message.  

3. **Cancel & Undo**  
   - Cancel booking → Success message → Undo within 10s → Booking restored if free.  

4. **Registrar functions**  
   - Registrar marks maintenance → Booking attempt fails.  
   - Registrar views analytics chart.  

5. **Admin functions**  
   - Admin views audit log and system health page.  

---

## 6. Execution Plan  

- **During development**: Developers write Jest unit tests alongside code.  
- **Before merging features**: Run integration and API tests locally and in CI.  
- **At milestone builds**: Perform manual acceptance walkthroughs for role-based workflows.  
- **Pre-demo**: Run concurrency and performance tests; confirm availability recovery with Docker restarts.  

---

## 7. Risks & Mitigation  

- **Race conditions (double booking)** → handled via database constraints; tested with concurrency scenarios.  
- **Auth system complexity** → use Auth.js test provider in CI to avoid dependency on real M365.  
- **Slow UI response** → log and review API response times; optimize if consistently >1s.  
- **Accessibility gaps** → check labels/error messages before demo.  

---

## 8. Evidence to Provide  

- Test results from Jest (unit and integration).  
- Coverage reports showing thresholds met.  
- Demo of acceptance tests (recording or live).  
