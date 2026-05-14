const mongoose = require("mongoose");

const TaskSchema = new mongoose.Schema({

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

module.exports = mongoose.model(
  "Task",
  TaskSchema
);