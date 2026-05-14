const Task = require("../models/Task");

const User = require("../models/User");

exports.addTask = async (req, res) => {

  try {

    if (!req.body.text) {

      return res.send({
        error: "Task text required"
      });
    }

     const task =
      new Task(req.body);

    await task.save();

    res.send(task);

  } catch (err) {

    console.log(err);
  }
};

exports.getTasks = async (req, res) => {

  try {

    const tasks =
      await Task.find({
        userId:
          req.params.userId
      });

    res.send(tasks);

  } catch (err) {

    console.log(err);
  }
};

exports.updateTask = async (req, res) => {

  try {

    const updatedTask =
      await Task.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true }
      );

     res.send(updatedTask);

  } catch (err) {

    console.log(err);
  }
};

exports.deleteTask = async (req, res) => {

  try {

    await Task.findByIdAndDelete(
      req.params.id
    );

    res.send({
      success: true
    });

  } catch (err) {

    console.log(err);
  }
};

exports.deleteAccount = async (req, res) => {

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
  }
};