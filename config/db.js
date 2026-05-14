const mongoose = require("mongoose");

async function connectDB() {

  try {

    await mongoose.connect(
      "mongodb://ay066013_db_user:hero1234@ac-qnbm1gi-shard-00-00.wi7x8rg.mongodb.net:27017,ac-qnbm1gi-shard-00-01.wi7x8rg.mongodb.net:27017,ac-qnbm1gi-shard-00-02.wi7x8rg.mongodb.net:27017/procrastinationDB?ssl=true&replicaSet=atlas-jd7agf-shard-0&authSource=admin&retryWrites=true&w=majority&appName=procastinationDB"
    );

    console.log("MongoDB Connected");

  } catch (err) {

    console.log(err);
  }
}

module.exports = connectDB;