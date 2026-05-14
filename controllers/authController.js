const bcrypt = require("bcrypt");

const User = require("../models/User");

exports.register = async (req, res) => {

  try {

    const email =
      req.body.email.toLowerCase();

    const password =
      req.body.password;

    const existing =
      await User.findOne({ email });

    if (existing) {
      return res.send({
        error: "User already exists"
      });
    }

    const hashed =
      await bcrypt.hash(password, 10);

    const user = new User({
      email,
      password: hashed
    });

    await user.save();

    res.send({
      success: true
    });

  } catch (err) {

    console.log(err);
  }
};

exports.login = async (req, res) => {

  try {

    const email =
      req.body.email.toLowerCase();

    const password =
      req.body.password;

    const user =
      await User.findOne({ email });

    if (!user) {

      return res.send({
        error: "User not found"
      });
    }

    const valid =
      await bcrypt.compare(
        password,
        user.password
      );

    if (!valid) {

      return res.send({
        error: "Wrong password"
      });
    }

    res.send({
      success: true,
      userId: user._id
    });

  } catch (err) {

    console.log(err);
  }
};