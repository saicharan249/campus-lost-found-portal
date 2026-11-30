const express = require("express");
const Item = require("../models/Item");
const Claim = require("../models/Claim");
const { protect, adminOnly } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const { search, category, location, type, sort = "newest", status = "active" } = req.query;
    const filter = {};
    if (status !== "all") filter.status = status;
    if (category) filter.category = category;
    if (location) filter.location = { $regex: location, $options: "i" };
    if (type && ["lost", "found"].includes(type)) filter.listingType = type;
    if (search) filter.$or = [
      { itemName: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
      { location: { $regex: search, $options: "i" } }
    ];
    const sortOption = sort === "oldest" ? { itemDate: 1 } : { itemDate: -1 };
    const items = await Item.find(filter).populate("postedBy", "name").sort(sortOption).limit(100);
    res.json({ success: true, count: items.length, items });
  } catch (error) { next(error); }
});

router.get("/mine", protect, async (req, res, next) => {
  try {
    const items = await Item.find({ postedBy: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, items });
  } catch (error) { next(error); }
});

router.get("/:id", async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id).populate("postedBy", "name email");
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    res.json({ success: true, item });
  } catch (error) { next(error); }
});

router.post("/", protect, upload.single("image"), async (req, res, next) => {
  try {
    const { itemName, category, description, location, itemDate, listingType } = req.body;
    if (!itemName || !category || !description || !location || !itemDate || !listingType) {
      return res.status(400).json({ success: false, message: "All item fields except image are required" });
    }
    if (!["lost", "found"].includes(listingType)) return res.status(400).json({ success: false, message: "Listing type must be lost or found" });
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : "";
    const item = await Item.create({ itemName, category, description, location, itemDate, listingType, imageUrl, postedBy: req.user._id });
    res.status(201).json({ success: true, item });
  } catch (error) { next(error); }
});

router.put("/:id", protect, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    if (item.postedBy.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "You can only edit your own listing" });
    }
    const allowed = ["itemName", "category", "description", "location", "itemDate", "listingType", "status"];
    allowed.forEach((key) => { if (req.body[key] !== undefined) item[key] = req.body[key]; });
    await item.save();
    res.json({ success: true, item });
  } catch (error) { next(error); }
});

router.delete("/:id", protect, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    if (item.postedBy.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "You can only delete your own listing" });
    }
    await Claim.deleteMany({ item: item._id });
    await item.deleteOne();
    res.json({ success: true, message: "Listing deleted" });
  } catch (error) { next(error); }
});

router.patch("/:id/status", protect, adminOnly, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["active", "claimed", "closed"].includes(status)) return res.status(400).json({ success: false, message: "Invalid item status" });
    const item = await Item.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    res.json({ success: true, item });
  } catch (error) { next(error); }
});

module.exports = router;
