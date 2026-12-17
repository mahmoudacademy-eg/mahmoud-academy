const app = require('./src/app');

const port = process.env.PORT || 3000;
app.listen(port, function () {
  console.log('MAHMOUD ACADEMY running on http://localhost:' + port);
});
