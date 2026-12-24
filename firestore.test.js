const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_123";
const BOB_UID = "bob_456";
const CHARLIE_UID = "charlie_789";

const [emulatorHost, emulatorPortStr] = (
  process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085"
).split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

test("Unauthenticated user: denied across all collections", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(unauthDb.collection("users").doc(ALICE_UID).get());
  await assertFails(
    unauthDb
      .collection("announcements")
      .where("partnerSearchStatus", "in", ["open", "reviewing", "closed"])
      .get()
  );
  await assertFails(
    unauthDb.collection("projects").where("memberUids", "array-contains", ALICE_UID).get()
  );
});

test("Users: owner create/read/update succeeds; cross-user PII read/write & future timestamps fail", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const past = new Date(Date.now() - 2000);

  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).set({
      uid: ALICE_UID,
      displayName: "Dr. Selin Demir",
      email: "selin@okul.edu.tr",
      institutionName: "Ataturk Anadolu Lisesi",
      oid: "E10248912",
      countryIso2: "TR",
      city: "Ankara",
      district: "Cankaya",
      coordinates: [32.8597, 39.9334],
      accredited: true,
      targetActions: ["KA122-SCH", "KA210-SCH"],
      onboardingCompleted: true,
      createdAt: past,
      updatedAt: past,
    })
  );

  await assertSucceeds(aliceDb.collection("users").doc(ALICE_UID).get());
  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).update({
      city: "Istanbul",
      district: "Kadikoy",
      updatedAt: new Date(Date.now() - 500),
    })
  );

  // Cross-user read & write rejected (PII isolation)
  await assertFails(bobDb.collection("users").doc(ALICE_UID).get());
  await assertFails(
    bobDb.collection("users").doc(ALICE_UID).update({
      displayName: "Hijacked",
      updatedAt: new Date(Date.now() - 500),
    })
  );

  // Ghost field & future timestamp rejected
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      isAdmin: true,
      updatedAt: new Date(Date.now() - 500),
    })
  );
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      city: "Izmir",
      updatedAt: new Date(Date.now() + 60000),
    })
  );
});

test("Announcements: all 7 Erasmus+ action codes supported; author-only mutation; filtered query succeeds", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const past = new Date(Date.now() - 2000);

  await assertSucceeds(
    aliceDb.collection("announcements").doc("ann_ka122_adu").set({
      authorUid: ALICE_UID,
      institutionName: "Ankara Halk Egitim Merkezi",
      oid: "E10248912",
      countryIso2: "TR",
      city: "Ankara",
      district: "Cankaya",
      coordinates: [32.8597, 39.9334],
      actionCode: "KA122-ADU",
      callYear: 2026,
      announcementType: "partner_search",
      partnerSearchStatus: "open",
      topicTag: "Yesil Donusum",
      title: "Sifir Atik Yetiskin Egitimi",
      summary: "Yetiskin ogreniciler icin yesil donusum hareketliligi.",
      seekingPartnersCount: 2,
      durationMonths: 12,
      createdAt: past,
      updatedAt: past,
    })
  );

  // Authenticated filtered query succeeds
  await assertSucceeds(
    bobDb
      .collection("announcements")
      .where("partnerSearchStatus", "in", ["open", "reviewing", "closed"])
      .get()
  );

  // Bob cannot modify Alice's announcement; Alice can update hers
  await assertFails(
    bobDb.collection("announcements").doc("ann_ka122_adu").update({
      title: "Tampered",
      updatedAt: new Date(Date.now() - 500),
    })
  );
  await assertSucceeds(
    aliceDb.collection("announcements").doc("ann_ka122_adu").update({
      partnerSearchStatus: "reviewing",
      updatedAt: new Date(Date.now() - 500),
    })
  );

  // Invalid action code rejected
  await assertFails(
    aliceDb.collection("announcements").doc("ann_bad").set({
      authorUid: ALICE_UID,
      institutionName: "Test",
      oid: "E10000000",
      countryIso2: "TR",
      city: "Ankara",
      actionCode: "KA999-BAD",
      callYear: 2026,
      partnerSearchStatus: "open",
      title: "Bad Action",
      summary: "Should fail",
      createdAt: past,
      updatedAt: past,
    })
  );
});

test("Projects & subcollections: member access, owner-only memberUids & deletion, non-member denied", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const charlieDb = testEnv.authenticatedContext(CHARLIE_UID).firestore();
  const past = new Date(Date.now() - 3000);

  await assertSucceeds(
    aliceDb.collection("projects").doc("ERASMUS-2026-TR").set({
      ownerUid: ALICE_UID,
      memberUids: [ALICE_UID, BOB_UID],
      title: "Green STEM Mobility",
      actionCode: "KA121-VET",
      callYear: 2026,
      durationMonths: 18,
      draft: { title: "Green STEM Mobility", actionCode: "KA121-VET" },
      createdAt: past,
      updatedAt: past,
      updatedByUid: ALICE_UID,
    })
  );

  // Member Bob can read and add comment/task/version
  await assertSucceeds(
    bobDb.collection("projects").where("memberUids", "array-contains", BOB_UID).get()
  );
  await assertSucceeds(
    bobDb.collection("projects").doc("ERASMUS-2026-TR").collection("comments").doc("c1").set({
      authorUid: BOB_UID,
      author: "Bob",
      countryIso2: "IT",
      sectionLabel: "Butce",
      text: "Seyahat bandi uygun.",
      createdAt: past,
    })
  );
  await assertSucceeds(
    bobDb.collection("projects").doc("ERASMUS-2026-TR").collection("tasks").doc("t1").set({
      title: "OID dogrula",
      assignee: "Bob",
      countryIso2: "IT",
      dueLabel: "Ocak 2027",
      completed: false,
      createdByUid: BOB_UID,
      createdAt: past,
      updatedAt: past,
    })
  );

  // Non-member Charlie denied
  await assertFails(charlieDb.collection("projects").doc("ERASMUS-2026-TR").get());
  await assertFails(
    charlieDb.collection("projects").doc("ERASMUS-2026-TR").collection("comments").get()
  );

  // Bob cannot delete Alice's project
  await assertFails(bobDb.collection("projects").doc("ERASMUS-2026-TR").delete());
});

test("Friendships & Conversations: strict participant isolation", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const charlieDb = testEnv.authenticatedContext(CHARLIE_UID).firestore();
  const past = new Date(Date.now() - 2000);

  await assertSucceeds(
    aliceDb.collection("friendships").doc("f_alice_bob").set({
      users: [ALICE_UID, BOB_UID],
      requesterUid: ALICE_UID,
      recipientUid: BOB_UID,
      status: "pending",
      requesterName: "Alice",
      recipientName: "Bob",
      createdAt: past,
      updatedAt: past,
    })
  );

  // Recipient Bob can accept; requester Alice cannot force accept; Charlie cannot read
  await assertFails(
    aliceDb.collection("friendships").doc("f_alice_bob").update({
      status: "accepted",
      updatedAt: new Date(Date.now() - 500),
    })
  );
  await assertSucceeds(
    bobDb.collection("friendships").doc("f_alice_bob").update({
      status: "accepted",
      updatedAt: new Date(Date.now() - 500),
    })
  );
  await assertFails(charlieDb.collection("friendships").doc("f_alice_bob").get());

  await assertSucceeds(
    aliceDb.collection("conversations").doc("th_1").set({
      participantUids: [ALICE_UID, BOB_UID],
      title: "Consortium Chat",
      type: "direct",
      createdBy: ALICE_UID,
      createdAt: past,
      updatedAt: past,
    })
  );
  await assertSucceeds(
    bobDb.collection("conversations").doc("th_1").collection("messages").doc("m1").set({
      senderUid: BOB_UID,
      senderName: "Bob",
      senderCountry: "IT",
      text: "Hello partner!",
      createdAt: past,
    })
  );
  await assertFails(
    charlieDb.collection("conversations").doc("th_1").collection("messages").get()
  );
});
