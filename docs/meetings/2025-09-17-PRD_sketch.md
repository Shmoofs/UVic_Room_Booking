# PRD Sketch - 17th September 2025
These notes show off our meeting during the morning lab where we sketched about the design document in google docs before getting access to git. All team members were present and contributed equally. 

# Work division for Design Cycle 1:
1. Overview: Unassigned
2. Objective and Goals: Unassigned
3. User Stories: Param 
4. Functional Requirements: Param
5. Quality Attributes: Unassigned
6. ARDs: Tim Al Saudi

## Overview
[Describe what is being built]: #
Universities and colleges are still largely managing classroom bookings for courses and events manually. This is a time consuming process that has ample room for optimizing with technology. While managing classroom bookings for courses is a much more manual task as the booker needs to consider aligning required class timings and class sizes with various degrees students could be participating in. Therefore, we will focus on offering an automated method for staff members to book rooms for events after the rooms have been booked for courses. 
[Tim: This is horrible but it’s a start]: #

## Objectives and Goals
[Why it matters]: #
Goals: 
1. Reduce time spent manually by UVIC staff while booking rooms for courses and events
2. Consolidate all booking in a singular web application
3. Maximize the usage of each room at UVIC, being efficient with space usage
4. Effectively maintain rooms using popularity data provided by the application

## User Stories
[who benefits]: #
1. As user, I must be able to sign into the service using their university account
2. As a user, I must be able to view my past and future bookings and filter by time. 
3. As a user, I must be able to view available classrooms and reserve with one click.
4. As an admin, I should be able to see key operation logs, of bookings created, when the booking was created, and who created the booking, keeping an overall audit log of each user. 
5. As Registrar I must be able to update and assign classroom availability


## Functional Requirements
[what it must do.]: #
1. All users should be able to log in using their university account
2. There are three user types:
Staff
Registrar Staff
Admin
3. By default, all non-admin users would get a general account. An admin can promote a specific user to an admin or registrar account.
4. Rooms, open hours and capacity of each room should be added to the system by registrar staff members 
5. When booking a room, a user should enter an estimate of the number of people they think will be there. This number will be sent to registrar staff to make sure room capacities are maximized. 
6. Registrar staff should be able to look at user’s analytics for room bookings and cancellations
7. A staff user should be able to cancel a room booking anytime before the booking is up. The user should supply a reason in a textbox.
8. A staff user should be able to search for a room using desired filters (building, room, date, time etc.)
9. A staff user should be able to view their booking history and apply desired filters (building, room, date, time etc.)

[Tim: I think we can note down optional functional requirements/user stories as things we should about but might not implement given a time constraint as it’s not necessary for the function of the product. It’s probably still good to show that it was something we considered when writing the project requirements]: #

### OPTIONAL
1. (Optional:) A user should be able to mark a booking as “Done” anytime during the booked time to account for early finishes. 
2. (Optional:) A user should check in to the room within 15 minutes of the booking otherwise the booking would get automatically cancelled. 
3. (Optional?:) A user should be able to waitlist a room, in the scenario it gets cancelled, they would be able to claim the spot.

## Quality Attributes
[Tim Citation for performance:]: #
[1)  https://www.nngroup.com/articles/website-response-times/]: # 
[2) https://www.pencilandpaper.io/articles/ux-pattern-analysis-loading-feedback]: #
###  Performance
- Data Latency: Commands and processes able to run < 10s maximum
### Security
- Data confidentiality: UVic systems should be secure - using whichever authentication method has M365 linked already should let us authenticate easily
- Database session instead of JWT session (more server-side control)
### Usability
- Should be better than existing systems lol
- Easy to learn to use
- Complete booking within x minutes
- X number of clicks to complete booking too? (not too many nested pages)

### Reliability 
- Integrity: Accuracy to ensure no double bookings and correct rooms 
- Readiness of application to perform when needed
- Consistently performs well under certain amount of time or users at a tim


# ADRS Skecth
### 1. Monolithic Architecture (Docker)
- Ease of set up
- Centralized for university use
- Local project - not meant to be generic
- Ease of edit
- Local developer team

### Authentication through Auth.js (Microsoft (M365) Accounts specifically)
- Less complex than JWT
- Seamless integration with frameworks 

### React with typescript for UI
- React is widely used, supported and documented 
- We are using with typescript in place of javascript because we are using NestJS for the entry layer and backend


# Tech Stack
1. Frontend: Typescript with React.
2. Entry Layer: NestJS (TypeScript / Node.js)
3. Backend: NestJS (TypeScript / Node.js)
4. Server-side data store: SQLite
5. Cache and Minimal Messaging: Redis
6. Authentication and Authorization: Auth.js (Auth.js probably better? (manages JWT))
7. API Contract and Validation: You should document your API with an up-to-date OpenAPI specification. You have to pick an OpenAPI compatible tool for API documentation. (Swagger)
8. Testing and Demo Tools: Jest
9. Packaging: Docker

