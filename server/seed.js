// Fills the database with an admin, a few students and sample listings.
// WARNING: it first deletes every existing user, item and request.
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Item = require('./models/Item');
const Request = require('./models/Request');

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany(), Item.deleteMany(), Request.deleteMany()]);

  const admin = await User.create({
    name: 'ReUseHub Admin', email: 'admin@reusehub.com', password: 'Admin@123', role: 'admin',
  });
  const [aarav, diya, rohan] = await Promise.all([
    User.create({ name: 'Aarav Mehta', email: 'aarav@reusehub.com', password: 'Student@123', phone: '9876543210', department: 'Computer Engineering' }),
    User.create({ name: 'Diya Shah', email: 'diya@reusehub.com', password: 'Student@123', phone: '9123456780', department: 'Information Technology' }),
    User.create({ name: 'Rohan Iyer', email: 'rohan@reusehub.com', password: 'Student@123', phone: '9988776655', department: 'Mechanical Engineering' }),
  ]);

  const items = [
    { owner: aarav._id, title: 'Data Structures Using C', author: 'Reema Thareja', category: 'Books', condition: 'Good', listingType: 'donate', description: 'Semester 3 textbook with light highlighting in the first four chapters. Free to a junior who needs it.', pickupLocation: 'Library entrance' },
    { owner: aarav._id, title: 'Engineering Mathematics Vol. 1', author: 'B. S. Grewal', category: 'Books', condition: 'Fair', listingType: 'sell', price: 250, description: 'Covers the first-year syllabus. Cover is worn but all pages are intact.', pickupLocation: 'Canteen' },
    { owner: diya._id, title: 'Casio fx-991ES Plus Calculator', category: 'Electronics', condition: 'Like New', listingType: 'sell', price: 600, description: 'Used for one semester. Works perfectly, comes with the original cover.', pickupLocation: 'Block B lobby' },
    { owner: diya._id, title: 'Operating System Concepts', author: 'Silberschatz', category: 'Books', condition: 'Good', listingType: 'exchange', exchangeFor: 'Computer Networks book', description: 'Ninth edition, clean pages. Looking to swap for a Computer Networks textbook.', pickupLocation: 'Library entrance' },
    { owner: rohan._id, title: 'Drafter and Drawing Set', category: 'Stationery', condition: 'Good', listingType: 'donate', description: 'Mini drafter with set squares and compass. Great for first-year Engineering Graphics.', pickupLocation: 'Mechanical workshop' },
    { owner: rohan._id, title: 'White Lab Coat (size M)', category: 'Lab Equipment', condition: 'Like New', listingType: 'sell', price: 200, description: 'Washed and ironed, worn only for one practical session.', pickupLocation: 'Hostel A' },
    { owner: aarav._id, title: 'Table Lamp with USB Charging', category: 'Hostel Essentials', condition: 'Good', listingType: 'exchange', exchangeFor: 'Extension board', description: 'Foldable LED lamp, three brightness levels. Would like an extension board in return.', pickupLocation: 'Hostel B' },
    { owner: diya._id, title: 'Badminton Racquet Pair', category: 'Sports', condition: 'Fair', listingType: 'donate', description: 'Two racquets and a shuttle tube. One grip needs replacing.', pickupLocation: 'Sports room' },
    { owner: rohan._id, title: 'Foldable Study Table', category: 'Furniture', condition: 'Good', listingType: 'sell', price: 700, description: 'Sturdy foldable table, ideal for a hostel room. Pickup only.', pickupLocation: 'Hostel A' },
    { owner: diya._id, title: 'Digital Electronics Lab Manual', author: 'Department of ECE', category: 'Books', condition: 'New', listingType: 'donate', description: 'Never written in. Includes all experiments for the semester.', pickupLocation: 'Block C' },
  ];
  for (const data of items) await new Item(data).save();

  console.log('Seeded successfully.\n');
  console.log('Admin    : admin@reusehub.com / Admin@123');
  console.log('Students : aarav@reusehub.com, diya@reusehub.com, rohan@reusehub.com / Student@123');
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('Seeding failed:', err.message);
  process.exit(1);
});
