# User Manual

## System Architecture 

Our [List of ADRs](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/tree/main/docs/Design%202%20-%20PRD?ref_type=heads) details the major design choices for this project such as our adoption of BetterAuth for authentication and Nest.js for our frontend. We suggest reviewing the [Design 1 PRD Files](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/tree/main/docs/Design%201%20-%20PRD?ref_type=heads) to understand which systems we used for this project before diving into the code.


## Starting the Web App with Docker

        1. In "src" run: docker-compose build

        2. then run: docker-compose up

        3. In a browser go to: http://localhost:3000/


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

<br>

## Acceptance Tests for Marking

The following section is the manual and automated tests for our Room Bookings web app. These tests achieve system coverage by being directly tied to at least one functional requirement or other system specification. All functional requirements for our system have at least 1 associated test.

### Login Tests

1. Login as Staff [Functional Requirement 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/25) - [Functional Requirement 2](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/27) - [User Story 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/3) - [Work not achieved in Cycle 1 - item 4](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/work_items/45) 

        1.1 open http://localhost:3000/ in a web browser
        Expected behaviour: browser shows "welcome to UVic Room Booking" page

        1.2 Click "Log in"
        Expected behaviour: webpage changes to "login to your account" page

        1.3 Enter the credentials for a Staff account as per Appendix >>> Testing Accounts >>> Staff

        1.4 Click "Sign in"
        Expected Behaviour: The Staff dashboard loads and shows all saved user data



2. Login as Registrar [Functional Requirement 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/25) - [Functional Requirement 2](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/27) - [User Story 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/3) - [Work not achieved in Cycle 1 - item 4](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/work_items/45) 

        2.1 open http://localhost:3000/ in a web browser
        Expected behaviour: browser shows "welcome to UVic Room Booking" page

        2.2 Click "Log in"
        Expected behaviour: webpage changes to "login to your account" page

        2.3 Enter the credentials for the Registrar account as per Appendix >>> Testing Accounts >>> Registrar

        2.4 Click "Sign in"
        Expected Behaviour: The Registrar dashboard loads and shows all saved user data


3. Login as Admin [Functional Requirement 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/25) - [Functional Requirement 2](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/27) - [User Story 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/3) - [Work not achieved in Cycle 1 - item 4](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/work_items/45) 

        3.1 open http://localhost:3000/ in a web browser
        Expected behaviour: browser shows "welcome to UVic Room Booking" page

        3.2 Click "Log in"
        Expected behaviour: webpage changes to "login to your account" page

        3.3 Enter the credentials for the Admin account as per Appendix >>> Testing Accounts >>> Admin

        4.4 Click "Sign in"
        Expected Behaviour: The Admin dashboard loads and shows all saved user data and app analytics

4. Incorrect Username and/or Password [Functional Requirement 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/25) - [Functional Requirement 2](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/27) - [User Story 1](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/3)

        4.1 open http://localhost:3000/ in a web browser
        Expected behaviour: browser shows "welcome to UVic Room Booking" page

        4.2 Click "Log in"
        Expected behaviour: webpage changes to "login to your account" page

        4.3 Enter credentials that do not match any username or password

        4.4 Click "Sign in"
        Expected Behaviour: The login screen shows an incorrect password/username error. No account is accessed

        4.5 Enter credentials that match a username in Appendix >>> Testing Accounts but does not match the password 

        4.6 Click "Sign in"
        Expected Behaviour: The login screen shows an incorrect password/username error. No account is accessed

        4.7 Enter credentials that do not match any username but do match a password in Appendix >>> testing accounts

        4.8 Click "Sign in"
        Expected Behaviour: The login screen shows an incorrect password/username error. No account is accessed

<br>

### Bookings Tests

#### Staff - [Booking Workflow Requirements](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/work_items/44)

##### Add Booking - [FR 5](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/30)

        1. Log into the Staff account as per Login-Test 1

        2. Click "Book a room" in the left sidebar

        3. Arbitrarily select a room and click "book"

        4. Enter a value for "Estimated Attendees", "Days" and 'Time" 

        5. Select "yes, confirm"
        Expected Behaviour: Website shows a "booking made successfully" message. The booking appears in the "your bookings" section of the "Home" dashboard.


##### Cancel Booking - [FR 7](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/32)

        1. Log into an account with at least 1 booking already made

        2. Click "Home" in the left sidebar

        3. Under "Your Bookings" arbitrarily select a booking and click "cancel"

        4. Select a reason for cancelling 

        5. Select "confirm cancellation"
        Expected Behaviour: Website shows a "booking cancelled successfully" message. The booking is removed from the list of bookings


##### Filter Rooms for New Booking - [FR 8](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/33)

        1. Log into the Staff account as per Login-Test 1

        2. Click "Book a room" in the left sidebar

        3. Apply different filters from each category. Make sure that filtering with the same min and max values shows only the rooms with exactly that value.

        4. Click "Apply filters"
        Expected Behaviour: The list of rooms is filtered exactly to match the chosen filters.


##### View Previous Bookings - [FR 9](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/34) - [FR 10](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/35)
      
        1. Log into an account with at least 1 booking already made

        2. Click "Home" in the left sidebar

        3. Make sure "Your Bookings" populates
        Expected Behaviour: "Your Bookings" populates the entire list of previous and current semesterly bookings



<br>

#### Registrar - [Registrar Workflow Requirements](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/work_items/44)


##### Booking Editing - [FR 4](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/29) - [FR 12](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/37)


        1. Log into the Registrar account as per Login-Test 2

        2. From the Registrar Dashboard select "manage bookings" 

        3. Reject a random booking
        Expected Behaviour: Booking status changes to cancelled

##### Room Editing - [FR 4](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/29) - [FR 12](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/37)


        1. Log into the Registrar account as per Login-Test 2

        2. From the Registrar Dashboard select "room maintenance" 

        3. Change the capacity of a room 

        4. Click the checkmark
        Expected Behaviour: Capacity is set without error


##### View Estimated Attendance - [FR 5](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/30) 

        1. Log into the Registrar account as per Login-Test 2

        2. From the Registrar Dashboard select "manage bookings" 

        3. View "Est. Students (Capacity)"
        Expected Behaviour: Each booking has a value above 0 and a utilization value tag


##### View Room Analytics - [FR 6](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/31)
       
        1. Log into the Registrar account as per Login-Test 2

        2. From the Registrar Dashboard select "analytics" 
        Expected Behaviour: "Top Popular Rooms" and "Daily Bookings" analytics appear


<br>

### Admin Tests

##### View Admin Analytics - [FR 11](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/36)

        1. Log into the Admin account as per Login-Test 3

        2. From the Admin Dashboard select "System Health"
        Expected Behaviour: System Health analytics appear as "healthy"

        3. Go back to the admin dashboard
        
        4. From the Admin Dashboard select "System Configuration"
        Expected Behaviour: Add or Update Configuration menu appears. No buttons are greyed out.

        5. Go back to the admin dashboard

        6. From the Admin Dashboard select "Audit Logs"
        Expected Behaviour: Audit Logs appear

<br>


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
 in the "backendEnd" folder in "src" run: npm run test:e2e

<br>

### Appendix

#### Testing Accounts

##### Admin 
Username: admin

Password: admin123

##### Registrar 
Username: registrar

Password: registrar123

##### Staff 
Username: staff1

Password: staff123

Username: staff2

Password: staff123