import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDx10ZZrZxEgxjG64o1--0LnRu_YyHPReM",
  authDomain: "mu-lost-and-found-6b67d.firebaseapp.com",
  projectId: "mu-lost-and-found-6b67d",
  storageBucket: "mu-lost-and-found-6b67d.firebasestorage.app",
  messagingSenderId: "1007200926226",
  appId: "1:1007200926226:web:af15c333d551d6f247f6cb"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

window.saveReport = function (text) {
  return addDoc(collection(db, "reports"), { text: text });
};

getDocs(collection(db, "reports")).then(function (snapshot) {
  snapshot.forEach(function (doc) {
    const li = document.createElement("li");
    li.textContent = doc.data().text;
    document.getElementById("itemsList").appendChild(li);
  });
}).catch(console.error);