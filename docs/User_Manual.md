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

## Acceptance Tests for Marking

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



### Appendix A 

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