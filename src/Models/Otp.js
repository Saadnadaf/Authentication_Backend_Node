import mongoose from "mongoose";

const otp_Schema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      required: [true, "User is required"],
    },
    otpHash: {
      type: String,
      required: [true, "otpHash is required"],
    }
  },
  { timestamps: true }
);


const otpSchema = mongoose.model("otpSchema",otp_Schema);

export default otpSchema;