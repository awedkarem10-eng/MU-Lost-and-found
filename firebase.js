(async function () {
    const base = "https://www.gstatic.com/firebasejs/10.12.2/";
    const { initializeApp } = await import(base + "firebase-app.js");
    const fs = await import(base + "firebase-firestore.js");
    const au = await import(base + "firebase-auth.js");

    const app = initializeApp({
        apiKey: "AIzaSyDx10ZZrZxEgxjG64o1--0LnRu_YyHPReM",
        authDomain: "mu-lost-and-found-6b67d.firebaseapp.com",
        projectId: "mu-lost-and-found-6b67d",
        storageBucket: "mu-lost-and-found-6b67d.firebasestorage.app",
        messagingSenderId: "1007200926226",
        appId: "1:1007200926226:web:af15c333d551d6f247f6cb"
    });
    const db = fs.getFirestore(app);
    const auth = au.getAuth(app);

    function toList(snap) {
        return snap.docs.map(d => Object.assign({ id: d.id }, d.data()))
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }

    // Accounts
    window.signUp = (email, password) => au.createUserWithEmailAndPassword(auth, email, password);
    window.logIn = (email, password) => au.signInWithEmailAndPassword(auth, email, password);
    window.logOut = () => au.signOut(auth);
    window.watchUser = callback => au.onAuthStateChanged(auth, callback);
    window.checkAdmin = async uid => (await fs.getDoc(fs.doc(db, "admins", uid))).exists();

    // Reports
    window.saveReport = report => fs.addDoc(fs.collection(db, "reports"),
        Object.assign({}, report, { uid: auth.currentUser.uid, createdAt: Date.now() }));
    window.loadReports = async () => toList(await fs.getDocs(fs.collection(db, "reports")));
    window.deleteReport = id => fs.deleteDoc(fs.doc(db, "reports", id));

    // Ownership claims (private)
    window.saveClaim = (report, proof) => fs.addDoc(fs.collection(db, "claims"), {
        reportId: report.id,
        ownerUid: report.uid || "",
        claimantUid: auth.currentUser.uid,
        claimantEmail: auth.currentUser.email,
        proof: proof,
        createdAt: Date.now()
    });
    window.loadClaims = async (report, isAdmin) => {
        const uid = auth.currentUser.uid;
        const filters = [fs.where("reportId", "==", report.id)];
        if (!isAdmin) {
            const field = report.uid === uid ? "ownerUid" : "claimantUid";
            filters.push(fs.where(field, "==", uid));
        }
        return toList(await fs.getDocs(fs.query(fs.collection(db, "claims"), ...filters)));
    };

    window.firebaseReady = true;
    window.dispatchEvent(new Event("firebase-ready"));
})().catch(err => console.error("Firebase failed to load:", err));