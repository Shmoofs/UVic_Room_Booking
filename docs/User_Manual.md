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
 In the "frontEnd" folder in "src" run: npm run test

 ### Back End 
 in the "backendEnd" folder in "src" run: test:e2e

## [Manual] Acceptance Tests for Marking

### Login Tests

1. Login as Staff [Functional Requirement 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/25) - [Functional Requirement 2](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/27) - [User Story 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/3) - [Work not achieved in Cycle 1 - item 4](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/work_items/45) 

        1.1 open http://localhost:3000/ in a web browser
        Expected behaviour: browser shows "welcome to UVic Room Booking" page

        1.2 Click "Log in"
        Expected behaviour: webpage changes to "login to your account" page

        1.3 Enter the credentials for the Staff account as per Appendix >>> Testing Accounts >>> Staff

        1.4 Click "Sign in"
        Expected Behaviour: The Staff dashboard loads and shows all saved user data



2. Login as Registrar [Functional Requirement 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/25) - [Functional Requirement 2](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/27) - [User Story 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/3) - [Work not achieved in Cycle 1 - item 4](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/work_items/45) 

        1.1 open http://localhost:3000/ in a web browser
        Expected behaviour: browser shows "welcome to UVic Room Booking" page

        1.2 Click "Log in"
        Expected behaviour: webpage changes to "login to your account" page

        1.3 Enter the credentials for the Registrar account as per Appendix >>> Testing Accounts >>> Registrar

        1.4 Click "Sign in"
        Expected Behaviour: The Registrar dashboard loads and shows all saved user data


3. Login as Admin [Functional Requirement 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/25) - [Functional Requirement 2](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/27) - [User Story 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/3) - [Work not achieved in Cycle 1 - item 4](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/work_items/45) 

        1.1 open http://localhost:3000/ in a web browser
        Expected behaviour: browser shows "welcome to UVic Room Booking" page

        1.2 Click "Log in"
        Expected behaviour: webpage changes to "login to your account" page

        1.3 Enter the credentials for the Admin account as per Appendix >>> Testing Accounts >>> Admin

        1.4 Click "Sign in"
        Expected Behaviour: The Admin dashboard loads and shows all saved user data and app analytics

4. Incorrect Username and/or Password [Functional Requirement 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/25) - [Functional Requirement 2](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/27) - [User Story 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/3)

        1.1 open http://localhost:3000/ in a web browser
        Expected behaviour: browser shows "welcome to UVic Room Booking" page

        1.2 Click "Log in"
        Expected behaviour: webpage changes to "login to your account" page

        1.3 Enter credentials that do not match any username or password

        1.4 Click "Sign in"
        Expected Behaviour: The login screen shows an incorrect password/username error. No account is accessed

        1.5 Enter credentials that match a username in Appendix >>> Testing Accounts but does not match the password 

        1.6 Click "Sign in"
        Expected Behaviour: The login screen shows an incorrect password/username error. No account is accessed

        1.7 Enter credentials that do not match any username but do match a password in Appendix >>> testing accounts

        1.8 Click "Sign in"
        Expected Behaviour: The login screen shows an incorrect password/username error. No account is accessed


### Bookings Tests

#### Staff
https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/work_items/44

##### Add Booking

##### Cancel Booking

##### Filter Rooms for New Booking

##### View Previous Bookings

https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/30
https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/32
https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/33
https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/34
https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/35

#### Registrar 
https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/work_items/44

https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/29
https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/30
https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/31
https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/35
https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/37

### Admin Tests

https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/36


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