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

  Utility-->Testability;
  Testability-->ResetBaseline;

  
  Responsiveness["(M) (L) An element or page must complete loading within 10 seconds"];
  
  Responsiveness2["(H) (M) User interactions must produce feedback from the UI within <1 second"];

  DataConfidentiality["(H) (M) Only authorized UVIC users via M365 can access"];

  SessionManagement["(M) (M) Sessions stored on server, not client-side JWTs"];

  Learnability["(H) (L) Staff can learn in under 15 minutes"];

  Efficiency["(H) (L)Bookings can be completed within 5 minutes"];

  DataIntegrity["(H) (H) No double bookings; accurate room and cancellations"];

  DataConsistency["(M) (M) Handles up to 30 users booking rooms concurrently"];

  Uptime["(H) (M) System available 99% of the time"];

  FaultTolerance["(M) (M) Recover from faults within 30 minutes"];

  Documentation["(M) (L) Well documented code and system"];

  NewFunctions["(M) (M) New features in 2 person-weeks without major refactor"];

  UserSupport["(H) (L) UI elements have labels and error messages"];
  
  ConsistentNavigation["(H) (L) Navigation consistent; complete booking in <10 clicks"];
  
  ResetBaseline["(H) (L) The system can be reset to a baseline before running each test"];



```