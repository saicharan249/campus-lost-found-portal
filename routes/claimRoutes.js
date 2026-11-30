const express = require("express");
const Claim = require("../models/Claim");
const Item = require("../models/Item");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.post("/", protect, async (req, res, next) => {
  try {
    const { itemId, message } = req.body;
    if (!itemId || !message || message.trim().length < 5) {
      return res.status(400).json({ success: false, message: "Item ID and a claim message of at least 5 characters are required" });
    }
    const item = await Item.findById(itemId);
    if (!item || item.status !== "active") return res.status(404).json({ success: false, message: "Active item not found" });
    if (item.postedBy.toString() === req.user._id.toString()) return res.status(400).json({ success: false, message: "You cannot claim your own listing" });

    const claim = await Claim.create({ item: item._id, claimant: req.user._id, message });
    res.status(201).json({ success: true, claim });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "You have already submitted a claim for this item" });
    next(error);
  }
});

router.get("/mine", protect, async (req, res, next) => {
  try {
    const claims = await Claim.find({ claimant: req.user._id }).populate("item").sort({ createdAt: -1 });
    res.json({ success: true, claims });
  } catch (error) { next(error); }
});

router.get("/received", protect, async (req, res, next) => {
  try {
    const myItems = await Item.find({ postedBy: req.user._id }).select("_id");
    const claims = await Claim.find({ item: { $in: myItems.map(x => x._id) } })
      .populate("item").populate("claimant", "name email").sort({ createdAt: -1 });
    res.json({ success: true, claims });
  } catch (error) { next(error); }
});

router.patch("/:id/status", protect, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["approved", "rejected"].includes(status)) return res.status(400).json({ success: false, message: "Status must be approved or rejected" });
    const claim = await Claim.findById(req.params.id).populate("item");
    if (!claim) return res.status(404).json({ success: false, message: "Claim not found" });
    if (claim.item.postedBy.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Only the listing owner or admin can review this claim" });
    }
    claim.status = status;
    await claim.save();
    if (status === "approved") {
      await Item.findByIdAndUpdate(claim.item._id, { status: "claimed" });
      await Claim.updateMany({ item: claim.item._id, _id: { $ne: claim._id }, status: "pending" }, { status: "rejected" });
    }
    res.json({ success: true, claim });
  } catch (error) { next(error); }
});
// Admin: Delete a claim
router.delete("/:id", protect, async (req, res, next) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admin can delete claims"
      });
    }

    const claim = await Claim.findById(req.params.id);

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: "Claim not found"
      });
    }

    await claim.deleteOne();

    res.json({
      success: true,
      message: "Claim deleted successfully"
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
