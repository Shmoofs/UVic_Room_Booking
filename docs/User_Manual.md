# User Manual

## Starting the Web App with Docker

## Starting the Web App without Docker

### Back End

1. Start Backend
    
        1.1 cd src\backend

        1.2 run: npm i

        1.3 run: npx prisma generate

        1.4 run: npx prisma db push

        1.5 run: npm run seed

        1.6 run: npm prisma migrate

        1.7 run: npm run start:dev

### Front End 

2. Start Front-end
    
        2.1 cd src\frontend

        2.2 run: npm i

        2.3 run: npm run dev

### Launching
3. Launch Web App

        3.1 open http://localhost:3000/ in a web browser (tested in chrome)


## Automated Tests

Our Automated Test Suite(s) check the following:

- AuthController login success + invalid credentials
- Staff room search filters / invalid query handling
- Staff booking create, prevent overlaps, cancel-delete-reserve reuse, status cancel endpoint, bulk cancellation
- Staff acceptance flow: sign in, search, book, booking persists
- Staff acceptance undo flow: cancel then rebook same slot
- Registrar maintenance lifecycle: create/list/delete maintenance, booking blocked by maintenance
- Registrar analytics: top rooms, daily bookings; booking history filtered by status/room
- Registrar schedule integrity: dry-run suggestions, apply moves, audit logging
- Admin health check, config updates, audit log retrieval (plus in acceptance suite)
- Performance smoke: /rooms response under 500 ms
- Frontend login UI: render, error handling, success redirect/token storage
- Frontend registrar users UI: list rendering, block user flow with refresh

### Front End 
 In the "frontend" folder in "src" run: npm run test

 ### Back End 
 in the "backendend" folder in "src" run: test:e2e

## [Manual] Acceptance Tests for Marking

### Login Tests

1. Login as Staff [Functional Requirement 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/25) - [User Story 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/3) 

        1.1 open http://localhost:3000/ in a web browser
        Expected behaviour: browser shows "welcome to UVic Room Booking" page

        1.2 Click "Log in"
        Expected behaviour: webpage changes to "login to your account" page

        1.3

        1.4



2. Login as Registrar [Functional Requirement 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/25) - [User Story 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/3)

3. Login as Admin [Functional Requirement 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/25) - [User Story 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/3)

4. Incorrect Username and/or Password

### Bookings Tests

### Admin Tests



### Appendix

#### Testing Accounts

##### Admin 
Username: admin

Password: admin123

##### Registrar 
Username: registrar

Password: registrar123

##### Staff 
Username: staff

Password: staff123