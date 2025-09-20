```mermaid

%%{ init: { 'flowchart': { 'curve': 'linear' } } }%%
graph LR;

  Utility-->Performance;
  Performance-->Responsiveness;
  Performance-->Responsiveness2;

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

  Responsiveness["An element or page must complete loading within 10 seconds"];

  Responsiveness2["User interactions must produce feedback from the UI within <1 second"];

  MultiUserFunctionality["Resolve room booking conflicts within 10 seconds"];

  DataConfidentiality["Only authorized UVIC users via M365 can access"];

  SessionManagement["Sessions stored on server, not client-side JWTs"];

  Learnability["Staff can learn in under 15 minutes"];

  Efficiency["Bookings can be completed within 5 minutes"];

  DataIntegrity["No double bookings; accurate room and cancellations"];

  DataConsistency["Handles up to 30 users booking rooms cocurrently"];

  Uptime["System available 99% of the time"];

  FaultTolerance["Recover from faults within 30 minutes"];

  Documentation["Well documented code and system"];

  NewFunctions["New features in 2 person-weeks without major refactor"];

  UserSupport["UI elements have labels and error messages"];
  
  ConsistentNavigation["Navigation consistent; complete booking in <10 clicks"];
```