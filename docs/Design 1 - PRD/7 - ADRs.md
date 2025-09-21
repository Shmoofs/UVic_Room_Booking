# ADR 1: Monolithic Architecture with Docker

## Context
This project will be used in a university setting with a need for a centerally hosted and maintained development enviornment. It will be a web application. After the project is built, it may be handed off to the University Systems team for maintainence. The architecture should be easy to set up, easy, and maintain by a local IT team. We are constrained to using Docker to integrate with the current university systems. Additionally, this project is not meant to be a generic, multi-insititution solution. For now especially, it is simply aimed at the University of Victoria. We are constrained to using Docker to better integerate with university systems. We want to be able to bundle the backend, frontend, and databases in one package that is as fritionless as possible to host. 


## Decision 
We will adopt a monolithic Docker-based architecture for the project with the aim for the enviornment to be hosted on local University servers. The proejct should ideally be runnable with a single docker compose command. The emphasis is ease of setup and workflow for the development team. 

## Status
(Accepted/TBD?)

## Consequences
### Positive

### Negative


# ADR 2: Authentication via Auth.js for UVic Microsoft 365 Accounts

## Context
The project requires a robust authentication system that only allows certain University members (Staff, Faculty members, Admins, etc) log in and use the service. The University has widely adopted M365 authentication for various kinds of authentication (tim: this needs improving). WTherefore, we aim to find a way to use that authentication gateway as it aoff-loads the bulk of the verification work onto a trusted thrid-paty.

## Decision 
We will use Auth.js as it integrates well with NestJs and supports M365 authentication out of the box. 

## Status
(Accepted/TBD?)

## Consequences
### Positive

### Negative


# ADR 3: React with TypeScript for UI

## Context
This will be a web application which means we need to decide on a frontend framework and there are a lot of options. We want to have something that has strong accessibility features, a lot of templates avaliale to build off for quick set up, and well documented. We also aim to have a good experience of the web application on mobile. We want elements to be responsive, fast, and simple while remaining seek. Additionally, we want to have a robust developer experience so we need something that would integrate well with our NestJS Typescript backend. 

## Decision 
We will implement the UI using React in Typescript. It has been a very popular framework for several years now which lends itself to a plethora of resources and documentation. Additionally, it works very well on both mobile and desktop. It's generally fast and responsive. We are choosing to develop using React in Typescrit to create congrency in the development experince between the backend and frontend side of the application. This is especially important as the development team is small and will likely have to wear many hats and switch between working on the frontend and the backend. 

## Status
(Accepted/TBD?)

## Consequences
### Positive

### Negative