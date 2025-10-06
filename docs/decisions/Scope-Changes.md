# Scope Changes - Implemenation 1

## Anticipated Scope

The original scope of this project was to deliver a complete classroom booking system. The plan was outlined through our user stories:
    1. User Story - Staff 1: As user, I must be able to sign into the service using their university account
    2. User Story - Staff 2: As a user, I must be able to view my past and future bookings and filter by time. 
    3. User Story - Staff 3: As a user, I must be able to view available classrooms and reserve one with minimal steps so that I can quickly secure a space without unnecessary steps. 
    4. User Story - Admin: As an admin, I should be able to see key operation logs, of bookings created, when the booking was created, and who created the booking, keeping an overall audit log of each user. 
    5. User Story - As Registrar I must be able to update and assign classroom availability 

The goal at the end of this implementation phase to to create an integrated system with a back and front end that would satisfy these user stories. 

## Challenges Encountered

Our team faced numerous challenges throughout this implementation phase which reduced what we could accomplish.

### Time Constraints

Time constraints for this 2 week implementation cycle strongly impacted our team. Each team member is enrolled in 4-6 class, plus other scheduling commitments throughout the week. Moreover, there was a steep learning curve when developing and implementing the web app using the tech stack. With the limited timeline of 2 weeks to learn and implement the application, the planned deliverables were not feasible. The scope was adjusted to account for this.

### Complexity

The original scope of this sprint included the implemenation of an entire full stack system. The tech stack itself (see https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/course_code/course_notes/-/blob/master/project/project-spec.md?ref_type=heads) included 8 different systems that needed to be fully integrated in order to work. Very few of our team members had any experience with any sort of front-end, back-end OR database development, making this an extremely complex project with a very high learning curve that we were only given 2 weeks to complete.


### Integration 

In addition to the time constraints and complexity of this project, we also had to find a way to integrate all our systems together once we had them set up individually. At this point in time, we have our database, front-end, back-end and authentication system all existing in our gitlab project, but we haven't been able to sort out the integration errors between them all yet. Given more time, these errors would be fixed, but we haven't been able to work through linking everything properly yet.


### Gen' AI 

The use of generative AI was promoted during class time and while it was useful for fixing some small issues, it typically failed with more complex problems that require an understanding of the system to figure out. Personally, I found that AI was almost completely useless in helping me walk through large issues as I would spend more time trying to teach it the context and set up of the system when I could have been solving the problem myself.

## Revised/Reduced scope

For the purpose of Implementation 1, our scope was reduced to the following:

1. Design and create the front-end, ready for integration with the database and backend.
2. Create and implement the Backend systems, ready for integration and troubleshooting with the frontend and database.
3. Design the database schema in accordance with functional requirements and User Stories. 
4. Implement an authentication system in the gitlab project with a database schema. 

At this point in time we have created all the above components.
The remaining user stories, regarding the functionality of the booking system have yet to be accomplished. About 25% of the deliverables have been completed, with a remaining est. 75% to be completed. 

## Evidence of Effort

We have worked to the best of our ability on this project for the last 2 weeks. We have met as a team numerous times outside of lab time (see meeting notes) and kept a consistent update log with eachother in a team discord server. 

Our efforts were reflected in the many git branches and commits made in this cycle. These branches demonstrate our efforts building the backend, developing the front end and working towards integration. 

Outside of the branches and commits that we have in this gitlab, all of us spent large amounts of time working through tutorials and exercises for all the different components and systems that we had to learn. Some links are included below as evidence. 

1. Nest.js - https://nextjs.org/learn/dashboard-app/fetching-data
2. Nest.js - https://arnab-k.medium.com/designing-user-dashboards-with-next-js-27b10d535dae
3. Database - https://www.prisma.io/docs/getting-started/quickstart-sqlite#2-model-your-data-in-the-prisma-schema
4. Docker - https://www.docker.com/101-tutorial/
5. Better Auth - https://www.better-auth.com/blog/authjs-joins-better-auth
