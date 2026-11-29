import app from './app.js';


const main = async () => {
  app.listen(5000, () => {
    console.log(`Example app listening on port ${5000}`);
  });
};

main();
