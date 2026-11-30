const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema({
  itemName: { type: String, required: true, trim: true },
  category: {
    type: String,
    required: true,
    enum: ["Electronics", "ID Cards", "Books", "Bags", "Clothing", "Accessories", "Keys", "Other"]
  },
  description: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  itemDate: { type: Date, required: true },
  listingType: { type: String, enum: ["lost", "found"], required: true },
  imageUrl: { type: String, default: "" },
  status: { type: String, enum: ["active", "claimed", "closed"], default: "active" },
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

itemSchema.index({ itemName: "text", description: "text", location: "text" });
module.exports = mongoose.model("Item", itemSchema);
