If you use AI tools different from Github Copilot, or you are not using the automated plugin to copy your Github copilot chats to this repository, you should  use this file to list the AI prompts you used, sorted by date. Wherever possible please also include links to chatlogs.

Date: September 20 2025
Maya Ho Lung
Prompt: 
using this: Performance
Responsiveness: User interactions must complete within 10 seconds maximum
Multi-user functionality: When multiple users attempt to book the same room, the system must resolve the conflict within 10 seconds maximum
Security 
Data confidentiality: Only authorized UVIC users (authenticated through M365) can access the booking system
Session management: Authentication sessions must be stored on the server instead of client side JWT's to allow for more server side control
Usability
Learnability: Staff users should be able to quickly learn how to use the system in under 15 minutes, faster than the current manual process
Efficiency: Users can easily navigate and use the system to complete a booking within 5 minutes
Reliability
Data integrity: Accurate booking data (no double bookings, correct rooms, correct size, and cancellations properly reflected)
Data consistency: The system should be able to perform successfully with up to 30 users at a time. All processes during this time meet performance requirements
Availability
Uptime: The system should be available 99% of the time with minimal unplanned downtime
Fault tolerance: The system should recover from a fault within 30 minutes
Maintainability
Documentation: Code and system should be well documented for future use
New functions: New functionality can be added within 2 person weeks without major system refactoring
Accessibility
User support: All UI interactive elements must be have labels and error messages
Consistent navigation: Navigation menus and controls must be consistent across pages allowing completion of book in under 10 clicks

can you write a markdown file for a mermaid chart in this style: ```mermaid

%%{ init: { 'flowchart': { 'curve': 'linear' } } }%%
graph LR;
  Utility--> Performance;
  Performance--> Responsiveness;
  Utility--> Security;
  Utility--> Usability;
  Utility--> Reliability;
  Utility--> Availability;
  Utility--> Maintainability;
  Utility--> Accessability;

i already started some of it


Response:
%%{ init: { 'flowchart': { 'curve': 'linear' } } }%%
graph LR;

  Utility-->Performance;
  Performance-->Responsiveness;
  Performance-->MultiUserFunctionality;

  Utility-->Security;
  Security-->DataConfidentiality;
  Security-->SessionManagement;

  Utility-->Usability;
  Usability-->Learnability;
  Usability-->Efficiency;

  Utility-->Reliability;
  Reliability-->DataIntegrity;
  Reliability-->DataConsistency;

  Utility-->Availability;
  Availability-->Uptime;
  Availability-->FaultTolerance;

  Utility-->Maintainability;
  Maintainability-->Documentation;
  Maintainability-->NewFunctions;

  Utility-->Accessibility;
  Accessibility-->UserSupport;
  Accessibility-->ConsistentNavigation;

  %% Optional: adding descriptions as sublabels
  Responsiveness["User interactions must complete within 10 seconds"];
  MultiUserFunctionality["Resolve room booking conflicts within 10 seconds"];
  DataConfidentiality["Only authorized UVIC users via M365 can access"];
  SessionManagement["Sessions stored on server, not client-side JWTs"];
  Learnability["Staff can learn in under 15 minutes"];
  Efficiency["Bookings can be completed within 5 minutes"];
  DataIntegrity["No double bookings; accurate room and cancellations"];
  DataConsistency["Handles up to 30 users meeting performance"];
  Uptime["System available 99% of the time"];
  FaultTolerance["Recover from faults within 30 minutes"];
  Documentation["Well documented code and system"];
  NewFunctions["New features in 2 person-weeks without major refactor"];
  UserSupport["UI elements have labels and error messages"];
  ConsistentNavigation["Navigation consistent; complete booking in <10 clicks"];

  Date: September 21 2025
  Mansahaj Singh Popli
  Request: Based on the image for quality attributes come up with a basic test plan
  Response: Got it 👍 — here’s a simplified **Test Plan** that matches your PRD and the quality attribute utility tree, without going deep into the tech stack or tools.

---

# Test Plan – UVic Classroom Booking (Cycle I)

## 1. Purpose

This plan describes how we will test the classroom booking tool to ensure it meets both the functional requirements (sign-in, booking, cancellation, role permissions, etc.) and the quality attributes (performance, usability, reliability, security, etc.) outlined in the PRD and utility tree.

---

## 2. Test Approach

We will use a mix of **unit tests**, **system/functional tests**, and **acceptance tests**. Automated tests will cover the main booking flows, while some quality scenarios (like usability and accessibility) will be confirmed through manual walkthroughs.

Coverage target: Most code paths should be tested, and every functional and quality requirement must have at least one corresponding test.

---

## 3. Functional Test Flows

* **Staff role**

  * Sign in with a UVic account
  * Search for available rooms (filters for building, room, time, etc.)
  * Make a booking with one click
  * Cancel a booking and optionally undo it
  * View booking history

* **Registrar role**

  * Sign in
  * Add and maintain classrooms, open hours, and capacities
  * Mark rooms as under maintenance
  * View statistics (basic analytics chart)
  * Resolve booking conflicts or abusive accounts

* **Admin role**

  * Sign in
  * View system audit logs
  * Check system health/configuration

---

## 4. Quality Attribute Scenarios

* **Performance**

  * Pages and data must load within 10 seconds
  * User actions must give feedback (e.g., spinner, message) within 1 second

* **Security**

  * Only UVic accounts can log in
  * Sessions are managed securely

* **Usability**

  * A new staff member should learn to use the system in under 15 minutes
  * A booking should be completable in under 5 minutes and fewer than 10 clicks

* **Reliability**

  * No double bookings for the same room and time
  * Up to 30 users can attempt bookings at the same time, with conflicts resolved within 10 seconds
  * Cancellation and undo work correctly

* **Availability**

  * System should be available at least 99% of the time in the demo environment
  * Recovery from faults (e.g., container restart) should occur within 30 minutes

* **Maintainability**

  * Code and system are documented
  * New features should be addable within 2 person-weeks without major redesign

* **Accessibility**

  * All key UI elements have labels and error messages
  * Navigation is simple; bookings can be completed in under 10 clicks

---

## 5. Acceptance Tests (for demo/marking)

1. **Make a booking (Staff)**

   * Sign in → Search for room → Click reserve → See success message → Booking appears in history

2. **Prevent double booking**

   * Two users attempt the same room/time → One succeeds, one sees a clear failure message

3. **Cancel and undo booking**

   * Staff cancels → Booking removed → Click “Undo” → Booking restored if slot is free

4. **Registrar maintenance and analytics**

   * Registrar marks room unavailable → Staff attempt fails
   * Registrar views chart of daily bookings

5. **Admin health and audit logs**

   * Admin checks system health page and audit log

---

## 6. Risks to Test

* Race conditions causing double bookings
* Slow response times under multiple users
* Incorrect permission handling (e.g., Staff accessing Admin features)
* Usability problems if booking takes too many steps
* Accessibility issues for error messages or navigation

---

## 7. Test Execution

* Each user story and quality scenario will be linked to a test case
* We will run functional tests on every major feature (sign-in, booking, cancellation, role actions)
* We will conduct manual walkthroughs for usability, accessibility, and fault recovery
* At the end of Cycle I, acceptance tests will be demonstrated live and documented in the User Manual

---

Would you like me to make this **more concise** for a markdown file in your repo (like `TEST_PLAN.md`), or keep this slightly detailed flow for your design submission?
