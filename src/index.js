const path = require('path');
const { publicDir } = require('./helper/path');
const app = require('express')();
const server = require('http').Server(app);
const { Server } = require('socket.io');
// allowEIO3 keeps apps that still load the 2.x socket.io client working.
// cors origin true keeps the old behaviour: socket.io 2 accepted any origin.
const io = new Server(server, {
  allowEIO3: true,
  cors: { origin: true, credentials: true },
});
const smc = require('./smc');

const PORT = process.env.SMC_AGENT_PORT || 9898;

if (app.env !== 'production') {
  app.get('/', (req, res) => {
    res.sendFile(path.join(publicDir, 'example.html'));
  });
}

io.on('connection', (socket) => {
  console.log(`New connection from ${socket.id}`);

  socket.on('set-query', (data = {}) => {
    const { query = undefined } = data;
    console.log(`set-query: ${query}`);
    smc.setQuery(query);
  });

  socket.on('set-all-query', (data = {}) => {
    smc.setAllQuery();
  });

  socket.on('disconnect', () => {
    console.log('client disconnected');
  });
});

server.listen(PORT, () => {
  console.log(`listening on *:${PORT}`);
  // connect to smart card reader after server started.
  // delay because if restart by pm2, need to wait connection from client to set query
  setTimeout(async () => {
    smc.init(io);
  }, 1500);
});
