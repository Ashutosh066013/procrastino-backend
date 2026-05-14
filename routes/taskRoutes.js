const express = require("express");

const router = express.Router();

const {
  addTask,
  getTasks,
  updateTask,
  deleteTask,
  deleteAccount
} = require(
  "../controllers/taskController"
);

router.post(
  "/tasks",
  addTask
);

router.get(
  "/tasks/:userId",
  getTasks
);

router.put(
  "/tasks/:id",
  updateTask
);

router.delete(
  "/tasks/:id",
  deleteTask
);

router.delete(
  "/delete-account/:userId",
  deleteAccount
);

module.exports = router;