const express = require("express");
const Item = require("../models/Item");
const Claim = require("../models/Claim");
const User = require("../models/User");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();
router.use(protect, adminOnly);

router.get("/stats", async (req, res, next) => {
  try {
    const [users, items, lost, found, pendingClaims, approvedClaims] = await Promise.all([
      User.countDocuments(), Item.countDocuments(), Item.countDocuments({ listingType: "lost" }),
      Item.countDocuments({ listingType: "found" }), Claim.countDocuments({ status: "pending" }),
      Claim.countDocuments({ status: "approved" })
    ]);
    res.json({ success: true, stats: { users, items, lost, found, pendingClaims, approvedClaims } });
  } catch (error) { next(error); }
});

router.get("/items", async (req, res, next) => {
  try {
    const items = await Item.find().populate("postedBy", "name email").sort({ createdAt: -1 });
    res.json({ success: true, items });
  } catch (error) { next(error); }
});

router.get("/claims", async (req, res, next) => {
  try {
    const claims = await Claim.find().populate("item").populate("claimant", "name email").sort({ createdAt: -1 });
    res.json({ success: true, claims });
  } catch (error) { next(error); }
});

router.delete("/items/:id", async (req, res, next) => {
  try {
    await Claim.deleteMany({ item: req.params.id });
    const item = await Item.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    res.json({ success: true, message: "Item removed by administrator" });
  } catch (error) { next(error); }
});

module.exports = router;
