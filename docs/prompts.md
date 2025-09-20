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