// Singleton Socket.IO holder to avoid circular requires with server.js
let ioInstance = null;

module.exports = {
  setIO: (io) => {
    ioInstance = io;
  },
  getIO: () => ioInstance,
};
