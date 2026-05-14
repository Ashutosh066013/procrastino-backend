const express =
  require("express");

const mongoose =
  require("mongoose");

const cors =
  require("cors");

const bcrypt =
  require("bcrypt");

const User =
  require("./models/User");

const app = express();

app.use(express.json());

app.use(cors());

mongoose.connect(
  "mongodb://ay066013_db_user:hero1234@ac-qnbm1gi-shard-00-00.wi7x8rg.mongodb.net:27017,ac-qnbm1gi-shard-00-01.wi7x8rg.mongodb.net:27017,ac-qnbm1gi-shard-00-02.wi7x8rg.mongodb.net:27017/procrastinationDB?ssl=true&replicaSet=atlas-jd7agf-shard-0&authSource=admin&retryWrites=true&w=majority&appName=procastinationDB"
)
.then(() => {

  console.log(
    "MongoDB Connected"
  );

})
.catch(err => {

  console.log(err);
});

// 📦 Task Schema
const TaskSchema =
  new mongoose.Schema({

    userId: String,

    text: String,

    startTime: String,

    endTime: String,

    date: String,

    completed: {
      type: Boolean,
      default: false
    },

    missed: {
      type: Boolean,
      default: false
    },

    notified: {
      type: Boolean,
      default: false
    },

    isRecurring: {
      type: Boolean,
      default: true
    }
  });

const Task =
  mongoose.model(
    "Task",
    TaskSchema
  );

// ✅ TEST ROUTE
app.get("/", (req, res) => {

  res.send(
    "Backend Running"
  );
});

// ✅ REGISTER
app.post(
  "/register",

  async (req, res) => {

    try {

      const email =
        req.body.email
          .toLowerCase();

      const password =
        req.body.password;

      const existing =
        await User.findOne({
          email
        });

      if (existing) {

        return res.send({
          error:
            "User already exists"
        });
      }

      const hashed =
        await bcrypt.hash(
          password,
          10
        );

      const user =
        new User({

          email,

          password: hashed
        });

      await user.save();

      res.send({
        success: true
      });

    } catch (err) {

      console.log(err);

      res.send({
        error:
          "Register failed"
      });
    }
  }
);

// ✅ LOGIN
app.post(
  "/login",

  async (req, res) => {

    try {

      const email =
        req.body.email
          .toLowerCase();

      const password =
        req.body.password;

      const user =
        await User.findOne({
          email
        });

      if (!user) {

        return res.send({
          error:
            "User not found"
        });
      }

      const valid =
        await bcrypt.compare(
          password,
          user.password
        );

      if (!valid) {

        return res.send({
          error:
            "Wrong password"
        });
      }

      res.send({

        success: true,

        userId: user._id
      });

    } catch (err) {

      console.log(err);

      res.send({
        error:
          "Login failed"
      });
    }
  }
);

// ➕ ADD TASK
app.post(
  "/tasks",

  async (req, res) => {

    try {

      if (!req.body.text) {

        return res.send({
          error:
            "Task text required"
        });
      }

      const task =
        new Task(req.body);

      await task.save();

      res.send(task);

    } catch (err) {

      console.log(err);

      res.send({
        error:
          "Cannot add task"
      });
    }
  }
);

// 📥 GET TASKS
app.get(
  "/tasks/:userId",

  async (req, res) => {

    try {

      const tasks =
        await Task.find({

          userId:
            req.params.userId
        });

      res.send(tasks);

    } catch (err) {

      console.log(err);

      res.send({
        error:
          "Cannot load tasks"
      });
    }
  }
);

// ✏ UPDATE TASK
app.put(
  "/tasks/:id",

  async (req, res) => {

    try {

      const updatedTask =
        await Task.findByIdAndUpdate(

          req.params.id,

          req.body,

          { returnDocument: "after" }
        );

      res.send(updatedTask);

    } catch (err) {

      console.log(err);

      res.send({
        error:
          "Cannot update task"
      });
    }
  }
);

// 🗑 DELETE TASK
app.delete(
  "/tasks/:id",

  async (req, res) => {

    try {

      await Task.findByIdAndDelete(
        req.params.id
      );

      res.send({
        success: true
      });

    } catch (err) {

      console.log(err);

      res.send({
        error:
          "Cannot delete task"
      });
    }
  }
);

// ❌ DELETE ACCOUNT
app.delete(
  "/delete-account/:userId",

  async (req, res) => {

    try {

      const userId =
        req.params.userId;

      await User.findByIdAndDelete(
        userId
      );

      await Task.deleteMany({
        userId
      });

      res.send({
        success: true
      });

    } catch (err) {

      console.log(err);

      res.send({
        error:
          "Cannot delete account"
      });
    }
  }
);

// 🚀 START SERVER
app.listen(
  5000,
  "0.0.0.0",
  () => {

    console.log(
      "Server running on port 5000"
    );
  }
);