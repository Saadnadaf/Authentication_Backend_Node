import userModel from "../Models/Users.js";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import config from "../config/config.js";
import sessionModel from "../Models/Sessions.js";
import { sendEmail } from "../Services/Email.js";
import { generateOTP, getOtp } from "../Utils/Utils.js";
import otpSchema from "../Models/Otp.js";

export async function register(req, res) {
  const { username, email, password } = req.body;

  const isAlreadyAuthorized = await userModel.findOne({
    $or: [{ username }, { email }],
  });

  if (isAlreadyAuthorized) {
    return res.status(409).json({
      message: "Username or email already exists",
    });
  }

  const hashedPassword = crypto
    .createHash("sha256")
    .update(password)
    .digest("hex");

  const user = await userModel.create({
    username,
    email,
    password: hashedPassword,
  });

  const otp = generateOTP();
  const html = getOtp(otp);
  const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
  await otpSchema.create({
    email,
    user: user._id,
    otpHash,
  });

  await sendEmail(email, "OTP verification", `Your OTP code is : ${otp}`, html);

  res.status(201).json({
    message: "User registered successfully",
    user: {
      username: user.username,
      email: user.email,
    },
  });
  // const refreshToken = jwt.sign(
  //   {
  //     _id: user._id,
  //   },
  //   config.JWT_SECRET_KEY,
  //   { expiresIn: "7d" }
  // );

  // const refreshTokenHash = crypto
  //   .createHash("sha256")
  //   .update(refreshToken)
  //   .digest("hex");

  // const session = await sessionModel.create({
  //   user: user._id,
  //   refreshTokenHash,
  //   ip: req.ip,
  //   userAgent: req.headers["user-agent"],
  // });

  // const accessToken = jwt.sign(
  //   {
  //     _id: user._id,
  //     sessionId: session._id,
  //   },
  //   config.JWT_SECRET_KEY,
  //   { expiresIn: "15m" }
  // );

  // res.cookie("refreshToken", refreshToken, {
  //   httpOnly: true,
  //   secure: true,
  //   sameSite: "strict",
  //   maxAge: 7 * 24 * 60 * 60 * 1000, //7days
  // });
}

export async function login(req, res) {
  const { email, password } = req.body;

  const user = await userModel.findOne({ email });

  if (!user) {
    return res.status(401).json({
      message: "Invalid email or password",
    });
  }

  if (!user.verified) {
    return res.status(401).json({
      message: "Email not verified",
    });
  }
  const hashedPassword = crypto
    .createHash("sha256")
    .update(password)
    .digest("hex");

  const validPassword = hashedPassword === user.password;

  if (!validPassword) {
    return res.status(401).json({
      message: "Invalid password",
    });
  }

  const refreshToken = jwt.sign(
    {
      id: user._id,
    },
    config.JWT_SECRET_KEY,
    { expiresIn: "7d" },
  );

  const refreshTokenHash = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  const session = await sessionModel.create({
    user: user._id,
    refreshTokenHash,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
  });

  const accessToken = jwt.sign(
    {
      id: user._id,
      sessionId: session._id,
    },
    config.JWT_SECRET_KEY,
    { expiresIn: "15m" },
  );

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.status(200).json({
    message: "LoggedIn successfully",
    user: {
      username: user.username,
      email: user.email,
    },
    // accessToken,
  });
}

export async function getMe(req, res) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
    return res.status(401).json({
      message: "Token is required",
    });
  }

  const decoded = jwt.verify(token, config.JWT_SECRET_KEY);

  const user = await userModel.findById(decoded.id);

  res.status(201).json({
    message: "User fetched successfully",
    user: { username: user.username, email: user.email },
  });
}

export async function refreshToken(req, res) {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({
      message: "Refresh token not found",
    });
  }

  const decoded = jwt.verify(refreshToken, config.JWT_SECRET_KEY);

  const refreshTokenHash = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  const session = await sessionModel.findOne({
    refreshTokenHash,
    revoked: false,
  });

  if (!session) {
    return res.status(400).json({
      message: "Invalid refresh token ",
    });
  }
  const accessToken = jwt.sign(
    {
      id: decoded.id,
    },
    config.JWT_SECRET_KEY,
    { expiresIn: "15m" },
  );
  const newRefreshToken = jwt.sign(
    {
      id: decoded.id,
    },
    config.JWT_SECRET_KEY,
    { expiresIn: "7d" },
  );

  const newRefreshTokenHash = crypto
    .createHash("sha256")
    .update(newRefreshToken)
    .digest("hex");

  session.refreshTokenHash = newRefreshTokenHash;
  await session.save();

  res.cookie("refreshToken", newRefreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000, //7days
  });

  res.status(201).json({
    message: "Access token refreshed",
    accessToken,
  });
}

export async function logout(req, res) {
  const refreshtoken = req.cookies.refreshToken;

  if (!refreshtoken) {
    return res.status(400).json({
      message: "Refresh token not found",
    });
  }

  const refreshTokenHash = crypto
    .createHash("sha256")
    .update(refreshtoken)
    .digest("hex");

  const session = await sessionModel.findOne({
    refreshTokenHash,
    revoked: false,
  });

  if (!session) {
    return res.status(400).json({
      message: "Invalid refresh token ",
    });
  }

  session.revoked = true;

  await session.save();

  res.clearCookie("refreshToken");

  res.status(200).json({
    message: "Logged out successfully",
  });
}

export async function logoutAll(req, res) {
  const refreshtoken = req.cookies.refreshToken;

  if (!refreshtoken) {
    return res.status(400).json({
      message: "Refresh token not found",
    });
  }

  const decoded = jwt.verify(refreshtoken, config.JWT_SECRET_KEY);

  await session.updateMany(
    {
      user: decoded.id,
      revoked: false,
    },
    { revoked: true },
  );

  res.clearCookie("refreshtoken");

  res.status(200).json({
    message: "Logged out from all devices successfull",
  });
}

export async function verifyEmail(req, res) {
  // const {otp,html} = req.body;
  const { otp, email } = req.body;

  const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

  const otpDoc = await otpSchema.findOne({
    email,
    otpHash,
  });

  if (!otpDoc) {
    return res.status(400).json({
      message: "Invalid OTP",
    });
  }

  const user = await userModel.findByIdAndUpdate(
    otpDoc.user,
    {
      verified: true,
    },
    { new: true },
  );

  await otpSchema.deleteMany({
    user: otpDoc.user,
  });

  return res.status(200).json({
    message: "Email verified successfully",
    user: {
      username: user.username,
      email: user.email,
      verified: user.verified,
    },
  });
}
