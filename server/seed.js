// Fills the database with an admin, three students, 12 listings (with photos),
// and a few requests, reviews and notifications so every screen has something to show.
// Photos go to Cloudinary when it is configured, otherwise to server/uploads.
// WARNING: it first deletes every existing user, item, request, review, report and notification.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const User = require('./models/User');
const Item = require('./models/Item');
const Request = require('./models/Request');
const Review = require('./models/Review');
const Report = require('./models/Report');
const Notification = require('./models/Notification');
const recalcRating = require('./utils/rating');
const { storeImage, cloudEnabled } = require('./utils/imageStorage');

const HOUR = 60 * 60 * 1000;

const run = async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is missing. Copy .env.example to .env first.');
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([
    User.deleteMany(), Item.deleteMany(), Request.deleteMany(),
    Review.deleteMany(), Report.deleteMany(), Notification.deleteMany(),
  ]);

  await User.create({ name: 'ReUseHub Admin', email: 'admin@reusehub.com', password: 'Admin@123', role: 'admin' });
  const aarav = await User.create({ name: 'Aarav Mehta', email: 'aarav@reusehub.com', password: 'Student@123', phone: '9876543210', department: 'Computer Engineering' });
  const diya = await User.create({ name: 'Diya Shah', email: 'diya@reusehub.com', password: 'Student@123', phone: '9123456780', department: 'Information Technology' });
  const rohan = await User.create({ name: 'Rohan Iyer', email: 'rohan@reusehub.com', password: 'Student@123', phone: '9988776655', department: 'Mechanical Engineering' });

  const listings = [
    { owner: aarav, img: 'ds-c', title: 'Data Structures Using C', author: 'Reema Thareja', category: 'Books', condition: 'Good', listingType: 'donate', description: 'Semester 3 textbook with light highlighting in the first four chapters. Free to a junior who needs it.', pickupLocation: 'Library entrance' },
    { owner: aarav, img: 'math', title: 'Engineering Mathematics Vol. 1', author: 'B. S. Grewal', category: 'Books', condition: 'Fair', listingType: 'sell', price: 250, description: 'Covers the first-year syllabus. Cover is worn but all pages are intact.', pickupLocation: 'Main canteen' },
    { owner: diya, img: 'calculator', title: 'Scientific Calculator (fx-991 type)', category: 'Electronics', condition: 'Like New', listingType: 'sell', price: 600, description: 'Used for one semester. Works perfectly and comes with its cover.', pickupLocation: 'Block B lobby' },
    { owner: diya, img: 'os', title: 'Operating System Concepts', author: 'Silberschatz', category: 'Books', condition: 'Good', listingType: 'exchange', exchangeFor: 'Computer Networks textbook', description: 'Ninth edition with clean pages. Looking to swap for a Computer Networks textbook.', pickupLocation: 'Library entrance' },
    { owner: rohan, img: 'drafter', title: 'Drafter and Drawing Set', category: 'Stationery', condition: 'Good', listingType: 'donate', description: 'Mini drafter with set squares, a scale and a compass. Great for first-year Engineering Graphics.', pickupLocation: 'Mechanical workshop' },
    { owner: rohan, img: 'labcoat', title: 'White Lab Coat (size M)', category: 'Lab Equipment', condition: 'Like New', listingType: 'sell', price: 200, description: 'Washed and ironed, worn for only one practical session.', pickupLocation: 'Hostel A lobby' },
    { owner: aarav, img: 'lamp', title: 'Table Lamp with USB Charging', category: 'Hostel Essentials', condition: 'Good', listingType: 'exchange', exchangeFor: 'Extension board', description: 'Foldable LED lamp with three brightness levels. Would like an extension board in return.', pickupLocation: 'Hostel B lobby' },
    { owner: diya, img: 'badminton', title: 'Badminton Racquet Pair', category: 'Sports', condition: 'Fair', listingType: 'donate', description: 'Two racquets and a shuttle tube. One grip needs replacing.', pickupLocation: 'Sports ground' },
    { owner: rohan, img: 'table', title: 'Foldable Study Table', category: 'Furniture', condition: 'Good', listingType: 'sell', price: 700, description: 'Sturdy foldable table, ideal for a hostel room. Pickup only.', pickupLocation: 'Hostel A lobby' },
    { owner: diya, img: 'digital-lab', title: 'Digital Electronics Lab Manual', author: 'Department of ECE', category: 'Books', condition: 'New', listingType: 'donate', description: 'Never written in. Includes all experiments for the semester.', pickupLocation: 'Department office' },
    { owner: aarav, img: 'physics', title: 'Engineering Physics', author: 'Semester 1 syllabus', category: 'Books', condition: 'Good', listingType: 'both', price: 180, exchangeFor: 'Engineering Chemistry book', description: 'Clean copy with a few pencil notes. Happy to sell it, or swap for the Engineering Chemistry book.', pickupLocation: 'Library entrance' },
    { owner: rohan, img: 'arduino', title: 'Arduino Starter Kit', category: 'Electronics', condition: 'Good', listingType: 'both', price: 900, exchangeFor: 'Raspberry Pi accessories', description: 'Uno-style board, breadboard and jumper wires. Everything works. Sell for cash or swap for Raspberry Pi accessories.', pickupLocation: 'Student activity centre' },
  ];

  const items = [];
  for (let i = 0; i < listings.length; i++) {
    const { img, owner, ...data } = listings[i];
    const buffer = fs.readFileSync(path.join(__dirname, 'seed-images', `${img}.jpg`));
    const photo = await storeImage({ buffer, mimetype: 'image/jpeg' }, { publicId: `seed-${img}` });
    const item = new Item({
      ...data,
      owner: owner._id,
      image: photo.url,
      imagePublicId: photo.publicId,
      views: 12 + ((i * 17) % 60),
      createdAt: new Date(Date.now() - i * 5 * HOUR),
    });
    await item.save();
    items.push(item);
  }
  const byTitle = (t) => items.find((i) => i.title === t);

  // Two pending requests for Aarav so the inbox and navbar badge have content
  await Request.create({ item: byTitle('Engineering Mathematics Vol. 1')._id, requester: diya._id, owner: aarav._id, mode: 'buy', message: 'Hi Aarav, I can pay ₹250 in cash. Could we meet near the library?' });
  await Request.create({ item: byTitle('Data Structures Using C')._id, requester: rohan._id, owner: aarav._id, mode: 'receive', message: 'I am taking this course next semester and would really use it.' });

  // One finished handover (with reviews both ways)
  const manual = byTitle('Digital Electronics Lab Manual');
  manual.status = 'completed';
  await manual.save();
  const done = await Request.create({
    item: manual._id, requester: rohan._id, owner: diya._id, mode: 'receive', status: 'accepted',
    message: 'Please, I need it for next week\'s practical.',
    meetup: { place: 'Department office', dateTime: new Date(Date.now() - 48 * HOUR), note: 'Come after your 2 pm lecture.' },
    handoverDone: true, handoverAt: new Date(Date.now() - 47 * HOUR),
  });
  await Review.create({ request: done._id, reviewer: rohan._id, reviewee: diya._id, rating: 5, comment: 'Smooth handover and very helpful. Thanks Diya!' });
  await Review.create({ request: done._id, reviewer: diya._id, reviewee: rohan._id, rating: 5, comment: 'Reached on time and polite.' });
  await Promise.all([recalcRating(diya._id), recalcRating(rohan._id)]);

  await Notification.create([
    { user: aarav._id, type: 'request', message: 'Diya Shah sent a request to buy "Engineering Mathematics Vol. 1".', link: '/requests' },
    { user: aarav._id, type: 'request', message: 'Rohan Iyer sent a request for "Data Structures Using C".', link: '/requests' },
    { user: diya._id, type: 'review', message: 'Rohan Iyer rated you 5 out of 5.', link: '/profile' },
  ]);

  console.log(`Seeded successfully. Photos stored in ${cloudEnabled() ? 'Cloudinary' : 'server/uploads (local disk)'}.\n`);
  console.log('Admin    : admin@reusehub.com / Admin@123');
  console.log('Students : aarav@reusehub.com, diya@reusehub.com, rohan@reusehub.com / Student@123');
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('Seeding failed:', err.message);
  process.exit(1);
});
