let ioInstance = null;

module.exports = {
  init: (server) => {
    const { Server } = require('socket.io');
    ioInstance = new Server(server, {
      cors: {
        origin: '*', // Dev access
        methods: ['GET', 'POST', 'PUT', 'DELETE']
      }
    });

    ioInstance.on('connection', (socket) => {
      // Connect client
      socket.on('join', (data) => {
        if (data && data.username) {
          socket.join(data.username);
          console.log(`Socket client joined room: ${data.username}`);
        }
        if (data && data.role === 'admin') {
          socket.join('admins');
          console.log(`Socket admin joined room: admins`);
        }
      });

      socket.on('disconnect', () => {
        // Disconnected
      });
    });

    return ioInstance;
  },
  getIo: () => ioInstance
};
