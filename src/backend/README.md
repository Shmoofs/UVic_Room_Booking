# To build and run the backend locally:

1. ``npm i``
2. ``npm run start``
Go to ``http://localhost:3000/`` on your browser, it should show "Hello World!"

# To build and run backend using docker:
1. ``sudo docker build -t "backend" .``
2. ``sudo docker run -p 3000:3000 "backend"``
Go to ``http://localhost:3000/`` on your browser, it should show "Hello World!