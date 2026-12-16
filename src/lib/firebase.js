var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  confirmPasswordReset,
  updatePassword,
  signOut
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDocFromServer
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const auth = getAuth(app);
const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: "select_account" });
var OperationType = /* @__PURE__ */ ((OperationType2) => {
  OperationType2["CREATE"] = "create";
  OperationType2["UPDATE"] = "update";
  OperationType2["DELETE"] = "delete";
  OperationType2["LIST"] = "list";
  OperationType2["GET"] = "get";
  OperationType2["WRITE"] = "write";
  return OperationType2;
})(OperationType || {});
function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email
      })) || []
    },
    operationType,
    path
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
__name(handleFirestoreError, "handleFirestoreError");
async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
      return false;
    }
    return true;
  }
}
__name(testConnection, "testConnection");
const signInWithGoogle = /* @__PURE__ */ __name(async () => {
  try {
    return await signInWithPopup(auth, googleAuthProvider);
  } catch (err) {
    const code = err?.code || "";
    if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
      await signInWithRedirect(auth, googleAuthProvider);
      return null;
    }
    throw err;
  }
}, "signInWithGoogle");
const signInWithGoogleRedirect = /* @__PURE__ */ __name(() => signInWithRedirect(auth, googleAuthProvider), "signInWithGoogleRedirect");
const completeGoogleRedirect = /* @__PURE__ */ __name(() => getRedirectResult(auth), "completeGoogleRedirect");
const signInWithCredentials = /* @__PURE__ */ __name((email, password) => signInWithEmailAndPassword(auth, email, password), "signInWithCredentials");
const sendResetEmail = /* @__PURE__ */ __name((email) => sendPasswordResetEmail(auth, email), "sendResetEmail");
const completePasswordReset = /* @__PURE__ */ __name((oobCode, newPass) => confirmPasswordReset(auth, oobCode, newPass), "completePasswordReset");
const changeCurrentPassword = /* @__PURE__ */ __name(async (newPass) => {
  if (!auth.currentUser) throw new Error("Not signed in");
  return updatePassword(auth.currentUser, newPass);
}, "changeCurrentPassword");
const logOut = /* @__PURE__ */ __name(() => signOut(auth), "logOut");
export {
  OperationType,
  auth,
  changeCurrentPassword,
  completeGoogleRedirect,
  completePasswordReset,
  db,
  googleAuthProvider,
  handleFirestoreError,
  logOut,
  sendResetEmail,
  signInWithCredentials,
  signInWithGoogle,
  signInWithGoogleRedirect,
  testConnection
};
