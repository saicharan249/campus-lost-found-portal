require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const Item = require("./models/Item");

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@campus.edu").toLowerCase();
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: process.env.ADMIN_NAME || "Portal Administrator",
      email: adminEmail,
      password: await bcrypt.hash(process.env.ADMIN_PASSWORD || "Admin@12345", 12),
      role: "admin"
    });
  }

  let demoUser = await User.findOne({ email: "student@campus.edu" });
  if (!demoUser) {
    demoUser = await User.create({
      name: "Demo Student",
      email: "student@campus.edu",
      password: await bcrypt.hash("Student@123", 12),
      role: "user"
    });
  }

  if (await Item.countDocuments() === 0) {
    const today = new Date();
    const samples = [
      ["Black Wallet", "Accessories", "Black leather wallet with student bus card inside.", "Central Library", -1, "lost"],
      ["Blue Water Bottle", "Other", "Blue steel bottle with a small sticker.", "Cafeteria", -2, "found"],
      ["Scientific Calculator", "Electronics", "Casio scientific calculator, black colour.", "Block A - Room 204", -3, "lost"],
      ["Student ID Card", "ID Cards", "ID card found near the main entrance.", "Main Gate", -1, "found"],
      ["Laptop Charger", "Electronics", "65W laptop charger, Dell compatible.", "Computer Lab 2", -4, "lost"],
      ["Grey Backpack", "Bags", "Grey backpack containing notebooks.", "Sports Complex", -2, "found"],
      ["Engineering Mathematics Book", "Books", "Mathematics textbook with handwritten name inside.", "Academic Block", -5, "lost"],
      ["Silver Keychain", "Keys", "Two keys attached to a silver keychain.", "Parking Area", -1, "found"],
      ["Earbuds Case", "Electronics", "White wireless earbuds charging case.", "Auditorium", -3, "lost"],
      ["Blue ID Lanyard", "Accessories", "Blue university lanyard with no card attached.", "Food Court", -2, "found"]
    ].map((x, i) => ({
      itemName: x[0], category: x[1], description: x[2], location: x[3],
      itemDate: new Date(today.getTime() + x[4] * 86400000),
      listingType: x[5], postedBy: i % 2 === 0 ? demoUser._id : admin._id
    }));
    await Item.insertMany(samples);
  }
  console.log("Seed complete. Admin:", adminEmail, "| Demo user: student@campus.edu");
  await mongoose.disconnect();
}
seed().catch(async err => { console.error(err); await mongoose.disconnect(); process.exit(1); });
