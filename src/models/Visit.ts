import mongoose, { Schema, models, model } from "mongoose";
const VisitSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  hospital: { type: String, required: true },
  visitDate: { type: Date, required: true, default: Date.now },
  reason: { type: String, default: "" },
  diagnosis: { type: String, default: "" },
  medicines: [{ name: String, dose: String, status: { type: String, enum: ["active", "stopped"], default: "active" } }],
  allergies: [{ type: String }],
  tests: [{ name: String, date: Date, result: String }],
  notes: { type: String, default: "" },
  followUpDate: { type: Date, default: null },
  followUpNote: { type: String, default: "", maxlength: 500 },
  followUpStatus: { type: String, enum: ["planned", "completed"], default: "planned" }
}, { timestamps: true });
VisitSchema.index({ userId: 1, visitDate: -1 });
export default models.Visit || model("Visit", VisitSchema);

//this is for test branch
