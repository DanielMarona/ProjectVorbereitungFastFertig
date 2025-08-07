import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import * as nodemailer from "nodemailer";
import * as crypto from "crypto";


admin.initializeApp();
const db = admin.firestore();

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "daniel.marona@gmail.com",
    pass: "whvt rvll alul kgox",

  },
});

export const sendEditLink = functions.https.onCall(async (data: any, context) => {
  console.log("DATA TYPE:", typeof data);
  console.log("FULL DATA:", JSON.stringify(data));
  console.log("participantId:", data.participantId);
  console.log("email:", data.email);

const { participantId, email } = data.data;

  if (!participantId || !email) {
    console.error("Missing params:", {participantId, email});
    throw new functions.https.HttpsError("invalid-argument", "Missing params");
  }

  const participantRef = db.collection("participants").doc(participantId);
  const participantDoc = await participantRef.get();

  if (!participantDoc.exists) {
    throw new functions.https.HttpsError("not-found", "Participant not found");
  }

  const token = crypto.randomBytes(32).toString("hex");

  await participantRef.update({
    editToken: token,
    tokenCreatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  const editLink = `http://localhost:4200/edit-booking/${token}`;

  await transporter.sendMail({
    from: "\"Training Project\" <daniel.marona@gmail.com>",
    to: email,
    subject: "Thanks for your Booking!",
    html: `
      <p>Hello, you succesfully booked training for 2222222222"</p>
    
      <p> Press the link below to Edit your reservation:</p>
      <a  href="${editLink}" target="_blank">${editLink}</a>
      <p> This link will be avaiable till 48hours before start of the training
      (so your possibility to change your booking).</p>
    `,
  });

  return {success: true};
});
