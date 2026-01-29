const webpush = require("web-push");

// Generate VAPID keys
const vapidKeys = webpush.generateVAPIDKeys();

console.log("\n========================================");
console.log("VAPID Keys Generated Successfully!");
console.log("========================================\n");

console.log("Add these to your .env file:\n");
console.log(`VAPID_PUBLIC_KEY=${vapidKeys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${vapidKeys.privateKey}`);
console.log(`VAPID_SUBJECT=mailto:admin@kfueit.edu.pk`);

console.log("\n========================================\n");
console.log("⚠️  Keep the PRIVATE key secret!");
console.log("✅ The PUBLIC key will be sent to clients\n");
