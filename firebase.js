(async function () {
    const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
    const { getFirestore, collection, addDoc, getDocs, deleteDoc, doc } =
        await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
        const { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } =
    await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
    const firebaseConfig = {
        apiKey: "AIzaSyDx10ZZrZxEgxJG64o1--0LnRu_YyHPReM",
        authDomain: "mu-lost-and-found-6b67d.firebaseapp.com",
        projectId: "mu-lost-and-found-6b67d",
        storageBucket: "mu-lost-and-found-6b67d.firebasestorage.app",
        messagingSenderId: "1007200926226",
        appId: "1:1007200926226:web:af15c333d551d6f247f6cb"
    };

    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);
    const auth = getAuth(app);
    const reportsRef = collection(db, "reports");

    // Save a new report (text, photo, and details)
    window.saveReport = function (report) {
        return addDoc(reportsRef, Object.assign({}, report, { createdAt: Date.now() }));
    };

    // Read all reports, newest first (sorted in JS so old reports without createdAt still show)
    window.loadReports = async function () {
        const snap = await getDocs(reportsRef);
        const list = snap.docs.map(function (d) {
            return Object.assign({ id: d.id }, d.data());
        });
        list.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
        return list;
    };

    // Delete one report by its Firestore id
    window.deleteReport = function (id) {
        return deleteDoc(doc(db, "reports", id));
    };
window.signUp = function (email, password) {
    return createUserWithEmailAndPassword(auth, email, password);
};
window.logIn = function (email, password) {
    return signInWithEmailAndPassword(auth, email, password);
};
window.logOut = function () {
    return signOut(auth);
};
    window.firebaseReady = true;
    window.dispatchEvent(new Event("firebase-ready"));
})().catch(function (err) {
    console.error("Firebase failed to load:", err);
});