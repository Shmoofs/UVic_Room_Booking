# Functional Requirements

1. All valid users should be able to log in using their university account. [See gitlab issue #25 ](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/25)
2. There must be three user types: [See gitlab issue #27 ](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/27)
    - Staff
    - Registrar
    - Admin
3. By default, all non-admin users would get a generic account. An admin can promote a specific user to an admin or registrar account. [See gitlab issue #28 ](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/28)
4. Rooms, open hours and capacity of each room should be added to the system by registrar staff members. [See gitlab issue #29 ](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/29)
5. When booking a room, a user should enter an estimate of the number of people they think will be there. This number will be sent to registrar staff to make sure room capacities are maximized. [See gitlab issue #30 ](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/30) 
6. Registrar staff should be able to look at user’s analytics for room bookings and cancellations. [See gitlab issue #31 ](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/31)
7. A staff user should be able to cancel a room booking anytime before the booking is up. The user should supply a reason in a textbox. [See gitlab issue #32 ](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/32)
8. A staff user should be able to search for a room using desired filters (building, room, date, time etc.). [See gitlab issue #33 ](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/33)
9. A staff user should be able to view their booking history and apply desired filters (building, room, date, time etc.). [See gitlab issue #34 ](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/34)
10. Any logged in user must must be able to view their past and future bookings. [See gitlab issue #35 ](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/35)
11. Admin must be able to see key operation logs of bookings created, when the booking was created, and who created the booking, keeping an overall audit log of each user. [See gitlab issue #36 ](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/36)
12. Registrar staff should be able to edit room and booking information. [See gitlab issue #37 ](https://gitlab.csc.uvic.ca/courses/2025091/SENG350_COSI/teams/group_4_proj/-/issues/37)

## OPTIONAL
- A user should be able to mark a booking as “Done” anytime during the booked time to account for early finishes. 
- A user should check in to the room within 15 minutes of the booking otherwise the booking would get automatically cancelled. 
- A user should be able to waitlist a room, in the scenario it gets cancelled, they would be able to claim the spot.
